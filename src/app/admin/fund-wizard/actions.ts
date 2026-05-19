'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import {
  CommitmentStatus,
  FundTrack,
  FundStatus,
  LegalDocCategory,
  LegalDocStatus,
  SystemEventLevel,
} from '@prisma/client';
import { getCurrentGpId } from '@/lib/current-user';
import { toWonBigInt } from '@/lib/formatters';
import { generateFundDocsContent } from '@/lib/llm/fund-docs';
import { LLM_MODEL } from '@/lib/llm/config';
import { FORTY_NINE_HARD_LIMIT } from '@/lib/forty-nine/check';
import { sendEsign } from '@/lib/esign/send';
import { scanSuasionText } from '@/app/admin/lp-crm/_lib/suasion-scan';
import { shortHash, LEGAL_AUDIT_ACTIONS } from '@/lib/legal/hash';
import {
  validateCharterCompliance,
  hasCriticalIssue,
  firstCriticalMessage,
} from '@/lib/legal/charter-validation';
import type { FundDocsDraft } from './_components/use-fund-form';

export interface WizardSubmission {
  name: string;
  domain: string;
  thesis: string;
  track: FundTrack;
  targetSize: number; // KRW
  minCheck: number;
  maxCheck: number;
  durationMonths: number;
  rbiCapMultiple: number;
  targetCloseDays: number; // D-day from now
  maxLps: number;
  docs: FundDocsDraft | null;
  recruitedLps: number;
  // V0.3 PRD Step 4·5
  solicitationDraft?: string | null;
  channelMix?: { self: number; match: number; kac: number };
  // P1-5 — GP 본인 약정액 (KBAN 표준규약 제9조: 3% 이상)
  gpCommittedKrw?: number;
}

export type WizardSubmissionResult =
  | { ok: true; slug: string; fundId: string }
  | { ok: false; error: string };

/**
 * Fund slug 생성기. ASCII만 허용 — URL-safe·외부 공유·검색 최적화.
 * 한글/한자/이모지·특수문자는 제거하고, 남은 영문/숫자가 2글자 미만이면
 * 시간 기반 base36 id로 fallback (`fund-<8자>`).
 * 트랜잭션 진입 전 unique 충돌은 호출부 while loop으로 -1/-2 suffix 부여.
 */
function slugify(s: string): string {
  const ascii = s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .replace(/_/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  if (ascii.length >= 2) return ascii;
  return `fund-${Date.now().toString(36)}`;
}

// V3-5: AI 정관·약정서·방침서 자동생성 server action.
export interface DocsGenerationInput {
  fundName: string;
  domain: string;
  thesis: string;
  track: FundTrack;
  targetSizeKrw: number;
  minCheckKrw: number;
  maxCheckKrw: number;
  maxLps: number;
  durationMonths: number;
  rbiCapMultiple: number;
}
export type DocsGenerationResult =
  | { ok: true; docs: FundDocsDraft }
  | { ok: false; error: string };

export async function generateFundDocsAction(
  input: DocsGenerationInput,
): Promise<DocsGenerationResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };

  if (!input.fundName.trim() || input.fundName.trim().length < 2) {
    return { ok: false, error: '펀드 이름이 부족합니다.' };
  }
  if (!input.thesis.trim() || input.thesis.trim().length < 10) {
    return { ok: false, error: 'thesis가 부족합니다.' };
  }

  // 운용 GP 이름 조회.
  const gp = await prisma.user.findUnique({ where: { id: gpId }, select: { name: true } });
  if (!gp) return { ok: false, error: 'GP 정보를 찾을 수 없습니다.' };

  const result = await generateFundDocsContent({
    fundName: input.fundName,
    gpName: gp.name,
    domain: input.domain,
    thesis: input.thesis,
    track: input.track,
    targetSizeKrw: input.targetSizeKrw,
    minCheckKrw: input.minCheckKrw,
    maxCheckKrw: input.maxCheckKrw,
    maxLps: input.maxLps,
    durationMonths: input.durationMonths,
    rbiCapMultiple: input.rbiCapMultiple,
  });

  return {
    ok: true,
    docs: {
      charter: result.data.charter,
      lpAgreement: result.data.lpAgreement,
      feeAgreement: result.data.feeAgreement,
      investmentPolicy: result.data.investmentPolicy,
      summary: result.data.summary,
      // P0-1 — KBAN 14종 신규 4종
      formationMinutes: result.data.formationMinutes,
      resolution: result.data.resolution,
      privacyConsentGp: result.data.privacyConsentGp,
      privacyConsentLp: result.data.privacyConsentLp,
      model: result.source === 'llm' ? LLM_MODEL : 'mock',
      source: result.source,
      generatedAt: new Date().toISOString(),
    },
  };
}

