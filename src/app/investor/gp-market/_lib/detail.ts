import { prisma } from '@/lib/prisma';
import { DealStage, FundStatus } from '@prisma/client';
import { getInitial } from '@/lib/formatters';
import {
  SCENARIO_SHORT,
  SCENARIO_FULL,
  SCENARIO_AVATAR_COLOR as AVATAR_COLOR,
  AVATAR_COLOR_FALLBACK,
} from '@/lib/labels';
import { bioFromGp, buildRaisingFund } from './helpers';
import { getCurrentLpId } from '@/lib/current-user';
import { expandThesisMock, generateMockReviews } from './mocks';
import type { GpDetail, GpFundHistory } from './types';

export async function getGpDetailById(id: string): Promise<GpDetail | null> {
  const currentLpId = await getCurrentLpId();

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

  const g = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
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
          createdAt: true,
          _count: { select: { commitments: true } },
          deals: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              stage: true,
              deal: {
                select: { id: true, blurb: true, domain: true, caseType: true },
              },
            },
          },
        },
      },
    },
  });
  if (!g || g.gpScenario == null) return null;

  const now = new Date();
  const initials = getInitial(g.name);
  const scenario = g.gpScenario;
  const avatarColor = scenario ? AVATAR_COLOR[scenario] : AVATAR_COLOR_FALLBACK;

  const raising = g.managedFunds.find((f) => f.status === FundStatus.RAISING) ?? null;
  const raisingFund = raising
    ? buildRaisingFund(raising, now, favoriteFundIds, { unfilteredDeals: true })
    : null;

  const fundHistory: GpFundHistory[] = g.managedFunds.map((f) => {
    const investedCount = f.deals.filter((d) => d.stage === DealStage.COMMITTED).length;
    const exitsMock = Math.max(0, Math.floor(investedCount * 0.18));
    const seed = parseInt(f.id.slice(-4), 16) || 1;
    const multipleX =
      f.status === FundStatus.RAISING ? 1.0 : 0.8 + ((seed % 30) / 10);
    return {
      id: f.id,
      slug: f.slug,
      name: f.name,
      status: f.status,
      vintage: f.createdAt.getFullYear(),
      raisedAmount: f.raisedAmount,
      domain: f.domain,
      invested: investedCount,
      exits: exitsMock,
      multipleX: Math.round(multipleX * 10) / 10,
    };
  });

  const reviews = generateMockReviews(g.id, g.gpLpNps ?? 60, fundHistory);

  const totalAum = g.managedFunds.reduce((sum, f) => sum + f.raisedAmount, BigInt(0));
  const totalLpSeats = g.managedFunds.reduce(
    (sum, f) => sum + f._count.commitments,
    0,
  );

  const thesisLong = expandThesisMock(g.gpThesis ?? '', scenario);

  return {
    id: g.id,
    name: g.name,
    email: g.email,
    initials,
    avatarColor,
    scenario,
    scenarioLabel: scenario ? SCENARIO_SHORT[scenario] : '—',
    scenarioFull: scenario ? SCENARIO_FULL[scenario] : '시나리오 미지정',
    thesis: g.gpThesis ?? '',
    thesisLong,
    bio: bioFromGp(g),
    kacVerified: g.gpKacVerified,
    kacAt: g.gpKacAt,
    yearsExp: g.gpYearsExp,
    priorExits: g.gpPriorExits,
    lpNps: g.gpLpNps,
    responseSlaHours: g.gpResponseSlaHours,
    totalAum,
    totalLpSeats,
    fundCount: g.managedFunds.length,
    raisingFund,
    fundHistory,
    reviews,
  };
}
