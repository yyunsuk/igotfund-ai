// fund-wizard data loader — 현재 GP 정보 + 활성 펀드 49인 합산 카운터
import { prisma } from '@/lib/prisma';
import { FundStatus, GPScenario, UserRole } from '@prisma/client';

import { getCurrentGpId } from '@/lib/current-user';
import { countUnique6mLps, FORTY_NINE_HARD_LIMIT } from '@/lib/forty-nine/check';

export interface WizardContext {
  gp: {
    id: string;
    name: string;
    email: string;
    scenario: GPScenario | null;
    kacVerified: boolean;
    kacAt: Date | null;
    activeFundCount: number;
    totalCommittedLps: number; // 활성 펀드 LP 합산
  };
  // V3-7: 자본시장법 자동 검증 — GP 6개월 합산 unique LP 수
  sixMonthLpCount: number;
  remainingLpSeats: number; // 49 - sixMonthLpCount (음수면 0)
  // 결성 가능한 LP 풀 추정 (현재 LP 수)
  availableLpPool: number;
  // 도메인 추천
  domainSuggestions: string[];
  pageTotalSteps: number;
}

export async function getWizardContext(): Promise<WizardContext | null> {
  const gpId = await getCurrentGpId();
  if (!gpId) return null;

  // 5개의 독립 쿼리를 병렬화. 활성 펀드는 status 필터를 DB로 내려 종료 펀드 페이로드를 줄임.
  const [gp, activeFunds, distinctDomains, availableLpPool, sixMonthLpCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: gpId },
      select: {
        id: true,
        name: true,
        email: true,
        gpScenario: true,
        gpKacVerified: true,
        gpKacAt: true,
      },
    }),
    prisma.fund.findMany({
      where: { gpId, status: { in: [FundStatus.RAISING, FundStatus.INVESTING] } },
      select: { id: true, _count: { select: { commitments: true } } },
    }),
    prisma.fund.findMany({
      where: { gpId },
      select: { domain: true },
      distinct: ['domain'],
      take: 6,
    }),
    prisma.user.count({ where: { role: UserRole.LP } }),
    countUnique6mLps(gpId),
  ]);
  if (!gp) return null;

  const totalCommittedLps = activeFunds.reduce((s, f) => s + f._count.commitments, 0);

  const domains = distinctDomains.map((f) => f.domain).filter(Boolean);
  const fallbackSuggestions = ['AI Agent', 'B2B SaaS', 'Vertical AI', 'Cross-domain', 'Solo SaaS'];
  const domainSuggestions = Array.from(new Set([...domains, ...fallbackSuggestions])).slice(0, 6);

  const remainingLpSeats = Math.max(0, FORTY_NINE_HARD_LIMIT - sixMonthLpCount);

  return {
    gp: {
      id: gp.id,
      name: gp.name,
      email: gp.email,
      scenario: gp.gpScenario,
      kacVerified: gp.gpKacVerified,
      kacAt: gp.gpKacAt,
      activeFundCount: activeFunds.length,
      totalCommittedLps,
    },
    sixMonthLpCount,
    remainingLpSeats,
    availableLpPool,
    domainSuggestions,
    pageTotalSteps: 9,
  };
}
