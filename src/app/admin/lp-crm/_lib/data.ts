import { prisma } from '@/lib/prisma';
import { CommitmentStatus, FundStatus, UserRole } from '@prisma/client';
import { getInitial } from '@/lib/formatters';

import { getCurrentGpId } from '@/lib/current-user';

export type LpSegment = 'repeat' | 'new' | 'interested' | 'dormant';

export const SEGMENT_LABEL: Record<LpSegment, string> = {
  repeat: '반복 LP',
  new: '신규 LP',
  interested: '관심 LP',
  dormant: '휴면 LP',
};

export const SEGMENT_DESC: Record<LpSegment, string> = {
  repeat: '2회 이상 약정 — 핵심 자산',
  new: '1회 약정 — 다음 펀드 우선 노출',
  interested: '적격 LP, 약정 미시도',
  dormant: '미적격 또는 6개월+ 미반응',
};

export const SEGMENT_TONE: Record<LpSegment, 'success' | 'lavender' | 'gp' | 'neutral'> = {
  repeat: 'success',
  new: 'lavender',
  interested: 'gp',
  dormant: 'neutral',
};

export interface LpRow {
  id: string;
  name: string;
  initial: string;
  email: string;
  segment: LpSegment;
  kycPassed: boolean;
  qualified: boolean;
  taxRate: number | null;
  commitCount: number;
  totalCommitted: bigint;
  lastEngagementDays: number | null;
  npsMock: number; // 1..5
  ourFundCount: number; // commits to current GP funds
}

export interface LpDetail extends LpRow {
  joinedAt: Date;
  commitments: LpCommitmentDetail[];
  recentDistributionsKrw: bigint;
  recommendedFund: {
    id: string;
    slug: string;
    name: string;
    domain: string;
    matchScore: number; // 0..100
    matchReasons: string[];
  } | null;
}

export interface LpCommitmentDetail {
  id: string;
  fundName: string;
  fundSlug: string;
  amount: bigint;
  status: CommitmentStatus;
  signedAt: Date | null;
  fundedAt: Date | null;
  createdAt: Date;
  isOurFund: boolean;
}

export interface LpCrmData {
  gp: { id: string; name: string };
  lps: LpRow[];
  filteredLps: LpRow[];
  segmentCounts: Record<LpSegment, number>;
  meta: {
    totalLps: number;
    totalCommittedAum: bigint;
    avgNps: number;
    responseRate: number; // % of LPs with at least one commit
  };
}

function classifySegment(commitCount: number, qualified: boolean): LpSegment {
  if (commitCount >= 2) return 'repeat';
  if (commitCount === 1) return 'new';
  if (qualified) return 'interested';
  return 'dormant';
}

function deterministicNps(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  // 3..5 range, with bias to 4
  return 3 + (Math.abs(hash) % 3);
}

