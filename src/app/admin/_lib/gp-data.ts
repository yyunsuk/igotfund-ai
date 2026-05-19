// gp-data.ts — Prisma fetchers + derived helpers for GP workspace (P4)
// 시드의 정한울 GP (`gp.jung@igotfund.io`) 기준으로 펀드·LP·매물·컴플라이언스 데이터를 한 번에 가져온다.

import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

// ─── includes / payload types ──────────────────────────────────────────────

const gpInclude = {
  managedFunds: {
    orderBy: [{ status: 'asc' as const }, { targetCloseAt: 'asc' as const }],
    include: {
      commitments: {
        select: {
          amount: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          lp: { select: { id: true, name: true } },
        },
      },
      deals: { include: { deal: true } },
      _count: { select: { commitments: true } },
    },
  },
  gpDealStatus: {
    include: { deal: true },
    take: 5,
    orderBy: { updatedAt: 'desc' as const },
  },
} satisfies Prisma.UserInclude;

export type GPWorkspace = Prisma.UserGetPayload<{ include: typeof gpInclude }>;
export type GPFund = GPWorkspace['managedFunds'][number];
export type GPFundCommitment = GPFund['commitments'][number];
export type GPFundDeal = GPFund['deals'][number];
export type GPDealStatus = GPWorkspace['gpDealStatus'][number];

// ─── fetchers ──────────────────────────────────────────────────────────────

export async function getGpWorkspace(email = 'gp.jung@igotfund.io'): Promise<GPWorkspace | null> {
  return prisma.user.findUnique({
    where: { email },
    include: gpInclude,
  });
}

export async function getLatestComplianceEvent() {
  return prisma.complianceEvent.findFirst({
    orderBy: { createdAt: 'desc' },
  });
}

export type ComplianceEventLatest = Awaited<ReturnType<typeof getLatestComplianceEvent>>;

export async function getFundBySlugForGp(slug: string, gpId: string) {
  return prisma.fund.findFirst({
    where: { slug, gpId },
    include: {
      gp: true,
      commitments: {
        include: {
          lp: {
            select: {
              id: true,
              name: true,
              lpQualified: true,
              lpKycPassed: true,
              lpTaxRate: true,
            },
          },
          distributions: { select: { amount: true, kind: true, paidAt: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      deals: {
        include: { deal: { select: { companyName: true, slug: true, domain: true, oneLiner: true } } },
      },
      irReports: { orderBy: { publishedAt: 'desc' }, take: 5 },
    },
  });
}
export type FundForGp = NonNullable<Awaited<ReturnType<typeof getFundBySlugForGp>>>;

// ─── derived helpers ───────────────────────────────────────────────────────

export function daysUntil(date: Date): number {
  const ms = date.getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

export function fundedCount(commitments: Array<{ status: string }>): number {
  return commitments.filter((c) => c.status === 'FUNDED' || c.status === 'SIGNED').length;
}

export function progressPct(raised: bigint, target: bigint): number {
  if (target === BigInt(0)) return 0;
  const r = Number(raised);
  const t = Number(target);
  return Math.min(100, Math.round((r / t) * 100));
}

// 펀드 status → 한국어 + tone
export function fundStatusMeta(status: string): {
  label: string;
  tone: 'success' | 'lavender' | 'warn' | 'neutral';
} {
  switch (status) {
    case 'RAISING':
      return { label: '결성 중', tone: 'warn' };
    case 'CLOSED':
      return { label: '결성 완료', tone: 'success' };
    case 'INVESTING':
      return { label: '운용 중', tone: 'lavender' };
    case 'WINDING_DOWN':
      return { label: '청산 중', tone: 'neutral' };
    case 'CLOSED_OUT':
      return { label: '종결', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

// FundDeal stage → 한국어 + dot 색 (col 8 펀드 카드의 매물 dot row)
export function stageDot(stage: string): { label: string; color: string } {
  switch (stage) {
    case 'SCREENING':
      return { label: '검토', color: 'var(--ink-subtle)' };
    case 'DD':
      return { label: '실사', color: 'var(--primary)' };
    case 'NEGOTIATING':
      return { label: '협상', color: 'var(--gp-trust)' };
    case 'COMMITTED':
      return { label: '투자', color: 'var(--success)' };
    case 'PASSED':
      return { label: '거절', color: 'var(--ink-tertiary)' };
    default:
      return { label: stage, color: 'var(--ink-tertiary)' };
  }
}

// stage 분포 카운트 (5개 stage)
export function stageDistribution(deals: Array<{ stage: string }>) {
  const stages = ['SCREENING', 'DD', 'NEGOTIATING', 'COMMITTED', 'PASSED'] as const;
  return stages.map((s) => ({
    stage: s,
    count: deals.filter((d) => d.stage === s).length,
    ...stageDot(s),
  }));
}

// Compliance severity → ComplianceBanner tone
export function complianceTone(severity?: string | null): 'safe' | 'warn' | 'danger' {
  if (!severity) return 'safe';
  if (severity === 'DANGER') return 'danger';
  if (severity === 'WARN') return 'warn';
  return 'safe';
}

// 모든 펀드 합산 AUM (raisedAmount 합)
export function sumAum(funds: Array<{ raisedAmount: bigint }>): bigint {
  return funds.reduce((acc, f) => acc + f.raisedAmount, BigInt(0));
}

// 모든 펀드 합산 LP count (unique LP)
export function uniqueLpCount(funds: Array<{ commitments: Array<{ lp: { id: string } }> }>): number {
  const ids = new Set<string>();
  funds.forEach((f) => f.commitments.forEach((c) => ids.add(c.lp.id)));
  return ids.size;
}
