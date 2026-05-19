// Founder ↔ GP 매칭 알고리즘
// 도메인 + 체크사이즈 + 시나리오 + NPS + K-AC 종합 score.

import { prisma } from '@/lib/prisma';
import { DealCase, FundStatus, GPScenario, UserRole } from '@prisma/client';
import { getInitial } from '@/lib/formatters';
import { SCENARIO_SHORT, parseDealCase } from '@/lib/labels';
import { getCurrentFounderId } from '@/lib/current-user';

export interface MatchInput {
  case: DealCase | null;
  domain: string | null;
  neededFundingKrw: number | null;
}

export interface ScoredGp {
  id: string;
  name: string;
  initial: string;
  email: string;
  scenario: GPScenario | null;
  scenarioLabel: string;
  thesis: string;
  yearsExp: number | null;
  priorExits: number | null;
  lpNps: number | null;
  responseSla: number | null;
  kacVerified: boolean;
  totalAum: bigint;
  totalLpSeats: number;
  fundCount: number;
  raisingFund: {
    id: string;
    slug: string;
    name: string;
    domain: string;
    minCheck: bigint;
    maxCheck: bigint | null;
  } | null;
  matchScore: number; // 0..100
  matchReasons: { kind: 'plus' | 'minus'; text: string; weight: number }[];
  isAlreadyEngaged: boolean;
}

const SCENARIO_FOR_CASE: Record<DealCase, GPScenario[]> = {
  A_REVENUE_NO_CORP: ['S2_THEME_FUND', 'S3_SOLO_CAPITALIST', 'S6_FOUNDER_GP'],
  B_IDEA_TRACK: ['S1_ETF_MANAGER', 'S6_FOUNDER_GP', 'S5_ANCHOR_LP'],
  C_MVP_CORP: ['S1_ETF_MANAGER', 'S2_THEME_FUND', 'S3_SOLO_CAPITALIST'],
  MATURE: ['S1_ETF_MANAGER', 'S5_ANCHOR_LP', 'S4_CO_GP'],
};

