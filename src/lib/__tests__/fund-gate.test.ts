// P1-1 — Fund lifecycle gate 검증.
import { describe, it, expect } from 'vitest';
import {
  assertFundCanInvestInDeals,
  assertFundCanAcceptLpCommitments,
} from '../legal/fund-gate';
import { FUND_STATUS_LABEL } from '../labels';
import type { FundStatus } from '@prisma/client';

const ALL_STATUSES: FundStatus[] = [
  'DRAFT',
  'PLAN_SUBMITTED',
  'PLAN_APPROVED',
  'RAISING',
  'FUNDED',
  'REGISTERING',
  'CLOSED',
  'INVESTING',
  'WINDING_DOWN',
  'CLOSED_OUT',
];

describe('assertFundCanInvestInDeals', () => {
  it('CLOSED·INVESTING만 허용', () => {
    expect(assertFundCanInvestInDeals('CLOSED').ok).toBe(true);
    expect(assertFundCanInvestInDeals('INVESTING').ok).toBe(true);
  });

  it('등록 전 모든 상태는 NOT_REGISTERED 차단', () => {
    for (const s of ['DRAFT', 'PLAN_SUBMITTED', 'PLAN_APPROVED', 'RAISING', 'FUNDED', 'REGISTERING'] as FundStatus[]) {
      const r = assertFundCanInvestInDeals(s);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.code).toBe('NOT_REGISTERED');
    }
  });

  it('청산·종결 차단 (TERMINATED)', () => {
    for (const s of ['WINDING_DOWN', 'CLOSED_OUT'] as FundStatus[]) {
      const r = assertFundCanInvestInDeals(s);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.code).toBe('TERMINATED');
    }
  });
});

describe('assertFundCanAcceptLpCommitments', () => {
  it('RAISING·PLAN_APPROVED 허용', () => {
    expect(assertFundCanAcceptLpCommitments('RAISING').ok).toBe(true);
    expect(assertFundCanAcceptLpCommitments('PLAN_APPROVED').ok).toBe(true);
  });

  it('DRAFT·PLAN_SUBMITTED 차단 (승인 전)', () => {
    expect(assertFundCanAcceptLpCommitments('DRAFT').ok).toBe(false);
    expect(assertFundCanAcceptLpCommitments('PLAN_SUBMITTED').ok).toBe(false);
  });

  it('FUNDED 이후 차단', () => {
    for (const s of ['FUNDED', 'REGISTERING', 'CLOSED', 'INVESTING'] as FundStatus[]) {
      expect(assertFundCanAcceptLpCommitments(s).ok).toBe(false);
    }
  });
});

describe('FUND_STATUS_LABEL', () => {
  it('모든 status에 한국어 라벨', () => {
    for (const s of ALL_STATUSES) {
      expect(FUND_STATUS_LABEL[s]).toBeTruthy();
    }
  });
});
