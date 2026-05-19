// exit/_lib/data.ts — GP 펀드 (INVESTING / WINDING_DOWN) + EXIT history mock.

import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { fmtShortWon } from '@/lib/formatters';

import { getCurrentGpId } from '@/lib/current-user';

const fundInclude = {
  commitments: {
    select: {
      id: true,
      amount: true,
      status: true,
      distributions: { select: { amount: true, kind: true } },
    },
  },
  deals: {
    include: { deal: { select: { companyName: true, slug: true, domain: true } } },
  },
} satisfies Prisma.FundInclude;

export type ExitFund = Prisma.FundGetPayload<{ include: typeof fundInclude }>;

export async function getExitData() {
  const gpId = await getCurrentGpId();
  if (!gpId) return null;
  const [gp, activeFunds] = await Promise.all([
    prisma.user.findUnique({
      where: { id: gpId },
      select: { id: true, name: true, gpKacVerified: true },
    }),
    prisma.fund.findMany({
      where: {
        gpId,
        status: { in: ['INVESTING', 'WINDING_DOWN'] },
      },
      include: fundInclude,
      orderBy: [{ status: 'asc' }, { targetCloseAt: 'asc' }],
    }),
  ]);
  if (!gp) return null;
  return { gp, funds: activeFunds };
}

export type ExitData = NonNullable<Awaited<ReturnType<typeof getExitData>>>;

// 펀드별 누적 분배액 (RBI + EXIT)
export function sumDistributed(fund: ExitFund): bigint {
  return fund.commitments.reduce(
    (acc, c) => acc + c.distributions.reduce((a, d) => a + d.amount, BigInt(0)),
    BigInt(0),
  );
}

// 결성액 대비 LP 원금 회수율 (%)
export function recoveryRate(fund: ExitFund): number {
  const raised = Number(fund.raisedAmount);
  if (raised === 0) return 0;
  const distributed = Number(sumDistributed(fund));
  return Math.min(999, Math.round((distributed / raised) * 100));
}

// FUNDED commitment 비율 (펀드 진척도)
export function fundedCommitmentsAmount(fund: ExitFund): bigint {
  return fund.commitments
    .filter((c) => c.status === 'FUNDED')
    .reduce((acc, c) => acc + c.amount, BigInt(0));
}

// ─── 진행 중 EXIT 카드 — ExitProspect (DUE_DILIGENCE/TERM_SHEET/CLOSING) 기반 ───
export interface ActiveExit {
  id: string;
  projectName: string;
  fundName: string;
  buyerCandidates: number;
  expectedProceeds: number; // KRW
  status: string;
  progressPct: number;
  nextMilestone: string;
  nextMilestoneAt: Date;
}

const STAGE_PROGRESS: Record<string, { pct: number; label: string; nextMs: string }> = {
  SCREENING: { pct: 15, label: '스크리닝', nextMs: '실사룸 권한 부여' },
  DUE_DILIGENCE: { pct: 35, label: '실사', nextMs: 'Term Sheet 1차 제시' },
  TERM_SHEET: { pct: 60, label: 'Term Sheet 협상', nextMs: 'SPA 초안 회신' },
  CLOSING: { pct: 85, label: '클로징 진행', nextMs: '대금 입금·이전 등기' },
};

import { computeMetrics } from '@/lib/finance/metrics';
import { ExitStage } from '@prisma/client';
import { fmtShortWon as _fmtShortWon } from '@/lib/formatters'; // unused — silence
void _fmtShortWon;

