// Try Before Invest — server data loader
// LP가 약정한 펀드(또는 즐겨찾기 펀드)의 검토중 deal 모음.
// 각 deal에는 시연 가능한 데모(있으면 실제 URL, 없으면 mock 카드)와 NPS 별점이 붙는다.

import { prisma } from '@/lib/prisma';
import { DealStage, type DealCase } from '@prisma/client';
import { CASE_LABEL, SCENARIO_SHORT, STAGE_LABEL } from '@/lib/labels';
import { getCurrentLpId } from '@/lib/current-user';

export interface TryDeal {
  id: string;
  slug: string;
  companyName: string;
  oneLiner: string;
  blurb: string;
  domain: string;
  caseType: DealCase;
  caseLabel: string;
  mrrKrw: bigint | null;
  mrrGrowth: number | null;
  paidUsers: number | null;
  demoUrl: string | null;
  videoUrl: string | null;
  /** UI에서 보여줄 데모 종류 */
  demoKind: 'iframe' | 'video' | 'mock';
  fundName: string;
  fundSlug: string;
  gpName: string;
  gpScenarioLabel: string | null;
  stage: DealStage;
  stageLabel: string;
  /** 데모 페이지 URL — mock이면 internal /try-demo/[slug] */
  demoEmbedSrc: string;
  /** 16-byte deterministic accent color for cards */
  accent: string;
}

export interface TryFund {
  id: string;
  slug: string;
  name: string;
  gpName: string;
  domain: string;
  dealCount: number;
}

export interface TryData {
  currentLpName: string;
  funds: TryFund[];
  deals: TryDeal[];
  meta: {
    totalDeals: number;
    matchedDeals: number;
    averageNps: number;
    activatedDemos: number; // deals with real demoUrl
  };
}

const ACCENT_PALETTE = [
  '#5e6ad2', // primary
  '#8b5cf6', // gp-trust
  '#fbbf24', // amber
  '#10b981', // success-ish
  '#a78bfa',
  '#f472b6',
  '#60a5fa',
  '#fb923c',
];

function pickAccent(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return ACCENT_PALETTE[Math.abs(hash) % ACCENT_PALETTE.length];
}

export async function getTryData(filters?: {
  fundSlug?: string;
  domain?: string;
  caseType?: DealCase;
}): Promise<TryData> {
  const lpId = await getCurrentLpId();
  const lp = lpId ? await prisma.user.findUnique({
    where: { id: lpId },
    select: {
      id: true,
      name: true,
      commitments: { select: { fundId: true } },
      fundFavorites: { select: { fundId: true } },
    },
  }) : null;

  const accessibleFundIds = new Set<string>();
  for (const c of lp?.commitments ?? []) accessibleFundIds.add(c.fundId);
  for (const f of lp?.fundFavorites ?? []) accessibleFundIds.add(f.fundId);

  // Fallback: if LP has no commits/favs, show all RAISING / INVESTING fund deals
  // so the page is never empty in dev.
  let fundFilter: { id: { in: string[] } } | undefined = undefined;
  if (accessibleFundIds.size > 0) {
    fundFilter = { id: { in: Array.from(accessibleFundIds) } };
  }

  // Fetch FundDeals where stage ∈ {DD, NEGOTIATING, COMMITTED}
  // (SCREENING은 너무 이르고 PASSED는 거절)
  const fundDeals = await prisma.fundDeal.findMany({
    where: {
      stage: { in: [DealStage.DD, DealStage.NEGOTIATING, DealStage.COMMITTED] },
      fund: fundFilter,
    },
    select: {
      id: true,
      stage: true,
      fund: {
        select: {
          id: true,
          slug: true,
          name: true,
          domain: true,
          gp: { select: { name: true, gpScenario: true } },
        },
      },
      deal: {
        select: {
          id: true,
          slug: true,
          companyName: true,
          oneLiner: true,
          blurb: true,
          domain: true,
          caseType: true,
          mrrKrw: true,
          mrrGrowth30d: true,
          paidUsers: true,
          demoUrl: true,
          videoUrl: true,
        },
      },
    },
    orderBy: [{ stage: 'asc' }, { createdAt: 'desc' }],
  });

  let deals: TryDeal[] = fundDeals.map((fd) => {
    const demoKind: TryDeal['demoKind'] = fd.deal.demoUrl
      ? 'iframe'
      : fd.deal.videoUrl
        ? 'video'
        : 'mock';
    const demoEmbedSrc =
      demoKind === 'iframe'
        ? fd.deal.demoUrl!
        : demoKind === 'video'
          ? fd.deal.videoUrl!
          : `/api/demo-mock?slug=${fd.deal.slug}`; // 실제 파일은 없음 — mock 컴포넌트가 alt 처리
    return {
      id: fd.deal.id,
      slug: fd.deal.slug,
      companyName: fd.deal.companyName,
      oneLiner: fd.deal.oneLiner,
      blurb: fd.deal.blurb,
      domain: fd.deal.domain,
      caseType: fd.deal.caseType,
      caseLabel: CASE_LABEL[fd.deal.caseType],
      mrrKrw: fd.deal.mrrKrw,
      mrrGrowth: fd.deal.mrrGrowth30d,
      paidUsers: fd.deal.paidUsers,
      demoUrl: fd.deal.demoUrl,
      videoUrl: fd.deal.videoUrl,
      demoKind,
      fundName: fd.fund.name,
      fundSlug: fd.fund.slug,
      gpName: fd.fund.gp.name,
      gpScenarioLabel: fd.fund.gp.gpScenario ? SCENARIO_SHORT[fd.fund.gp.gpScenario] : null,
      stage: fd.stage,
      stageLabel: STAGE_LABEL[fd.stage],
      demoEmbedSrc,
      accent: pickAccent(fd.deal.slug),
    };
  });

  // Build fund tabs from the fetched deals
  const fundMap = new Map<string, TryFund>();
  for (const d of deals) {
    if (!fundMap.has(d.fundSlug)) {
      fundMap.set(d.fundSlug, {
        id: d.fundSlug,
        slug: d.fundSlug,
        name: d.fundName,
        gpName: d.gpName,
        domain: d.domain,
        dealCount: 1,
      });
    } else {
      fundMap.get(d.fundSlug)!.dealCount += 1;
    }
  }

  const totalDeals = deals.length;

  if (filters?.fundSlug) {
    deals = deals.filter((d) => d.fundSlug === filters.fundSlug);
  }
  if (filters?.domain) {
    deals = deals.filter((d) => d.domain === filters.domain);
  }
  if (filters?.caseType) {
    deals = deals.filter((d) => d.caseType === filters.caseType);
  }

  const activatedDemos = deals.filter((d) => d.demoKind !== 'mock').length;

  return {
    currentLpName: lp?.name ?? 'LP',
    funds: Array.from(fundMap.values()).sort((a, b) => b.dealCount - a.dealCount),
    deals,
    meta: {
      totalDeals,
      matchedDeals: deals.length,
      averageNps: 4.2, // mock — 실제 NPS 모델 없음
      activatedDemos,
    },
  };
}
