// /investor/tax — 조특법 16조 환급 산출 helper
// 벤처조합 출자금의 10% 소득공제 (최대 5천만원/year) — mock 산출.

import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export const REFUND_RATE_CAP = 0.1;         // 10% 소득공제
export const REFUND_ANNUAL_CAP = BigInt(50_000_000); // 5천만원

export async function getCurrentLpForTax() {
  const lpId = await getCurrentLpId();
  if (!lpId) return null;
  return prisma.user.findUnique({
    where: { id: lpId },
    select: {
      id: true,
      name: true,
      email: true,
      lpKycPassed: true,
      lpTaxRate: true,
    },
  });
}

export async function getFundedCommitmentsForLp(lpId: string) {
  return prisma.commitment.findMany({
    where: {
      lpId,
      status: { in: ['SIGNED', 'FUNDED'] },
    },
    orderBy: { fundedAt: 'desc' },
    include: {
      fund: {
        select: {
          id: true,
          slug: true,
          name: true,
          domain: true,
          track: true,
          gp: { select: { name: true } },
        },
      },
    },
  });
}

export type FundedCommitmentForTax = Awaited<ReturnType<typeof getFundedCommitmentsForLp>>[number];

export function computeRefund(amount: bigint, taxRatePct: number): bigint {
  const rate = Math.min(REFUND_RATE_CAP, taxRatePct / 100);
  return BigInt(Math.round(Number(amount) * rate));
}

export function totalRefund(rows: FundedCommitmentForTax[], taxRatePct: number): bigint {
  const raw = rows.reduce((acc, r) => acc + computeRefund(r.amount, taxRatePct), BigInt(0));
  return raw > REFUND_ANNUAL_CAP ? REFUND_ANNUAL_CAP : raw;
}

export function nextRefundDeadline(): Date {
  const now = new Date();
  const year = now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear();
  return new Date(year, 4, 31); // 5월 31일
}

export interface TaxBracket {
  label: string;
  rate: number; // percent
}

export const TAX_BRACKETS: TaxBracket[] = [
  { label: '6.6% (1,400만원 이하)', rate: 6.6 },
  { label: '16.5% (5,000만원 이하)', rate: 16.5 },
  { label: '26.4% (8,800만원 이하)', rate: 26.4 },
  { label: '38.5% (1.5억 이하)', rate: 38.5 },
  { label: '41.8% (3억 이하)', rate: 41.8 },
  { label: '44.0% (5억 이하)', rate: 44.0 },
  { label: '46.2% (10억 이하)', rate: 46.2 },
  { label: '49.5% (10억 초과)', rate: 49.5 },
];
