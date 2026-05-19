// P1-4 — 외부 발급 서류 7종 업로드 슬롯 정의 (KBAN 14종 중 외부에서 발급되어 GP가 업로드해야 하는 항목).
//
// KBAN 매뉴얼 (2023.12) "등록서류 작성 시 유의사항" 기준.
// - 잔액증명서·GP 신용정보조회서는 신청일 전 7일 이내 발급
// - 신탁 위탁계약서는 출자총액 20억 이상일 때만 필수
// - 법인 LP 사업자등록증은 법인 LP가 있을 때만 필수

import { LegalDocCategory } from '@prisma/client';

export interface ExternalDocSlot {
  category: LegalDocCategory;
  label: string;
  description: string;
  requiresIssueDate: boolean; // 7일 이내 발급 검증
  acceptMimes: string[];
  conditional?: 'CORP_LP' | 'TRUST_20B'; // 조건부 노출
  hint: string;
}

export const EXTERNAL_DOC_SLOTS: readonly ExternalDocSlot[] = [
  {
    category: LegalDocCategory.BANK_BALANCE_CERT,
    label: '잔액증명서',
    description: '조합 명의 계좌의 잔액증명서. 출자총액 이상.',
    requiresIssueDate: true,
    acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'],
    hint: '은행 영업점·인터넷뱅킹 발급. 신청일 전 7일 이내 발급분만 인정.',
  },
  {
    category: LegalDocCategory.TAX_NO_CERT,
    label: '고유번호증',
    description: '관할세무서 발급. 형식: 000-80-00000.',
    requiresIssueDate: false,
    acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'],
    hint: '결성계획 승인 후 세무서 방문하여 조합 고유번호 신청.',
  },
  {
    category: LegalDocCategory.BANK_TXN_PROOF,
    label: '통장사본·거래내역',
    description: '조합원 출자 입금 내역. 조합원·금액 일치 필수.',
    requiresIssueDate: false,
    acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'],
    hint: '입금자명·금액이 조합원명부와 정확히 일치해야 함. 불일치 시 GP 소명서 별도 첨부.',
  },
  {
    category: LegalDocCategory.GP_CREDIT_REPORT,
    label: 'GP 신용정보조회서',
    description: 'NICE·KCB 등 신용평가사 발급. 3개월 이상 1천만원↑ 채무 없음 확인.',
    requiresIssueDate: true,
    acceptMimes: ['application/pdf'],
    hint: 'credit4u·NICE지키미 등에서 발급. 신청일 전 7일 이내.',
  },
  {
    category: LegalDocCategory.CORP_LP_BIZREG,
    label: '법인 LP 사업자등록증',
    description: '법인 LP가 있는 경우 모든 법인 LP의 사업자등록증 첨부.',
    requiresIssueDate: false,
    acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'],
    conditional: 'CORP_LP',
    hint: '법인 LP가 1명도 없으면 불요.',
  },
  {
    category: LegalDocCategory.TRUST_AGREEMENT,
    label: '신탁 위탁계약서',
    description: '출자총액 20억원 이상 조합의 경우 신탁업자와 체결.',
    requiresIssueDate: false,
    acceptMimes: ['application/pdf'],
    conditional: 'TRUST_20B',
    hint: '출자총액 20억원 미만이면 불요.',
  },
  {
    category: LegalDocCategory.FORMATION_PLAN_APPROVAL,
    label: '결성계획 승인공문',
    description: '결성계획 신청 → 14영업일 후 협회 발급 공문.',
    requiresIssueDate: false,
    acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'],
    hint: '결성계획 승인 후 등록 신청 시 필수 첨부.',
  },
];

const TRUST_THRESHOLD_KRW = 2_000_000_000n; // 20억원

export function isSlotApplicable(
  slot: ExternalDocSlot,
  ctx: { hasCorporateLp: boolean; targetSizeKrw: bigint },
): boolean {
  if (!slot.conditional) return true;
  if (slot.conditional === 'CORP_LP') return ctx.hasCorporateLp;
  if (slot.conditional === 'TRUST_20B') return ctx.targetSizeKrw >= TRUST_THRESHOLD_KRW;
  return true;
}

export function slotByCategory(category: LegalDocCategory): ExternalDocSlot | undefined {
  return EXTERNAL_DOC_SLOTS.find((s) => s.category === category);
}

const ISSUED_WITHIN_DAYS = 7;

export interface IssueDateValidation {
  ok: boolean;
  reason: string | null;
}

/** 신청일 전 7일 이내 발급 검증. ISO 날짜 문자열 또는 Date 입력. */
export function validateIssueDate(
  issuedAt: Date | null | undefined,
  now: Date = new Date(),
): IssueDateValidation {
  if (!issuedAt) {
    return { ok: false, reason: '발급일을 입력하세요.' };
  }
  const diffMs = now.getTime() - issuedAt.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays < 0) {
    return { ok: false, reason: '발급일이 미래입니다.' };
  }
  if (diffDays > ISSUED_WITHIN_DAYS) {
    return {
      ok: false,
      reason: `발급일 ${diffDays}일 경과 — 신청일 전 ${ISSUED_WITHIN_DAYS}일 이내 발급분만 인정 (KBAN 매뉴얼).`,
    };
  }
  return { ok: true, reason: null };
}

export const EXTERNAL_DOC_MAX_BYTES = 25 * 1024 * 1024; // 25MB
