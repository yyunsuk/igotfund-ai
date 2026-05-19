// P0-3 — GP 소명서 finalize.
//
// 결성 시점에 LegalDocCategory.GP_EXPLANATION DRAFT가 생성됨 (P0-1).
// 모든 LP_AGREEMENT 카테고리 EsignRequest가 SIGNED 된 뒤, GP가 명시적으로 "결성총회 종료 + GP 소명서 발행"
// 버튼을 눌러 finalize. 이 함수는 server action에서 호출된다.
//
// 사전 조건:
// 1. fund의 모든 LP commitment에 SIGNED 상태의 EsignRequest(LP_AGREEMENT) 존재
// 2. 결성 시 만들어진 GP_EXPLANATION 카테고리 LegalDocument(DRAFT) 존재
//
// 동작:
// 1. LP별 본인인증 수단·서명 일시·Modusign doc id 수집
// 2. GP 소명서 body 동적 생성 (LP 명단·인증 수단·일시 채움)
// 3. LegalDocument body 갱신 + status = COMPLETED
// 4. LegalAuditLog GP_EXPLANATION_FINALIZED 추가
import { prisma } from '@/lib/prisma';
import {
  EsignStatus,
  LegalDocCategory,
  LegalDocStatus,
} from '@prisma/client';
import { shortHash, LEGAL_AUDIT_ACTIONS } from './hash';

export interface FinalizeGpExplanationArgs {
  fundId: string;
  gpId: string;
  gpName: string;
}

export type FinalizeGpExplanationResult =
  | { ok: true; legalDocId: string; lpCount: number }
  | { ok: false; error: string };

export async function finalizeGpExplanation(
  args: FinalizeGpExplanationArgs,
): Promise<FinalizeGpExplanationResult> {
  // 1) fund의 모든 commitment + LP_AGREEMENT EsignRequest 수집
  const commitments = await prisma.commitment.findMany({
    where: { fundId: args.fundId },
    select: { id: true, lp: { select: { name: true } } },
  });
  if (commitments.length === 0) {
    return { ok: false, error: 'LP 약정이 없습니다 — GP 소명서 발행 불가.' };
  }

  const esignRequests = await prisma.esignRequest.findMany({
    where: {
      fundId: args.fundId,
      docCategory: 'LP_AGREEMENT',
    },
    select: {
      id: true,
      commitmentId: true,
      signerName: true,
      signerEmail: true,
      status: true,
      authMethod: true,
      signedAt: true,
      providerDocId: true,
      auditTrailDocId: true,
    },
    orderBy: { signedAt: 'asc' },
  });

  const signedLp = esignRequests.filter((r) => r.status === EsignStatus.SIGNED);
  const pendingCount = esignRequests.length - signedLp.length;
  if (esignRequests.length < commitments.length || pendingCount > 0) {
    return {
      ok: false,
      error: `LP 전원 e-서명이 완료되지 않았습니다 (대기: ${pendingCount + (commitments.length - esignRequests.length)}명).`,
    };
  }

  // 2) GP 소명서 body 생성
  const lines = signedLp.map((r) => {
    const dt = r.signedAt ? r.signedAt.toISOString().slice(0, 19).replace('T', ' ') : '—';
    return `  ${r.signerName.padEnd(14)}| ${(r.authMethod ?? 'UNKNOWN').padEnd(14)}| ${dt} | ${r.providerDocId ?? '—'}`;
  });

  const now = new Date();
  const finalBody = [
    `【 GP 소명서 】`,
    ``,
    `본 GP ${args.gpName}은(는) 본 조합 결성에 있어`,
    `유한책임조합원 ${signedLp.length}명이 모두싸인 전자서명 플랫폼을 통해`,
    `자필 서명한 사실을 확인합니다.`,
    ``,
    `각 LP의 본인확인 수단 및 서명 일시는 첨부 감사추적증명서로 갈음합니다.`,
    `(KBAN 매뉴얼 2023.12 p.6 — 전자서명 시 GP 소명서 + 본인확인 증빙 필수)`,
    ``,
    `  LP명          | 본인확인 수단 | 서명 일시            | Modusign doc ID`,
    `  --------------|---------------|----------------------|-----------------`,
    ...lines,
    ``,
    `발급일: ${now.toISOString().slice(0, 10)}`,
    `GP: ${args.gpName} (조합인감 — P1-2 등록 후 자동 합성)`,
  ].join('\n');

  // 3) 기존 GP_EXPLANATION DRAFT 찾기 → 본문 갱신 + COMPLETED 전이
  const existing = await prisma.legalDocument.findFirst({
    where: {
      fundId: args.fundId,
      category: LegalDocCategory.GP_EXPLANATION,
    },
    orderBy: { uploadedAt: 'desc' },
    select: { id: true, hash: true, status: true },
  });

  if (!existing) {
    return {
      ok: false,
      error: 'GP 소명서 DRAFT가 없습니다. 결성 트랜잭션이 정상 완료됐는지 확인하세요.',
    };
  }

  if (existing.status === LegalDocStatus.COMPLETED) {
    return { ok: true, legalDocId: existing.id, lpCount: signedLp.length };
  }

  const newHash = shortHash(finalBody);

  await prisma.$transaction(async (tx) => {
    await tx.legalDocument.update({
      where: { id: existing.id },
      data: {
        body: finalBody,
        hash: newHash,
        status: LegalDocStatus.COMPLETED,
        signedAt: now,
        signedCount: 1,
        fileSize: `${Math.round(finalBody.length / 1024)} KB`,
      },
    });
    await tx.legalAuditLog.create({
      data: {
        docId: existing.id,
        actor: `gp:${args.gpId}`,
        action: LEGAL_AUDIT_ACTIONS.GP_EXPLANATION_FINALIZED,
        hash: newHash,
        prevHash: existing.hash,
      },
    });
  });

  return { ok: true, legalDocId: existing.id, lpCount: signedLp.length };
}
