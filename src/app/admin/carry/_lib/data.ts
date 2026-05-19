// /admin/carry — 관리보수 + 캐리 적립 산출 helper
// schema에 MgmtFee / Carry 모델이 없으므로 mock 산출.

import type { GPFund } from '@/app/admin/_lib/gp-data';

export const MGMT_FEE_RATE = 0.02;  // 2%/년
export const CARRY_RATE = 0.2;      // 20% performance fee
export const HURDLE_RATE = 0.08;    // 8% 우선수익 (LP)

export interface CarryFundRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  raisedAmount: bigint;
  elapsedYears: number;          // 결성 후 경과 년수
  durationYears: number;
  mgmtAccrued: bigint;           // 누적 관리보수
  mgmtRemaining: bigint;         // 잔여 운용기간 관리보수
  carryAtIrr: (irrPct: number) => bigint; // IRR x% 가정 시 carry pool
}

export function summarizeFunds(funds: GPFund[]): CarryFundRow[] {
  const now = Date.now();
  return funds.map((f) => {
    const elapsedMs = now - new Date(f.createdAt ?? f.raisingOpenAt).getTime();
    const elapsedYears = Math.max(0, elapsedMs / (365 * 86_400_000));
    const durationYears = f.durationMonths / 12;
    const accrued = BigInt(
      Math.round(Number(f.raisedAmount) * MGMT_FEE_RATE * Math.min(elapsedYears, durationYears)),
    );
    const remaining = BigInt(
      Math.round(
        Number(f.raisedAmount) * MGMT_FEE_RATE * Math.max(0, durationYears - elapsedYears),
      ),
    );
    const principal = Number(f.raisedAmount);

    return {
      id: f.id,
      name: f.name,
      slug: f.slug,
      status: f.status,
      raisedAmount: f.raisedAmount,
      elapsedYears,
      durationYears,
      mgmtAccrued: accrued,
      mgmtRemaining: remaining,
      // carry pool = max(0, (final value - principal × (1 + hurdle)^duration)) × carry rate
      carryAtIrr: (irrPct: number) => {
        const irr = irrPct / 100;
        const finalValue = principal * Math.pow(1 + irr, durationYears);
        const hurdle = principal * Math.pow(1 + HURDLE_RATE, durationYears);
        const above = Math.max(0, finalValue - hurdle);
        return BigInt(Math.round(above * CARRY_RATE));
      },
    };
  });
}

export function sumRaised(rows: CarryFundRow[]): bigint {
  return rows.reduce((acc, r) => acc + r.raisedAmount, BigInt(0));
}

export function sumMgmtAccrued(rows: CarryFundRow[]): bigint {
  return rows.reduce((acc, r) => acc + r.mgmtAccrued, BigInt(0));
}

export function sumMgmtRemaining(rows: CarryFundRow[]): bigint {
  return rows.reduce((acc, r) => acc + r.mgmtRemaining, BigInt(0));
}

export function sumCarryAt(rows: CarryFundRow[], irrPct: number): bigint {
  return rows.reduce((acc, r) => acc + r.carryAtIrr(irrPct), BigInt(0));
}
