import { prisma } from '@/lib/prisma';
import { DealStage, FundStatus, UserRole } from '@prisma/client';
import { getInitial } from '@/lib/formatters';
import {
  SCENARIO_SHORT,
  SCENARIO_FULL,
  SCENARIO_AVATAR_COLOR as AVATAR_COLOR,
  AVATAR_COLOR_FALLBACK,
} from '@/lib/labels';
import {
  bioFromGp,
  buildRaisingFund,
  checkRange,
} from './helpers';
import { getCurrentLpId } from '@/lib/current-user';
import type {
  GpCardData,
  GpMarketData,
  GpMarketFilters,
  GpOperatingFund,
} from './types';

async function getCurrentLpContext() {
  const currentLpId = await getCurrentLpId();
  const currentLp = currentLpId
    ? await prisma.user.findUnique({
        where: { id: currentLpId },
        select: { id: true, name: true },
      })
    : null;
  const favoriteFundIds = currentLpId
    ? new Set(
        (
          await prisma.fundFavorite.findMany({
            where: { userId: currentLpId },
            select: { fundId: true },
          })
        ).map((f) => f.fundId),
      )
    : new Set<string>();
  return {
    currentLpId,
    currentLpName: currentLp?.name ?? 'LP',
    favoriteFundIds,
  };
}

export async function getGpMarketData(
  filters: GpMarketFilters = {},
): Promise<GpMarketData> {
  const { currentLpId, currentLpName, favoriteFundIds } = await getCurrentLpContext();

  const gps = await prisma.user.findMany({
    where: { role: UserRole.GP },
    orderBy: [{ gpLpNps: 'desc' }, { gpYearsExp: 'desc' }],
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      gpScenario: true,
      gpThesis: true,
      gpKacVerified: true,
      gpKacAt: true,
      gpYearsExp: true,
      gpPriorExits: true,
      gpLpNps: true,
      gpResponseSlaHours: true,
      managedFunds: {
        orderBy: [{ status: 'asc' }, { targetCloseAt: 'asc' }],
        select: {
          id: true,
          slug: true,
          name: true,
          domain: true,
          thesis: true,
          status: true,
          targetSize: true,
          raisedAmount: true,
          minCheck: true,
          maxCheck: true,
          targetCloseAt: true,
          durationMonths: true,
          maxLps: true,
          _count: { select: { commitments: true } },
          deals: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              stage: true,
              deal: {
                select: {
                  id: true,
                  blurb: true,
                  domain: true,
                  caseType: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const now = new Date();

  const gpCards: GpCardData[] = gps.map((g) => {
    const initials = getInitial(g.name);
    const scenario = g.gpScenario;
    const avatarColor = scenario ? AVATAR_COLOR[scenario] : AVATAR_COLOR_FALLBACK;

    const raising = g.managedFunds.find((f) => f.status === FundStatus.RAISING) ?? null;
    const investing = g.managedFunds.filter(
      (f) => f.status === FundStatus.INVESTING || f.status === FundStatus.CLOSED,
    );

    const raisingFund = raising ? buildRaisingFund(raising, now, favoriteFundIds) : null;

    const operatingFunds: GpOperatingFund[] = investing.map((f) => {
      const investedCount = f.deals.filter((d) => d.stage === DealStage.COMMITTED).length;
      return {
        id: f.id,
        slug: f.slug,
        name: f.name,
        status: f.status,
        investedCount,
      };
    });

    const refFund = raising ?? g.managedFunds[0];
    const checkRangeLabel = refFund ? checkRange(refFund.minCheck, refFund.maxCheck) : '—';

    const totalAum = g.managedFunds.reduce(
      (sum, f) => sum + f.raisedAmount,
      BigInt(0),
    );
    const totalLpSeats = g.managedFunds.reduce(
      (sum, f) => sum + f._count.commitments,
      0,
    );

    return {
      id: g.id,
      name: g.name,
      email: g.email,
      initials,
      avatarColor,
      scenario,
      scenarioLabel: scenario ? SCENARIO_SHORT[scenario] : '—',
      scenarioFull: scenario ? SCENARIO_FULL[scenario] : '시나리오 미지정',
      domain: refFund?.domain ?? '도메인 미지정',
      thesis: g.gpThesis ?? '— thesis 미작성 —',
      bio: bioFromGp(g),
      kacVerified: g.gpKacVerified,
      kacAt: g.gpKacAt,
      yearsExp: g.gpYearsExp,
      priorExits: g.gpPriorExits,
      lpNps: g.gpLpNps,
      responseSlaHours: g.gpResponseSlaHours,
      fundCount: g.managedFunds.length,
      raisingFund,
      operatingFunds,
      checkRangeLabel,
      totalAum,
      totalLpSeats,
    };
  });

  const allFunds = gps.flatMap((g) => g.managedFunds);
  const raisingFunds = allFunds.filter((f) => f.status === FundStatus.RAISING).length;
  const investingFunds = allFunds.filter(
    (f) => f.status === FundStatus.INVESTING || f.status === FundStatus.CLOSED,
  ).length;
  const activeLpSeats = allFunds.reduce((sum, f) => sum + f._count.commitments, 0);

  const domainSet = new Set<string>();
  for (const f of allFunds) if (f.domain) domainSet.add(f.domain);
  const allDomains = Array.from(domainSet).sort();

  const filtered = gpCards.filter((c) => {
    if (filters.scenario && c.scenario !== filters.scenario) return false;
    if (filters.domain && c.domain !== filters.domain) return false;
    if (filters.status === 'raising' && !c.raisingFund) return false;
    if (filters.status === 'investing' && c.operatingFunds.length === 0) return false;
    if (filters.fav) {
      const hasFavRaising = c.raisingFund?.isFavorite ?? false;
      if (!hasFavRaising) return false;
    }
    return true;
  });

  return {
    currentLpId,
    currentLpName,
    gpCards: filtered,
    allDomains,
    filters,
    meta: {
      totalGps: gps.length,
      raisingFunds,
      investingFunds,
      activeLpSeats,
      favoritesCount: favoriteFundIds.size,
      matchedGps: filtered.length,
    },
  };
}
