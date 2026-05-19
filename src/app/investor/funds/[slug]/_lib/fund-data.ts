// fund-data.ts — Prisma fetchers + derived helpers for the fund detail page.

import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

const fundDetailInclude = {
  gp: true,
  deals: { include: { deal: true } },
  commitments: { select: { amount: true, status: true } },
  qa: { orderBy: { askedAt: 'desc' as const }, take: 5 },
  irReports: { orderBy: { publishedAt: 'desc' as const }, take: 1 },
} satisfies Prisma.FundInclude;

export type FundDetail = Prisma.FundGetPayload<{ include: typeof fundDetailInclude }>;

export async function getFundBySlug(slug: string): Promise<FundDetail | null> {
  return prisma.fund.findUnique({
    where: { slug },
    include: fundDetailInclude,
  });
}

// 같은 GP가 운영했던 다른 펀드들 — 트랙 카드 row.
export async function getPastFundsByGp(gpId: string, currentFundId: string) {
  const funds = await prisma.fund.findMany({
    where: {
      gpId,
      id: { not: currentFundId },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      deals: { select: { id: true, stage: true, investedAmount: true } },
      commitments: { select: { amount: true, status: true } },
    },
  });
  return funds;
}

export type PastFund = Awaited<ReturnType<typeof getPastFundsByGp>>[number];

export async function listFunds() {
  return prisma.fund.findMany({
    orderBy: [{ status: 'asc' }, { targetCloseAt: 'asc' }],
    include: {
      gp: { select: { id: true, name: true, gpYearsExp: true, gpPriorExits: true, gpLpNps: true } },
      _count: { select: { commitments: true, deals: true } },
    },
  });
}

export type FundListItem = Awaited<ReturnType<typeof listFunds>>[number];

// ─── derived helpers ────────────────────────────────────────────────────────

export function daysUntil(date: Date): number {
  const ms = date.getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function fundedCommitmentCount(
  commitments: Array<{ status: string }>,
): number {
  return commitments.filter((c) => c.status === 'FUNDED' || c.status === 'SIGNED').length;
}

export function progressPct(raised: bigint, target: bigint): number {
  if (target === BigInt(0)) return 0;
  // BigInt → Number for ratio (펀드 사이즈는 안전 범위)
  const r = Number(raised);
  const t = Number(target);
  return Math.min(100, Math.round((r / t) * 100));
}

// 펀드 도메인 한국어 라벨 (간단 매핑, 필요시 확장)
export function domainLabel(domain: string): string {
  const map: Record<string, string> = {
    'AI Agent': 'Agent (LLM 응용)',
    'B2B SaaS': 'B2B SaaS',
    'Cross-domain': '크로스 도메인',
  };
  return map[domain] ?? domain;
}

export function statusMeta(status: string): { label: string; tone: 'success' | 'lavender' | 'neutral' } {
  switch (status) {
    case 'RAISING':
      return { label: '결성 중', tone: 'success' };
    case 'INVESTING':
      return { label: '운용 중', tone: 'lavender' };
    case 'CLOSED':
      return { label: '결성 완료', tone: 'lavender' };
    case 'WINDING_DOWN':
      return { label: '청산 진행', tone: 'neutral' };
    case 'CLOSED_OUT':
      return { label: '종결', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

export function trackLabel(track: string): string {
  switch (track) {
    case 'A_BLIND_POOL':
      return 'Blind Pool';
    case 'B_PER_DEAL':
      return 'Per-Deal SPV';
    case 'C_HYBRID':
      return 'Core + Side SPV';
    default:
      return track;
  }
}

// stage → 한국어 + tone for anonymized deal cards
export function stageMeta(stage: string): { label: string; tone: 'amber' | 'lavender' | 'neutral' | 'success' } {
  switch (stage) {
    case 'COMMITTED':
      return { label: '투자 완료', tone: 'amber' };
    case 'NEGOTIATING':
      return { label: 'Term Sheet 협상', tone: 'lavender' };
    case 'DD':
      return { label: '실사 중', tone: 'lavender' };
    case 'SCREENING':
      return { label: '검토 중', tone: 'neutral' };
    case 'PASSED':
      return { label: '거절', tone: 'neutral' };
    default:
      return { label: stage, tone: 'neutral' };
  }
}

// 매물명 익명화 — 첫 글자 + 별표
export function anonymize(name: string): string {
  if (!name) return '◇◇◇';
  const first = name.slice(0, 1);
  return `${first}${'•'.repeat(Math.max(2, Math.min(6, name.length - 1)))}`;
}
