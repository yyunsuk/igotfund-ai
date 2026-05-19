// Portfolio loader for LP — session-backed.
// PRD v3 V3-8 — 실 NAV·MOIC·IRR 계산을 lib/finance/metrics 로 위임.
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';
import {
  computeMetrics,
  estimateNav,
  xirr,
  type CashflowPoint,
  type PortfolioMetrics,
} from '@/lib/finance/metrics';

export async function getPortfolio() {
  const lpId = await getCurrentLpId();
  if (!lpId) return null;
  const lp = await prisma.user.findUnique({
    where: { id: lpId },
    include: {
      commitments: {
        include: {
          fund: {
            include: {
              gp: { select: { name: true, gpYearsExp: true } },
              deals: {
                include: { deal: { select: { companyName: true, domain: true, mrrKrw: true, mrrGrowth30d: true } } },
              },
            },
          },
          distributions: { orderBy: { paidAt: 'asc' } },
        },
        orderBy: { signedAt: 'desc' },
      },
    },
  });

  return lp;
}

export type LpPortfolio = NonNullable<Awaited<ReturnType<typeof getPortfolio>>>;

export interface KpiSnapshot {
  totalCommit: bigint;
  totalPaid: bigint;       // funded 약정 합
  totalNav: bigint;        // 실 NAV (estimate or override)
  totalDistribution: bigint;
  totalRefund: bigint;
  moic: number;            // (dist + nav) / paid
  dpi: number;
  rvpi: number;
  irr: number;             // annualized (음수 가능)
  lockupSoonest: Date | null;
}

/**
 * V3-8 — LP 포트폴리오 전체 KPI.
 * 펀드별 commitment 마다 metrics 계산 → 합산 + 전체 현금흐름으로 IRR 재계산.
 */
export function computeSnapshot(portfolio: LpPortfolio): KpiSnapshot {
  const asOf = new Date();
  const allFlows: CashflowPoint[] = [];

  let totalCommit = 0n;
  let totalPaid = 0n;
  let totalNav = 0;
  let totalDist = 0n;
  let totalRefund = 0n;
  let lockupSoonest: Date | null = null;

  for (const c of portfolio.commitments) {
    totalCommit += c.amount;
    if (c.expectedTaxRefund) totalRefund += c.expectedTaxRefund;
    const paid = c.fundedAt ? c.amount : 0n;
    totalPaid += paid;

    const distRows = c.distributions.map((d) => ({
      paidAt: d.paidAt,
      amount: Number(d.amount),
    }));
    const distSum = distRows.reduce((s, d) => s + d.amount, 0);
    totalDist += BigInt(Math.round(distSum));

    const navKrw = estimateNav(Number(paid), distSum, c.fundedAt, asOf);
    totalNav += navKrw;

    // 캐시플로우: paid date 음수, 분배 양수
    if (c.fundedAt && paid > 0n) {
      allFlows.push({ date: c.fundedAt, amount: -Number(paid) });
    }
    for (const d of c.distributions) {
      allFlows.push({ date: d.paidAt, amount: Number(d.amount) });
    }
    // 환급은 5월 가정으로 cashflow 에 추가
    if (c.expectedTaxRefund && c.fundedAt) {
      const refundDate = new Date(c.fundedAt.getFullYear() + 1, 4, 31);
      allFlows.push({ date: refundDate, amount: Number(c.expectedTaxRefund) });
    }
    // lockup
    if (c.fundedAt) {
      const lockExpire = new Date(c.fundedAt);
      lockExpire.setFullYear(lockExpire.getFullYear() + 3);
      if (!lockupSoonest || lockExpire < lockupSoonest) lockupSoonest = lockExpire;
    }
  }

  // 마지막에 NAV 잔여를 한 시점(now)으로 입력
  if (totalNav > 0) allFlows.push({ date: asOf, amount: totalNav });

  const paidNum = Math.max(1, Number(totalPaid));
  const dpi = Number(totalDist) / paidNum;
  const rvpi = totalNav / paidNum;
  const moic = dpi + rvpi;
  const irr = xirr(allFlows);

  return {
    totalCommit,
    totalPaid,
    totalNav: BigInt(Math.round(totalNav)),
    totalDistribution: totalDist,
    totalRefund,
    moic,
    dpi,
    rvpi,
    irr: Number.isFinite(irr) ? irr : 0,
    lockupSoonest,
  };
}

/** 펀드 1건 metrics — FundExpandRow 등에서 사용. */
export function computeCommitmentMetrics(
  c: LpPortfolio['commitments'][number],
): PortfolioMetrics {
  return computeMetrics({
    commitKrw: Number(c.amount),
    paidKrw: c.fundedAt ? Number(c.amount) : 0,
    fundedAt: c.fundedAt,
    distributions: c.distributions.map((d) => ({
      paidAt: d.paidAt,
      amount: Number(d.amount),
    })),
  });
}

export function buildCashflowSeries(portfolio: LpPortfolio) {
  // 12개월 cumulative 분배 + 환급
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const months: { label: string; date: Date; distribution: number; refund: number; cum: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(start);
    d.setMonth(d.getMonth() + i);
    months.push({
      label: `${d.getMonth() + 1}월`,
      date: d,
      distribution: 0,
      refund: 0,
      cum: 0,
    });
  }
  for (const c of portfolio.commitments) {
    for (const dist of c.distributions) {
      const idx = months.findIndex(
        (m) =>
          dist.paidAt.getFullYear() === m.date.getFullYear() &&
          dist.paidAt.getMonth() === m.date.getMonth(),
      );
      if (idx >= 0) months[idx].distribution += Number(dist.amount);
    }
    // refund — 5월에 집중
    if (c.expectedTaxRefund && c.fundedAt) {
      const refundDate = new Date(c.fundedAt.getFullYear() + 1, 4, 31); // 다음해 5월
      const idx = months.findIndex(
        (m) =>
          refundDate.getFullYear() === m.date.getFullYear() &&
          refundDate.getMonth() === m.date.getMonth(),
      );
      if (idx >= 0) months[idx].refund += Number(c.expectedTaxRefund);
    }
  }
  let cum = 0;
  for (const m of months) {
    cum += m.distribution + m.refund;
    m.cum = cum;
  }
  return months;
}
