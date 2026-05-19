import { DealStage, FundStatus, GPScenario } from '@prisma/client';
import { SCENARIO_FULL } from '@/lib/labels';
import type { GpActiveFund, GpDealPreview } from './types';

export const PREVIEW_STAGES: DealStage[] = [
  DealStage.SCREENING,
  DealStage.DD,
  DealStage.NEGOTIATING,
];

export function diffDays(from: Date, to: Date): number {
  const ms = to.getTime() - from.getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function checkRange(min: bigint, max: bigint | null): string {
  const eok = (n: bigint) => Number(n) / 100_000_000;
  const minE = eok(min);
  if (max === null) return `₩${formatEok(minE)}억+`;
  return `₩${formatEok(minE)}~${formatEok(eok(max))}억`;
}

function formatEok(n: number): string {
  if (n >= 1) return Number.isInteger(n) ? `${n}` : n.toFixed(1).replace(/\.0$/, '');
  const cm = n * 10;
  return Number.isInteger(cm) ? `${cm * 0.1}` : (cm * 0.1).toFixed(1);
}

export function bioFromGp(g: {
  name: string;
  gpYearsExp: number | null;
  gpPriorExits: number | null;
  gpScenario: GPScenario | null;
  gpThesis: string | null;
}): string {
  const parts: string[] = [];
  if (g.gpYearsExp) parts.push(`경력 ${g.gpYearsExp}년`);
  if (g.gpPriorExits != null) parts.push(`${g.gpPriorExits}회 EXIT`);
  if (g.gpScenario) parts.push(SCENARIO_FULL[g.gpScenario]);
  return parts.join(' · ') || '신규 GP';
}

type RaisingFundQueryShape = {
  id: string;
  slug: string;
  name: string;
  domain: string;
  thesis: string;
  status: FundStatus;
  targetSize: bigint;
  raisedAmount: bigint;
  minCheck: bigint;
  maxCheck: bigint | null;
  targetCloseAt: Date;
  durationMonths: number;
  maxLps: number;
  _count: { commitments: number };
  deals: Array<{
    stage: DealStage;
    deal: {
      id: string;
      blurb: string;
      domain: string;
      caseType: GpDealPreview['caseType'];
    };
  }>;
};

interface BuildRaisingFundOpts {
  /** When true, deals are not stage-filtered — used for GP detail sheet preview. */
  unfilteredDeals?: boolean;
}

export function buildRaisingFund(
  raising: RaisingFundQueryShape,
  now: Date,
  favoriteFundIds: ReadonlySet<string>,
  opts: BuildRaisingFundOpts = {},
): GpActiveFund {
  const committedLps = raising._count.commitments;
  const dDay = Math.max(0, diffDays(now, raising.targetCloseAt));
  const pct =
    raising.targetSize === BigInt(0)
      ? 0
      : Math.round((Number(raising.raisedAmount) / Number(raising.targetSize)) * 100);
  const sourceDeals = opts.unfilteredDeals
    ? raising.deals
    : raising.deals.filter((fd) => PREVIEW_STAGES.includes(fd.stage));
  const previews: GpDealPreview[] = sourceDeals.slice(0, 5).map((fd) => ({
    id: fd.deal.id,
    blurb: fd.deal.blurb,
    domain: fd.deal.domain,
    caseType: fd.deal.caseType,
    stage: fd.stage,
  }));
  return {
    id: raising.id,
    slug: raising.slug,
    name: raising.name,
    domain: raising.domain,
    thesis: raising.thesis,
    status: raising.status,
    targetSize: raising.targetSize,
    raisedAmount: raising.raisedAmount,
    minCheck: raising.minCheck,
    maxCheck: raising.maxCheck,
    targetCloseAt: raising.targetCloseAt,
    durationMonths: raising.durationMonths,
    maxLps: raising.maxLps,
    committedLps,
    dDay,
    pctRaised: Math.min(100, Math.max(0, pct)),
    urgent: dDay > 0 && dDay <= 14,
    isFavorite: favoriteFundIds.has(raising.id),
    deals: previews,
  };
}