export async function createFundFromWizard(
  data: WizardSubmission,
): Promise<WizardSubmissionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 정보를 찾을 수 없습니다.' };

  // basic validation
  if (!data.name?.trim()) return { ok: false, error: '펀드 이름이 필요합니다.' };
  if (!data.domain?.trim()) return { ok: false, error: '도메인이 필요합니다.' };
  if (!data.thesis?.trim()) return { ok: false, error: 'thesis가 필요합니다.' };
  if (data.targetSize <= 0) return { ok: false, error: '목표 결성액이 0원 이상이어야 합니다.' };
  if (data.minCheck > data.maxCheck) return { ok: false, error: 'minCheck ≤ maxCheck 이어야 합니다.' };
  if (data.maxLps > FORTY_NINE_HARD_LIMIT) {
    return { ok: false, error: `자본시장법 ${FORTY_NINE_HARD_LIMIT}인 한도를 초과할 수 없습니다.` };
  }

  // P0-5 + P1-5 — KBAN 표준규약 컴플라이언스 (조합명·1좌·총액·존속기간·GP 출자비중).
  // 클라이언트 우회 대비 서버 측 재검증. critical 1건이라도 결성 차단.
  const gpCommittedKrw = Math.max(0, Math.floor(data.gpCommittedKrw ?? 0));
  const charterIssues = validateCharterCompliance({
    name: data.name,
    targetSize: data.targetSize,
    minCheck: data.minCheck,
    durationMonths: data.durationMonths,
    gpCommittedKrw,
  });
  if (hasCriticalIssue(charterIssues)) {
    return { ok: false, error: firstCriticalMessage(charterIssues) ?? '표준규약 위반' };
  }

  // V3-5: AI Docs 생성 확인. closure 너머로 narrowing이 전파되지 않으므로 지역 변수에 좁힘 결과를 보관.
  if (!data.docs) {
    return { ok: false, error: '정관·약정서·보수약정서·방침서가 생성되지 않았습니다. Step 4로 돌아가서 생성하세요.' };
  }
  const submittedDocs = data.docs;

  // V0.3 PRD Step 5 — 청약권유 서버측 재검증 (클라이언트 우회 차단)
  const solicitation = (data.solicitationDraft ?? '').trim();
  if (solicitation.length > 0) {
    const scan = scanSuasionText(solicitation);
    const critical = scan.issues.find((i) => i.severity === 'critical');
    if (critical) {
      return {
        ok: false,
        error: `청약권유 자본시장법 위반: "${critical.phrase}" — ${critical.reason}. Step 6로 돌아가 수정하세요.`,
      };
    }
  }

  const baseSlug = slugify(data.name);
  // unique slug — 트랜잭션 진입 전 best-effort. 트랜잭션 안에서 unique 충돌 시 prisma가 재시도 가능.
  let slug = baseSlug;
  let suffix = 0;
  while (await prisma.fund.findUnique({ where: { slug } })) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const targetCloseAt = new Date();
  targetCloseAt.setDate(targetCloseAt.getDate() + data.targetCloseDays);

  try {
    // C1 + C3 — 원자성·race-safety:
    // Fund + LegalDocument*5 + KvicSubmission + SystemEvent + LegalAuditLog*5을 단일 트랜잭션으로 묶고,
    // 트랜잭션 안에서 6개월 합산 49인을 다시 카운트해 race condition을 차단한다.
    // 외부 호출(sendEsign)은 트랜잭션 commit 이후로 분리 — 외부 장애가 DB rollback을 유발하지 않도록.
    const txResult = await prisma.$transaction(async (tx) => {
      // V3-7 + C3: 트랜잭션 내부 49인 재카운트 — concurrent 결성 race 차단.
      // P1-5 — GP 본인은 자본시장법 49인 카운트에서 제외 (LP 청약권유 대상 아님).
      const since = new Date();
      since.setMonth(since.getMonth() - 6);
      const rows = await tx.commitment.findMany({
        where: {
          fund: { gpId },
          lpId: { not: gpId },
          status: { in: [CommitmentStatus.SIGNED, CommitmentStatus.FUNDED] },
          OR: [{ signedAt: { gte: since } }, { fundedAt: { gte: since } }],
        },
        select: { lpId: true },
      });
      const sixMonth = new Set(rows.map((r) => r.lpId)).size;
      if (sixMonth + data.recruitedLps > FORTY_NINE_HARD_LIMIT) {
        throw new Error(
          `자본시장법 ${FORTY_NINE_HARD_LIMIT}인 한도 위반 — 6개월 합산 ${sixMonth}명 + 모집 ${data.recruitedLps}명 = ${sixMonth + data.recruitedLps}명. Side SPV로 분할하세요.`,
        );
      }

      const fund = await tx.fund.create({
      data: {
        name: data.name.trim(),
        slug,
        domain: data.domain.trim(),
        thesis: data.thesis.trim(),
        track: data.track,
        status: FundStatus.RAISING,
        targetSize: toWonBigInt(data.targetSize),
        raisedAmount: 0n,
        minCheck: toWonBigInt(data.minCheck),
        maxCheck: toWonBigInt(data.maxCheck),
        targetCloseAt,
        durationMonths: data.durationMonths,
        maxLps: data.maxLps,
        rbiCapMultiple: data.rbiCapMultiple,
        gpId,
      },
      select: { id: true, slug: true, name: true },
    });

      // P0-1 — AI Docs 8종을 LegalDocument 에 영속화.
      // 신규 카테고리: FORMATION_MINUTES, RESOLUTION, PRIVACY_CONSENT_GP, PRIVACY_CONSENT_LP, GP_EXPLANATION.
      const docsBody = {
        charter: submittedDocs.charter,
        lpAgreement: submittedDocs.lpAgreement,
        feeAgreement: submittedDocs.feeAgreement,
        investmentPolicy: submittedDocs.investmentPolicy,
        summary: submittedDocs.summary,
        formationMinutes: submittedDocs.formationMinutes,
        resolution: submittedDocs.resolution,
        privacyConsentGp: submittedDocs.privacyConsentGp,
        privacyConsentLp: submittedDocs.privacyConsentLp,
        model: submittedDocs.model,
        generatedAt: submittedDocs.generatedAt,
      };

      // V0.3 PRD Step 9 — 출자확인서 템플릿. LP별 사본은 출자 완료 시 생성됨.
      const capitalReceiptTemplate = [
        `【 ${fund.name} 출자확인서 (template) — DRAFT 】`,
        ``,
        `위 LP는 KRW 0원을 ${fund.name} (조합)에 출자하였음을 확인합니다.`,
        ``,
        `1. 펀드명: ${fund.name}`,
        `2. 운용 GP: (자동 채움)`,
        `3. LP 성명·생년월일: (자동 채움)`,
        `4. 출자약정액 / 출자완납액 / 완납일: (자동 채움)`,
        `5. 본 확인서는 조특법 16조 신고용 첨부 자료로 사용 가능합니다.`,
        ``,
        `발급일: (출자 완료 시 자동)`,
        `※ 본 템플릿은 결성 시 자동 생성되며, LP별 사본은 출자 완료(FUNDED) 시 자동 발급됩니다.`,
      ].join('\n');

      // P0-3 — GP 소명서 placeholder (LP 서명 완료 후 finalize)
      const gpExplanationDraft = [
        `【 ${fund.name} GP 소명서 — DRAFT (PENDING FINALIZE) 】`,
        ``,
        `본 GP는 본 조합 "${fund.name}" 결성에 있어`,
        `유한책임조합원 ${data.recruitedLps}명이 모두싸인 전자서명 플랫폼을 통해`,
        `자필 서명한 사실을 확인합니다.`,
        ``,
        `각 LP의 본인확인 수단 및 서명 일시는 첨부 감사추적증명서로 갈음합니다.`,
        ``,
        `  LP명          | 본인확인 수단   | 서명 일시            | Modusign doc ID`,
        `  -------------|----------------|---------------------|----------------`,
        `  (LP 전원 서명 완료 후 자동 채움)`,
        ``,
        `※ 본 소명서는 LP 전원 e-서명 완료 시 GP가 admin 페이지에서 "결성총회 종료 + GP 소명서 발행"`,
        `   버튼을 눌러 최종본으로 확정한다 (P0-3).`,
        `※ GP 본인 서명: 결성 시 자동 발송된 GP_AGREEMENT 위임 서명으로 갈음.`,
        ``,
        `발급 예정일: 결성총회 종료 + GP 명시적 finalize`,
        `GP: (자동 채움)  (조합인감 — 등록 후 자동 합성)`,
      ].join('\n');

      const docSeeds = [
        {
          category: LegalDocCategory.CHARTER,
          name: `${fund.name} 정관 (DRAFT)`,
          version: 'v1.0-ai',
          totalRequired: 1,
          body: docsBody.charter,
          auditKind: LEGAL_AUDIT_ACTIONS.CHARTER_CREATED,
        },
        {
          category: LegalDocCategory.LP_AGREEMENT,
          name: `${fund.name} LP 약정서 (DRAFT)`,
          version: 'v1.0-ai',
          totalRequired: data.recruitedLps,
          body: docsBody.lpAgreement,
          auditKind: LEGAL_AUDIT_ACTIONS.LP_AGREEMENT_CREATED,
        },
        {
          category: LegalDocCategory.GP_AGREEMENT,
          name: `${fund.name} 보수약정서 (DRAFT)`,
          version: 'v1.0-ai-fee',
          totalRequired: 1,
          body: docsBody.feeAgreement,
          auditKind: LEGAL_AUDIT_ACTIONS.FEE_AGREEMENT_CREATED,
        },
        {
          category: LegalDocCategory.GP_AGREEMENT,
          name: `${fund.name} 투자방침서 (DRAFT)`,
          version: 'v1.0-ai-policy',
          totalRequired: 1,
          body: docsBody.investmentPolicy,
          auditKind: LEGAL_AUDIT_ACTIONS.INVESTMENT_POLICY_CREATED,
        },
        // P0-1 — KBAN 14종 필수 서류 (결성총회·동의서 계열)
        {
          category: LegalDocCategory.FORMATION_MINUTES,
          name: `${fund.name} 결성총회 의사록 (DRAFT)`,
          version: 'v1.0-ai-minutes',
          totalRequired: 1,
          body: docsBody.formationMinutes,
          auditKind: LEGAL_AUDIT_ACTIONS.FORMATION_MINUTES_CREATED,
        },
        {
          category: LegalDocCategory.RESOLUTION,
          name: `${fund.name} 결성총회 의결서 (DRAFT)`,
          version: 'v1.0-ai-resolution',
          totalRequired: 1 + data.recruitedLps, // GP + LP 전원 서명
          body: docsBody.resolution,
          auditKind: LEGAL_AUDIT_ACTIONS.RESOLUTION_CREATED,
        },
        {
          category: LegalDocCategory.PRIVACY_CONSENT_GP,
          name: `${fund.name} 개인정보 동의서 (GP용 DRAFT)`,
          version: 'v1.0-ai-privacy-gp',
          totalRequired: 1,
          body: docsBody.privacyConsentGp,
          auditKind: LEGAL_AUDIT_ACTIONS.PRIVACY_CONSENT_GP_CREATED,
        },
        {
          category: LegalDocCategory.PRIVACY_CONSENT_LP,
          name: `${fund.name} 개인정보 동의서 (LP용 DRAFT)`,
          version: 'v1.0-ai-privacy-lp',
          totalRequired: data.recruitedLps,
          body: docsBody.privacyConsentLp,
          auditKind: LEGAL_AUDIT_ACTIONS.PRIVACY_CONSENT_LP_CREATED,
        },
        // P0-3 — GP 소명서 placeholder (LP 전원 서명 후 finalize)
        {
          category: LegalDocCategory.GP_EXPLANATION,
          name: `${fund.name} GP 소명서 (DRAFT — pending LP signatures)`,
          version: 'v1.0-ai-gp-explanation',
          totalRequired: 1,
          body: gpExplanationDraft,
          auditKind: LEGAL_AUDIT_ACTIONS.GP_EXPLANATION_DRAFT_CREATED,
        },
        // 출자확인서 템플릿 — FUNDED 시 LP별 사본 발급 (CAPITAL_RECEIPT 카테고리)
        {
          category: LegalDocCategory.CAPITAL_RECEIPT,
          name: `${fund.name} 출자확인서 템플릿`,
          version: 'v1.0-receipt',
          totalRequired: data.recruitedLps,
          body: capitalReceiptTemplate,
          auditKind: LEGAL_AUDIT_ACTIONS.CAPITAL_RECEIPT_TEMPLATE_CREATED,
        },
      ];

      // H8: hash chain audit — prevHash는 직전 문서 hash로 체인 형성. 첫 문서는 fund.id 기반.
      let prevHash = shortHash(`fund:${fund.id}`);
      for (const seed of docSeeds) {
        const h = shortHash(seed.body);
        const created = await tx.legalDocument.create({
          data: {
            category: seed.category,
            name: seed.name,
            fundId: fund.id, // P0-0 — relation
            fundName: fund.name,
            version: seed.version,
            totalRequired: seed.totalRequired,
            signedAt: null,
            status: LegalDocStatus.DRAFT,
            hash: h,
            fileSize: `${Math.round(seed.body.length / 1024)} KB`,
            // P0-0 — 본문 영속화. hash가 검증할 원본을 LegalDocument 자체에 보존.
            body: seed.body,
            contentType: 'text/plain',
          },
          select: { id: true },
        });
        await tx.legalAuditLog.create({
          data: {
            docId: created.id,
            actor: `gp:${gpId}`,
            action: seed.auditKind,
            hash: h,
            prevHash,
          },
        });
        prevHash = h;
      }

      // P1-5 — GP 본인 약정 Commitment 자동 생성 (status=SIGNED).
      // KBAN 표준규약 제9조: GP 출자비중 3% 이상. 결성 시 자동 약정 + LP 입금과 동일하게 FUNDED 전이는
      // GP 본인이 admin에서 입금 확인 후 진행 (LP CRM의 funded transition 재사용).
      if (gpCommittedKrw > 0) {
        await tx.commitment.create({
          data: {
            fundId: fund.id,
            lpId: gpId,
            amount: toWonBigInt(gpCommittedKrw),
            status: CommitmentStatus.SIGNED,
            signedAt: new Date(),
          },
        });
      }

      // V3-6: KVIC 결성 신고 패키지 자동 영속화 — 트랜잭션 안.
      await tx.kvicSubmission.create({
        data: {
          fundId: fund.id,
          gpId,
          status: 'UNSUBMITTED',
          packageJson: {
            fundName: fund.name,
            domain: data.domain,
            thesis: data.thesis,
            track: data.track,
            targetSizeKrw: data.targetSize,
            maxLps: data.maxLps,
            recruitedLps: data.recruitedLps,
            durationMonths: data.durationMonths,
            rbiCapMultiple: data.rbiCapMultiple,
            docs: docsBody,
            capitalReceiptTemplate,
            recruitChannelMix: data.channelMix ?? { self: 60, match: 25, kac: 15 },
            solicitationDraft: solicitation.length > 0 ? solicitation : null,
            generatedAt: new Date().toISOString(),
            // H10 — 패키지 schema 검증을 위한 메타 (KVIC 양식 필수 필드 체크용 hint).
            schemaVersion: 'v0.3-wizard',
          },
        },
      });

      // H8: 결성 SystemEvent 기록 — 운영 모니터링·감사용.
      await tx.systemEvent.create({
        data: {
          level: SystemEventLevel.INFO,
          source: 'FUND_WIZARD',
          message: `Fund 결성: ${fund.name} (slug=${fund.slug}) — GP ${gpId}, 6m LP ${sixMonth + data.recruitedLps}/49`,
          metadata: {
            fundId: fund.id,
            gpId,
            track: data.track,
            recruitedLps: data.recruitedLps,
            sixMonthLpCount: sixMonth,
            targetSizeKrw: data.targetSize,
            // P1-5
            gpCommittedKrw,
            gpStakePct: data.targetSize > 0 ? +((gpCommittedKrw / data.targetSize) * 100).toFixed(2) : 0,
            docsModel: submittedDocs.model,
            llmSource: submittedDocs.source,
            solicitationScanned: solicitation.length > 0,
          },
        },
      });

      return { fund };
    });

    // 트랜잭션 commit 이후 — 외부 호출(e-서명). 실패해도 결성은 유지.
    let esignError: string | null = null;
    try {
      const gpUser = await prisma.user.findUnique({
        where: { id: gpId },
        select: { name: true, email: true },
      });
      if (gpUser) {
        await sendEsign({
          fundId: txResult.fund.id,
          signerEmail: gpUser.email,
          signerName: gpUser.name,
          signerRole: 'GP',
          docTitle: `${txResult.fund.name} — GP 권한 위임`,
          docCategory: 'GP_AGREEMENT',
        });
      }
    } catch (esignErr) {
      esignError = esignErr instanceof Error ? esignErr.message : String(esignErr);
      console.warn('[esign] GP 발송 실패:', esignError);
      // H8 — e-서명 실패도 SystemEvent에 기록 (운영 알림 fan-out 기반점).
      try {
        await prisma.systemEvent.create({
          data: {
            level: SystemEventLevel.WARN,
            source: 'FUND_WIZARD',
            message: `Fund ${txResult.fund.slug}: GP 권한 위임 e-서명 발송 실패`,
            metadata: { fundId: txResult.fund.id, error: esignError },
          },
        });
      } catch {
        /* ignore */
      }
    }

    revalidatePath('/admin');
    revalidatePath('/admin/funds');
    revalidatePath('/admin/compliance');
    revalidatePath('/admin/legal');
    revalidatePath('/admin/esign');
    revalidatePath('/investor/gp-market');

    return { ok: true, slug: txResult.fund.slug, fundId: txResult.fund.id };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'unknown error';
    // H8: 결성 실패도 audit log에 남김 (트랜잭션 외부 — 실패 사실 그 자체를 기록).
    try {
      await prisma.systemEvent.create({
        data: {
          level: SystemEventLevel.ERROR,
          source: 'FUND_WIZARD',
          message: `Fund 결성 실패: ${data.name} — ${msg}`,
          metadata: { gpId, error: msg, fundName: data.name },
        },
      });
    } catch {
      /* ignore */
    }
    return { ok: false, error: `Fund 생성 실패: ${msg}` };
  }
}
