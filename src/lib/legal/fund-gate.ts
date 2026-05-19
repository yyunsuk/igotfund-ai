// P1-1 — Fund lifecycle gate helpers.
// 결성계획 → 등록 → 운용 단계별 허용/차단 정책.
// 벤처투자 촉진에 관한 법률 — 등록 승인 전 deal investment 불가.
import type { FundStatus } from '@prisma/client';

export type FundGateError =
  | { ok: false; code: 'NOT_REGISTERED'; message: string }
  | { ok: false; code: 'NOT_RAISING'; message: string }
  | { ok: false; code: 'TERMINATED'; message: string };

export type FundGateOk = { ok: true };
export type FundGateResult = FundGateOk | FundGateError;

/** Deal 투자 가능 여부 — fund.status가 CLOSED·INVESTING 일 때만 허용. */
export function assertFundCanInvestInDeals(status: FundStatus): FundGateResult {
  switch (status) {
    case 'CLOSED':
    case 'INVESTING':
      return { ok: true };
    case 'WINDING_DOWN':
    case 'CLOSED_OUT':
      return {
        ok: false,
        code: 'TERMINATED',
        message: '청산/종결된 펀드는 신규 deal 투자가 불가합니다.',
      };
    default:
      return {
        ok: false,
        code: 'NOT_REGISTERED',
        message:
          '중기부 등록 승인 전에는 deal 투자가 불가합니다. KVIC 등록 신청 → 수리(2~3주) 후 다시 시도하세요.',
      };
  }
}

/** LP 약정 가능 여부 — RAISING 또는 PLAN_APPROVED 일 때 허용 (등록 전이라도 모집은 가능). */
export function assertFundCanAcceptLpCommitments(status: FundStatus): FundGateResult {
  switch (status) {
    case 'RAISING':
    case 'PLAN_APPROVED':
      return { ok: true };
    case 'CLOSED':
    case 'INVESTING':
    case 'FUNDED':
    case 'REGISTERING':
      return {
        ok: false,
        code: 'NOT_RAISING',
        message: '이미 결성이 진행 중이거나 완료된 펀드는 신규 LP 약정을 받을 수 없습니다.',
      };
    case 'DRAFT':
    case 'PLAN_SUBMITTED':
      return {
        ok: false,
        code: 'NOT_RAISING',
        message: '결성계획 승인 전에는 LP 약정을 받을 수 없습니다.',
      };
    default:
      return {
        ok: false,
        code: 'TERMINATED',
        message: '청산/종결 펀드는 LP 약정을 받을 수 없습니다.',
      };
  }
}