export async function getGpMatches(input: MatchInput): Promise<{
  founder: { id: string; name: string; email: string; case: DealCase | null } | null;
  matchedGps: ScoredGp[];
  recommendedGps: ScoredGp[];
  totalGps: number;
}> {
  const founderId = await getCurrentFounderId();
  const founder = founderId
    ? await prisma.user.findUnique({
    where: { id: founderId },
    select: {
      id: true,
      name: true,
      email: true,
      founderCase: true,
      foundedDeals: {
        select: {
          id: true,
          domain: true,
          fundDeals: {
            select: {
              stage: true,
              fund: { select: { gpId: true, id: true, slug: true, name: true, domain: true } },
            },
          },
        },
      },
    },
  })
    : null;

  // resolve case from URL or founder.founderCase
  const resolvedCase: DealCase | null =
    input.case ?? parseDealCase(founder?.founderCase);
  const resolvedDomain = input.domain ?? founder?.foundedDeals[0]?.domain ?? null;

  // Engaged GPs (자기 deal에 fund 매칭된 GP)
  const engagedFundDeals =
    founder?.foundedDeals.flatMap((d) =>
      d.fundDeals.map((fd) => ({ gpId: fd.fund.gpId, fund: fd.fund, stage: fd.stage })),
    ) ?? [];
  const engagedMap = new Map<string, { fund: { id: string; slug: string; name: string; domain: string }; stage: string }>();
  for (const e of engagedFundDeals) engagedMap.set(e.gpId, { fund: e.fund, stage: e.stage });

  const gps = await prisma.user.findMany({
    where: { role: UserRole.GP },
    select: {
      id: true,
      name: true,
      email: true,
      gpScenario: true,
      gpThesis: true,
      gpKacVerified: true,
      gpYearsExp: true,
      gpPriorExits: true,
      gpLpNps: true,
      gpResponseSlaHours: true,
      managedFunds: {
        select: {
          id: true,
          slug: true,
          name: true,
          domain: true,
          status: true,
          minCheck: true,
          maxCheck: true,
          targetSize: true,
          raisedAmount: true,
          _count: { select: { commitments: true } },
        },
      },
    },
  });

  const scored: ScoredGp[] = gps.map((g) => {
    const initial = getInitial(g.name);
    const raising = g.managedFunds.find((f) => f.status === FundStatus.RAISING) ?? null;
    const fundCount = g.managedFunds.length;
    const totalAum = g.managedFunds.reduce((s, f) => s + f.raisedAmount, BigInt(0));
    const totalLpSeats = g.managedFunds.reduce((s, f) => s + f._count.commitments, 0);

    const reasons: { kind: 'plus' | 'minus'; text: string; weight: number }[] = [];
    let score = 35; // base

    // domain match
    if (resolvedDomain) {
      const exactDomain = g.managedFunds.some((f) => f.domain === resolvedDomain);
      if (exactDomain) {
        reasons.push({ kind: 'plus', text: `${resolvedDomain} 도메인 펀드 운용 중`, weight: 25 });
        score += 25;
      } else {
        reasons.push({ kind: 'minus', text: `${resolvedDomain} 도메인 펀드 없음`, weight: -5 });
        score -= 5;
      }
    }

    // thesis text overlap — GP thesis에 도메인 키워드가 포함되면 가점 (PRD v3 V3-4)
    if (resolvedDomain && g.gpThesis) {
      const t = g.gpThesis.toLowerCase();
      const d = resolvedDomain.toLowerCase();
      // 전체 일치 또는 첫 단어 일치 가점 (예: "AI Agent" → "AI Agent SaaS thesis…")
      const head = d.split(/\s+/)[0];
      if (t.includes(d)) {
        reasons.push({
          kind: 'plus',
          text: `thesis 텍스트에 "${resolvedDomain}" 키워드 포함`,
          weight: 8,
        });
        score += 8;
      } else if (head.length >= 3 && t.includes(head)) {
        reasons.push({
          kind: 'plus',
          text: `thesis 텍스트에 "${head}" 키워드 포함`,
          weight: 4,
        });
        score += 4;
      }
    }

    // scenario match for case
    if (resolvedCase && g.gpScenario) {
      const isFitScenario = SCENARIO_FOR_CASE[resolvedCase].includes(g.gpScenario);
      if (isFitScenario) {
        reasons.push({
          kind: 'plus',
          text: `${SCENARIO_SHORT[g.gpScenario]} — ${resolvedCase} 단계에 적합`,
          weight: 18,
        });
        score += 18;
      }
    }

    // check size — fund minCheck within 0.3x ~ 3x of needed
    if (input.neededFundingKrw && raising) {
      const needed = input.neededFundingKrw;
      const min = Number(raising.minCheck);
      const max = Number(raising.maxCheck ?? raising.targetSize);
      // Founder's needed funding should fit in the per-deal deployment band
      // We treat fund's avg-deployment as targetSize/8 (assuming 8개 분산)
      const avgDeploy = Number(raising.targetSize) / 8;
      const ratio = needed / avgDeploy;
      if (ratio >= 0.5 && ratio <= 2.0) {
        reasons.push({
          kind: 'plus',
          text: `펀드 단위 deploy ≈ ${Math.round(avgDeploy / 100_000_000 * 10) / 10}억 — 필요 자금에 부합`,
          weight: 12,
        });
        score += 12;
      } else if (ratio < 0.5) {
        reasons.push({ kind: 'minus', text: '필요 자금이 펀드 deploy보다 작음', weight: -3 });
        score -= 3;
      } else {
        reasons.push({ kind: 'minus', text: '필요 자금이 펀드 deploy 단위보다 큼', weight: -3 });
        score -= 3;
      }
    }

    // NPS
    if (g.gpLpNps != null) {
      const npsBoost = Math.max(0, Math.min(15, Math.round(g.gpLpNps - 60) / 2));
      if (npsBoost > 0) {
        reasons.push({ kind: 'plus', text: `LP NPS ${Math.round(g.gpLpNps)} (+${npsBoost})`, weight: npsBoost });
        score += npsBoost;
      }
    }

    // K-AC
    if (g.gpKacVerified) {
      reasons.push({ kind: 'plus', text: 'K-AC 인증 GP', weight: 5 });
      score += 5;
    } else {
      reasons.push({ kind: 'minus', text: 'K-AC 미인증', weight: -2 });
      score -= 2;
    }

    // Founder-friendly (S6) bonus for early-stage
    if (
      (resolvedCase === 'A_REVENUE_NO_CORP' || resolvedCase === 'B_IDEA_TRACK') &&
      g.gpScenario === 'S6_FOUNDER_GP'
    ) {
      reasons.push({ kind: 'plus', text: 'Founder-GP — 창업가 페인 직접 이해', weight: 5 });
      score += 5;
    }

    score = Math.max(0, Math.min(99, score));

    return {
      id: g.id,
      name: g.name,
      initial,
      email: g.email,
      scenario: g.gpScenario,
      scenarioLabel: g.gpScenario ? SCENARIO_SHORT[g.gpScenario] : '—',
      thesis: g.gpThesis ?? '',
      yearsExp: g.gpYearsExp,
      priorExits: g.gpPriorExits,
      lpNps: g.gpLpNps,
      responseSla: g.gpResponseSlaHours,
      kacVerified: g.gpKacVerified,
      totalAum,
      totalLpSeats,
      fundCount,
      raisingFund: raising
        ? {
            id: raising.id,
            slug: raising.slug,
            name: raising.name,
            domain: raising.domain,
            minCheck: raising.minCheck,
            maxCheck: raising.maxCheck,
          }
        : null,
      matchScore: score,
      matchReasons: reasons.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
      isAlreadyEngaged: engagedMap.has(g.id),
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);

  const matchedGps = scored.filter((s) => s.isAlreadyEngaged);
  const recommendedGps = scored.filter((s) => !s.isAlreadyEngaged).slice(0, 5);

  return {
    founder: founder
      ? {
          id: founder.id,
          name: founder.name,
          email: founder.email,
          case: resolvedCase,
        }
      : null,
    matchedGps,
    recommendedGps,
    totalGps: gps.length,
  };
}