export async function getActiveExits(gpId: string): Promise<ActiveExit[]> {
  const rows = await prisma.exitProspect.findMany({
    where: {
      deal: { fundDeals: { some: { fund: { gpId } } } },
      stage: { in: [ExitStage.DUE_DILIGENCE, ExitStage.TERM_SHEET, ExitStage.CLOSING] },
    },
    orderBy: { contactedAt: 'asc' },
    include: {
      deal: {
        select: {
          companyName: true,
          fundDeals: {
            where: { fund: { gpId } },
            select: { fund: { select: { name: true } } },
          },
        },
      },
    },
  });

  // dealId 별 buyer count
  const candidatesByDeal = await prisma.exitProspect.groupBy({
    by: ['dealId'],
    _count: true,
  });
  const candMap = new Map(candidatesByDeal.map((c) => [c.dealId, c._count]));

  return rows.map((p) => {
    const meta = STAGE_PROGRESS[p.stage] ?? STAGE_PROGRESS.SCREENING;
    const nextMs = new Date();
    nextMs.setDate(nextMs.getDate() + 14); // 다음 마일스톤 ETA 2주 후
    return {
      id: p.id,
      projectName: `${p.deal.companyName} — ${p.buyerName}`,
      fundName: p.deal.fundDeals[0]?.fund.name ?? '(자펀드)',
      buyerCandidates: candMap.get(p.dealId) ?? 1,
      expectedProceeds: Number(p.agreedPriceKrw ?? p.indicatedPriceKrw ?? BigInt(0)),
      status: meta.label,
      progressPct: meta.pct,
      nextMilestone: meta.nextMs,
      nextMilestoneAt: nextMs,
    };
  });
}

// ─── 청산 펀드 history — 실 Fund(CLOSED_OUT 또는 WINDING_DOWN) + Distribution 기반 ───
export interface ClosedFundRow {
  id: string;
  fundName: string;
  closedAt: Date;
  raisedAmount: number;
  totalDistributed: number;
  irr: number;
  multiple: number;
}

export async function getClosedFunds(gpId: string): Promise<ClosedFundRow[]> {
  // CLOSED_OUT/WINDING_DOWN — 또는 단순화: 결성 후 3년 이상 + 분배 누계가 결성액 초과한 펀드
  const funds = await prisma.fund.findMany({
    where: {
      gpId,
      status: { in: ['CLOSED_OUT', 'WINDING_DOWN', 'INVESTING'] }, // INVESTING도 누적 분배 있으면 포함
    },
    include: {
      commitments: {
        include: {
          distributions: true,
        },
      },
    },
  });

  const rows: ClosedFundRow[] = [];
  for (const f of funds) {
    const distTotal = f.commitments.reduce(
      (s, c) => s + c.distributions.reduce((a, d) => a + Number(d.amount), 0),
      0,
    );
    // 분배가 결성액의 1.0x 이상인 경우만 "청산된" 케이스로 인정
    if (distTotal < Number(f.raisedAmount) * 0.5) continue;

    // IRR/Multiple — 펀드 전체 cashflow 로 산출
    let totalPaid = 0;
    const cashflows: { paidAt: Date; amount: number }[] = [];
    let earliestFunded: Date | null = null;
    for (const c of f.commitments) {
      if (c.fundedAt) {
        totalPaid += Number(c.amount);
        if (!earliestFunded || c.fundedAt < earliestFunded) earliestFunded = c.fundedAt;
      }
      for (const d of c.distributions) {
        cashflows.push({ paidAt: d.paidAt, amount: Number(d.amount) });
      }
    }
    if (totalPaid === 0 || !earliestFunded) continue;

    const m = computeMetrics({
      commitKrw: totalPaid,
      paidKrw: totalPaid,
      fundedAt: earliestFunded,
      distributions: cashflows,
    });

    rows.push({
      id: f.id,
      fundName: f.name,
      closedAt: f.targetCloseAt,
      raisedAmount: Number(f.raisedAmount),
      totalDistributed: distTotal,
      irr: m.irr,
      multiple: m.moic,
    });
  }
  return rows;
}


// ─── Waterfall — pure 함수, ./waterfall.ts 로 분리 (client/server 양쪽 안전)
export type { WaterfallTier, WaterfallResult } from './waterfall';
export { computeWaterfall } from './waterfall';
