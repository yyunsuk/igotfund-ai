// P1-3 — KVIC e-제출 14종 zip 빌드.
// AI 자동생성 문서(text/plain)는 PDF로 즉시 합성, R2 PDF는 fetch, 누락은 skipped 리스트로 반환.
import JSZip from 'jszip';
import { prisma } from '@/lib/prisma';
import { LegalDocCategory, UserEntityType } from '@prisma/client';
import { storage } from '@/lib/storage';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fmtKrw } from './render-pdf';

const FONT_REG = path.join(process.cwd(), 'public', 'fonts', 'NanumGothic-Regular.ttf');

// KBAN 14종 매핑 — VICS 등록 신청 순서 그대로.
export interface PackageSlot {
  filename: string; // zip 내부 파일명
  category: LegalDocCategory | 'GENERATED_REG_FORM' | 'GENERATED_INVESTMENT_PLAN';
  optional: boolean;
  conditional?: (ctx: PackageContext) => boolean;
}

export interface PackageContext {
  targetSizeKrw: bigint;
  hasCorporateLp: boolean;
}

export const KVIC_PACKAGE_SLOTS: readonly PackageSlot[] = [
  { filename: '01_등록신청서.pdf', category: 'GENERATED_REG_FORM', optional: false },
  { filename: '02_규약.pdf', category: LegalDocCategory.CHARTER, optional: false },
  { filename: '03_결성총회_의사록.pdf', category: LegalDocCategory.FORMATION_MINUTES, optional: false },
  { filename: '03b_결성총회_의결서.pdf', category: LegalDocCategory.RESOLUTION, optional: false },
  { filename: '04_조합원명부.pdf', category: LegalDocCategory.MEMBER_ROSTER, optional: false },
  { filename: '05_출자증표.pdf', category: LegalDocCategory.CAPITAL_RECEIPT, optional: false },
  { filename: '06_조합인감등록부.pdf', category: LegalDocCategory.STAMP_REGISTRY, optional: false },
  { filename: '07_개인정보동의서_GP.pdf', category: LegalDocCategory.PRIVACY_CONSENT_GP, optional: false },
  { filename: '07b_개인정보동의서_LP.pdf', category: LegalDocCategory.PRIVACY_CONSENT_LP, optional: false },
  { filename: '08_잔액증명서.pdf', category: LegalDocCategory.BANK_BALANCE_CERT, optional: false },
  { filename: '09_출자이행증명_통장사본.pdf', category: LegalDocCategory.BANK_TXN_PROOF, optional: false },
  { filename: '10_고유번호증.pdf', category: LegalDocCategory.TAX_NO_CERT, optional: false },
  { filename: '11_GP_신용정보조회서.pdf', category: LegalDocCategory.GP_CREDIT_REPORT, optional: false },
  {
    filename: '12_신탁위탁계약서.pdf',
    category: LegalDocCategory.TRUST_AGREEMENT,
    optional: true,
    conditional: (ctx) => ctx.targetSizeKrw >= 2_000_000_000n,
  },
  {
    filename: '13_법인LP_사업자등록증.pdf',
    category: LegalDocCategory.CORP_LP_BIZREG,
    optional: true,
    conditional: (ctx) => ctx.hasCorporateLp,
  },
  {
    filename: '14_결성계획_승인공문.pdf',
    category: LegalDocCategory.FORMATION_PLAN_APPROVAL,
    optional: false,
  },
  // GP 소명서·감사추적증명서 — 별첨
  { filename: '15_GP_소명서.pdf', category: LegalDocCategory.GP_EXPLANATION, optional: false },
  { filename: '16_감사추적증명서.pdf', category: LegalDocCategory.AUDIT_TRAIL, optional: false },
  // GP_AGREEMENT — 보수약정·투자방침 (별첨)
  { filename: '17_보수약정서_투자방침서.pdf', category: LegalDocCategory.GP_AGREEMENT, optional: false },
  // LP 약정서 — N부 (별첨)
  { filename: '18_LP약정서.pdf', category: LegalDocCategory.LP_AGREEMENT, optional: false },
];