export async function getLpCrmData(filter?: { segment?: LpSegment }): Promise<LpCrmData | null> {
  const gpId = await getCurrentGpId();
  if (!gpId) return null;
  const gp = await prisma.user.findUnique({
    where: { id: gpId },
    select: {
      id: true,
      name: true,
      managedFunds: { select: { id: true } },
    },
  });
  if (!gp) return null;
  const ourFundIds = new Set(gp.managedFunds.map((f) => f.id));

  const lps = await prisma.user.findMany({
    where: { role: UserRole.LP },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      lpKycPassed: true,
      lpQualified: true,
      lpTaxRate: true,
      commitments: {
        select: {
          id: true,
          amount: true,
          status: true,
          signedAt: true,
          fundedAt: true,
          createdAt: true,
          fund: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  const now = Date.now();

  const rows: LpRow[] = lps.map((lp) => {
    const ourCommits = lp.commitments.filter((c) => ourFundIds.has(c.fund.id));
    const totalCommitted = ourCommits.reduce((s, c) => s + c.amount, BigInt(0));
    const segment = classifySegment(ourCommits.length, lp.lpQualified);

    const latest = lp.commitments[0];
    const lastEngagementDays = latest
      ? Math.floor((now - latest.createdAt.getTime()) / 86_400_000)
      : null;

    return {
      id: lp.id,
      name: lp.name,
      initial: getInitial(lp.name),
      email: lp.email,
      segment,
      kycPassed: lp.lpKycPassed,
      qualified: lp.lpQualified,
      taxRate: lp.lpTaxRate,
      commitCount: lp.commitments.length,
      totalCommitted,
      lastEngagementDays,
      npsMock: deterministicNps(lp.id),
      ourFundCount: ourCommits.length,
    };
  });

  const segmentCounts: Record<LpSegment, number> = {
    repeat: 0,
    new: 0,
    interested: 0,
    dormant: 0,
  };
  for (const r of rows) segmentCounts[r.segment] += 1;

  const filteredLps = filter?.segment
    ? rows.filter((r) => r.segment === filter.segment)
    : rows;

  const totalCommittedAum = rows.reduce((s, r) => s + r.totalCommitted, BigInt(0));
  const respondedLps = rows.filter((r) => r.commitCount > 0).length;

  return {
    gp: { id: gp.id, name: gp.name },
    lps: rows,
    filteredLps,
    segmentCounts,
    meta: {
      totalLps: rows.length,
      totalCommittedAum,
      avgNps:
        rows.length === 0 ? 0 : rows.reduce((s, r) => s + r.npsMock, 0) / rows.length,
      responseRate: rows.length === 0 ? 0 : Math.round((respondedLps / rows.length) * 100),
    },
  };
}

export async function getLpDetail(lpId: string): Promise<LpDetail | null> {
  const gpId = await getCurrentGpId();
  if (!gpId) return null;
  const gp = await prisma.user.findUnique({
    where: { id: gpId },
    select: {
      id: true,
      managedFunds: {
        select: {
          id: true,
          slug: true,
          name: true,
          domain: true,
          status: true,
        },
      },
    },
  });
  if (!gp) return null;
  const ourFundIds = new Set(gp.managedFunds.map((f) => f.id));

  const lp = await prisma.user.findUnique({
    where: { id: lpId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      lpKycPassed: true,
      lpQualified: true,
      lpTaxRate: true,
      commitments: {
        select: {
          id: true,
          amount: true,
          status: true,
          signedAt: true,
          fundedAt: true,
          createdAt: true,
          fund: { select: { id: true, name: true, slug: true, domain: true } },
          distributions: { select: { amount: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  if (!lp) return null;

  const ourCommits = lp.commitments.filter((c) => ourFundIds.has(c.fund.id));
  const segment = classifySegment(ourCommits.length, lp.lpQualified);
  const latest = lp.commitments[0];
  const lastEngagementDays = latest
    ? Math.floor((Date.now() - latest.createdAt.getTime()) / 86_400_000)
    : null;

  const commitments: LpCommitmentDetail[] = lp.commitments.map((c) => ({
    id: c.id,
    fundName: c.fund.name,
    fundSlug: c.fund.slug,
    amount: c.amount,
    status: c.status,
    signedAt: c.signedAt,
    fundedAt: c.fundedAt,
    createdAt: c.createdAt,
    isOurFund: ourFundIds.has(c.fund.id),
  }));

  const recentDistributionsKrw = lp.commitments
    .flatMap((c) => c.distributions)
    .reduce((s, d) => s + d.amount, BigInt(0));

  // recommend a fund: pick a RAISING fund the LP doesn't have yet, prefer matching domain
  const lpDomains = new Set(lp.commitments.map((c) => c.fund.domain));
  const candidates = gp.managedFunds.filter(
    (f) => f.status === FundStatus.RAISING && !ourCommits.some((c) => c.fund.id === f.id),
  );
  let recommendedFund: LpDetail['recommendedFund'] = null;
  if (candidates.length > 0) {
    const scored = candidates
      .map((f) => {
        const reasons: string[] = [];
        let score = 50;
        if (lpDomains.has(f.domain)) {
          reasons.push(`기존 약정 도메인 ${f.domain} 일치`);
          score += 30;
        }
        if (segment === 'repeat') {
          reasons.push('반복 LP — 우선 청약권유 대상');
          score += 15;
        } else if (segment === 'new') {
          reasons.push('신규 LP — 1회 추가 약정 가능성 높음');
          score += 10;
        } else if (segment === 'interested') {
          reasons.push('적격 LP, 미약정 — 첫 약정 유도');
          score += 5;
        }
        if ((lp.lpTaxRate ?? 0) >= 38) {
          reasons.push('한계세율 38% 이상 — 환급 매력도 큼');
          score += 5;
        }
        return { fund: f, score: Math.min(99, score), reasons };
      })
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    recommendedFund = {
      id: best.fund.id,
      slug: best.fund.slug,
      name: best.fund.name,
      domain: best.fund.domain,
      matchScore: best.score,
      matchReasons: best.reasons,
    };
  }

  return {
    id: lp.id,
    name: lp.name,
    initial: getInitial(lp.name),
    email: lp.email,
    segment,
    kycPassed: lp.lpKycPassed,
    qualified: lp.lpQualified,
    taxRate: lp.lpTaxRate,
    commitCount: lp.commitments.length,
    totalCommitted: ourCommits.reduce((s, c) => s + c.amount, BigInt(0)),
    lastEngagementDays,
    npsMock: deterministicNps(lp.id),
    ourFundCount: ourCommits.length,
    joinedAt: lp.createdAt,
    commitments,
    recentDistributionsKrw,
    recommendedFund,
  };
}

