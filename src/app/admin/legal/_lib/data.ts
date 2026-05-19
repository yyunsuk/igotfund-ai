// admin/legal — LegalDocument + LegalAuditLog 실 DB.
import { prisma } from '@/lib/prisma';
import { LegalDocCategory, LegalDocStatus } from '@prisma/client';

export const LEGAL_CATEGORY_LABEL: Record<LegalDocCategory, string> = {
  CHARTER: '정관',
  LP_AGREEMENT: 'LP 약정서',
  GP_AGREEMENT: 'GP 운용약정',
  PRIVACY: '개인정보처리방침',
  TERMS: '이용약관',
  DD_REPORT: '실사 보고서',
  // P0-1 — KBAN 14종 결성 서류
  FORMATION_MINUTES: '결성총회 의사록',
  RESOLUTION: '결성총회 의결서',
  MEMBER_ROSTER: '조합원명부',
  CAPITAL_RECEIPT: '출자증표',
  PRIVACY_CONSENT_GP: '개인정보 동의서 (GP용)',
  PRIVACY_CONSENT_LP: '개인정보 동의서 (LP용)',
  GP_EXPLANATION: 'GP 소명서',
  AUDIT_TRAIL: '감사추적증명서',
  STAMP_REGISTRY: '조합인감등록부',
  // P1-4 — 외부 발급 업로드
  BANK_BALANCE_CERT: '잔액증명서',
  TAX_NO_CERT: '고유번호증',
  BANK_TXN_PROOF: '통장사본·거래내역',
  GP_CREDIT_REPORT: 'GP 신용정보조회서',
  CORP_LP_BIZREG: '법인 LP 사업자등록증',
  TRUST_AGREEMENT: '신탁 위탁계약서',
  FORMATION_PLAN_APPROVAL: '결성계획 승인공문',
};

export const LEGAL_STATUS_PILL: Record<
  LegalDocStatus,
  { tone: 'warn' | 'lavender' | 'success' | 'neutral'; label: string }
> = {
  DRAFT: { tone: 'warn', label: '초안' },
  SIGNING: { tone: 'lavender', label: '서명 진행' },
  COMPLETED: { tone: 'success', label: '서명 완료' },
  ARCHIVED: { tone: 'neutral', label: '보관' },
};

export const ORDERED_CATEGORIES: LegalDocCategory[] = [
  'CHARTER',
  'LP_AGREEMENT',
  'GP_AGREEMENT',
  'FORMATION_MINUTES',
  'RESOLUTION',
  'PRIVACY_CONSENT_GP',
  'PRIVACY_CONSENT_LP',
  'MEMBER_ROSTER',
  'CAPITAL_RECEIPT',
  'GP_EXPLANATION',
  'AUDIT_TRAIL',
  'STAMP_REGISTRY',
  // P1-4 — 외부 업로드
  'BANK_BALANCE_CERT',
  'TAX_NO_CERT',
  'BANK_TXN_PROOF',
  'GP_CREDIT_REPORT',
  'CORP_LP_BIZREG',
  'TRUST_AGREEMENT',
  'FORMATION_PLAN_APPROVAL',
  'DD_REPORT',
  'PRIVACY',
  'TERMS',
];

// fundName이 별도 표시되는 카테고리 (fund-specific docs는 이미 name에 fund 포함됨)
const FUND_INCLUDED_CATEGORIES = new Set<LegalDocCategory>([
  'LP_AGREEMENT',
  'CHARTER',
  'GP_AGREEMENT',
  'DD_REPORT',
  'FORMATION_MINUTES',
  'RESOLUTION',
  'PRIVACY_CONSENT_GP',
  'PRIVACY_CONSENT_LP',
  'MEMBER_ROSTER',
  'CAPITAL_RECEIPT',
  'GP_EXPLANATION',
  'AUDIT_TRAIL',
  'STAMP_REGISTRY',
  // P1-4 — 외부 업로드
  'BANK_BALANCE_CERT',
  'TAX_NO_CERT',
  'BANK_TXN_PROOF',
  'GP_CREDIT_REPORT',
  'CORP_LP_BIZREG',
  'TRUST_AGREEMENT',
  'FORMATION_PLAN_APPROVAL',
]);

export function shouldShowFundName(category: LegalDocCategory): boolean {
  return !FUND_INCLUDED_CATEGORIES.has(category);
}

function sizeToKb(s: string): number {
  const m = s.match(/^([\d.]+)\s*(KB|MB|GB)/i);
  if (!m) return 0;
  const v = parseFloat(m[1]);
  const unit = m[2].toUpperCase();
  if (unit === 'MB') return v * 1024;
  if (unit === 'GB') return v * 1024 * 1024;
  return v;
}

export async function getLegalData() {
  const [docs, audits] = await Promise.all([
    prisma.legalDocument.findMany({
      orderBy: { uploadedAt: 'desc' },
    }),
    prisma.legalAuditLog.findMany({
      orderBy: { at: 'desc' },
      take: 12,
      include: { doc: { select: { name: true } } },
    }),
  ]);

  const totalSizeKb = docs.reduce((acc, d) => acc + sizeToKb(d.fileSize), 0);
  return { docs, audits, totalSizeKb };
}