export interface BuildPackageResult {
  ok: boolean;
  zipBuffer?: Buffer;
  missing?: Array<{ filename: string; category: string; reason: string }>;
  included?: Array<{ filename: string; category: string; source: 'r2' | 'body' | 'generated' }>;
}

let _fontBytes: Uint8Array | null = null;
async function fontBytes(): Promise<Uint8Array> {
  if (!_fontBytes) _fontBytes = await readFile(FONT_REG);
  return _fontBytes;
}

// 텍스트 body → 단순 PDF 변환 (한글 폰트 임베드).
async function textToPdf(text: string, title: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(await fontBytes(), { subset: true });
  const lines = text.split('\n');
  let page = doc.addPage([595.28, 841.89]);
  let { height } = page.getSize();
  const margin = 40;
  let y = height - margin;

  page.drawText(title, { x: margin, y, size: 14, font, color: rgb(0, 0, 0) });
  y -= 24;

  const lineHeight = 13;
  for (const line of lines) {
    if (y < margin + lineHeight) {
      page = doc.addPage([595.28, 841.89]);
      ({ height } = page.getSize());
      y = height - margin;
    }
    // pdf-lib drawText는 \n을 자체 처리하지 않으므로 한 줄씩.
    page.drawText(line, { x: margin, y, size: 9.5, font });
    y -= lineHeight;
  }

  const bytes = await doc.save();
  return Buffer.from(bytes);
}

// 등록신청서 — fund 메타 기반 결정적 PDF.
async function buildRegistrationForm(args: {
  fundName: string;
  gpName: string;
  targetSizeKrw: bigint;
  recruitedLps: number;
  durationMonths: number;
  domain: string;
}): Promise<Buffer> {
  const body = [
    `【 개인투자조합 등록신청서 】`,
    ``,
    `1. 조합명: ${args.fundName}`,
    `2. 업무집행조합원 (GP): ${args.gpName}`,
    `3. 출자금 총액: ${fmtKrw(args.targetSizeKrw)}원`,
    `4. 조합원 수: ${args.recruitedLps}명 (49인 한도 내)`,
    `5. 존속기간: ${args.durationMonths}개월 (${Math.round(args.durationMonths / 12)}년)`,
    `6. 투자분야: ${args.domain}`,
    ``,
    `위 사항을 「벤처투자 촉진에 관한 법률」 제12조 및 시행규칙 제5조에 따라`,
    `등록 신청합니다.`,
    ``,
    `신청일: ${new Date().toISOString().slice(0, 10)}`,
    `신청인: ${args.gpName}`,
    ``,
    `※ 본 신청서는 시스템에서 자동 생성된 결정적 양식입니다. (igotfund.io)`,
    `※ VICS 업로드 시 GP 서명·인감 추가 필요.`,
  ].join('\n');
  return textToPdf(body, '개인투자조합 등록신청서');
}

async function fetchSlotBytes(
  slot: PackageSlot,
  fundId: string,
): Promise<
  | { ok: true; buffer: Buffer; source: 'r2' | 'body' | 'generated' }
  | { ok: false; reason: string }
> {
  if (slot.category === 'GENERATED_REG_FORM' || slot.category === 'GENERATED_INVESTMENT_PLAN') {
    return { ok: false, reason: 'generator must be called separately' };
  }

  const doc = await prisma.legalDocument.findFirst({
    where: {
      fundId,
      category: slot.category,
      status: { in: ['COMPLETED', 'SIGNING'] },
    },
    orderBy: { uploadedAt: 'desc' },
    select: { bodyR2Key: true, body: true, contentType: true, name: true },
  });
  if (!doc) return { ok: false, reason: '문서가 없습니다 (DRAFT/없음).' };

  // 1) R2 PDF
  if (doc.bodyR2Key && storage.isConfigured && storage.get) {
    const got = await storage.get(doc.bodyR2Key);
    if (got) {
      return { ok: true, buffer: got.body, source: 'r2' };
    }
  }

  // 2) body — text/plain이면 PDF 합성, base64면 decode.
  if (doc.body) {
    if (doc.contentType === 'application/pdf') {
      try {
        return { ok: true, buffer: Buffer.from(doc.body, 'base64'), source: 'body' };
      } catch {
        return { ok: false, reason: 'base64 decode 실패.' };
      }
    }
    // text/plain → PDF 즉시 합성.
    try {
      const pdf = await textToPdf(doc.body, doc.name);
      return { ok: true, buffer: pdf, source: 'generated' };
    } catch (e) {
      return { ok: false, reason: `text→PDF 합성 실패: ${e instanceof Error ? e.message : 'unknown'}` };
    }
  }

  return { ok: false, reason: 'body 또는 bodyR2Key가 모두 비어있습니다.' };
}

export async function buildVicsPackage(submissionId: string): Promise<BuildPackageResult> {
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    include: {
      fund: {
        select: {
          id: true,
          name: true,
          slug: true,
          domain: true,
          targetSize: true,
          durationMonths: true,
          gp: { select: { name: true } },
          commitments: {
            select: { id: true, lp: { select: { id: true, name: true, entityType: true } } },
          },
        },
      },
    },
  });
  if (!sub) return { ok: false, missing: [{ filename: '-', category: 'SUBMISSION', reason: '제출 없음.' }] };

  const ctx: PackageContext = {
    targetSizeKrw: sub.fund.targetSize,
    hasCorporateLp: sub.fund.commitments.some(
      (c) => c.lp.entityType === UserEntityType.CORPORATE,
    ),
  };
  const applicableSlots = KVIC_PACKAGE_SLOTS.filter((s) => !s.conditional || s.conditional(ctx));

  const zip = new JSZip();
  const missing: BuildPackageResult['missing'] = [];
  const included: BuildPackageResult['included'] = [];

  // 등록신청서 — 자동 생성.
  try {
    const regFormBuf = await buildRegistrationForm({
      fundName: sub.fund.name,
      gpName: sub.fund.gp.name,
      targetSizeKrw: sub.fund.targetSize,
      recruitedLps: sub.fund.commitments.length,
      durationMonths: sub.fund.durationMonths,
      domain: sub.fund.domain,
    });
    zip.file('01_등록신청서.pdf', regFormBuf);
    included.push({ filename: '01_등록신청서.pdf', category: 'GENERATED_REG_FORM', source: 'generated' });
  } catch (e) {
    missing.push({
      filename: '01_등록신청서.pdf',
      category: 'GENERATED_REG_FORM',
      reason: `생성 실패: ${e instanceof Error ? e.message : 'unknown'}`,
    });
  }

  // R2 + DB 조회를 18 슬롯에 대해 직렬로 돌면 latency가 곱해진다 — Promise.all로 병렬화.
  const slotsToFetch = applicableSlots.filter((s) => s.category !== 'GENERATED_REG_FORM');
  const results = await Promise.all(
    slotsToFetch.map((slot) =>
      fetchSlotBytes(slot, sub.fund.id).then((r) => ({ slot, r })),
    ),
  );
  for (const { slot, r } of results) {
    if (r.ok) {
      zip.file(slot.filename, r.buffer);
      included.push({ filename: slot.filename, category: String(slot.category), source: r.source });
    } else if (!slot.optional) {
      missing.push({
        filename: slot.filename,
        category: String(slot.category),
        reason: r.reason,
      });
    }
  }

  // README — 검수자용 메타.
  const readme = [
    `# KVIC e-제출 패키지`,
    ``,
    `- 조합명: ${sub.fund.name}`,
    `- GP: ${sub.fund.gp.name}`,
    `- 결성액: ${fmtKrw(sub.fund.targetSize)}원`,
    `- 조합원: ${sub.fund.commitments.length}명`,
    `- 빌드일시: ${new Date().toISOString()}`,
    `- 포함 파일: ${included.length}`,
    `- 누락 파일: ${missing.length}`,
    ``,
    included.length > 0 ? `## 포함\n${included.map((i) => `- ${i.filename} (${i.source})`).join('\n')}` : '',
    missing.length > 0 ? `## 누락\n${missing.map((m) => `- ${m.filename}: ${m.reason}`).join('\n')}` : '',
  ].join('\n');
  zip.file('README.md', readme);

  if (missing.length > 0) {
    return { ok: false, missing, included };
  }

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  return { ok: true, zipBuffer, included };
}
