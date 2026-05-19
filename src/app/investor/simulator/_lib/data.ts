// Simulator data loader — fetch fund + LP existing commitments for default values
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export async function getRaisingFunds() {
  return prisma.fund.findMany({
    where: { status: 'RAISING' },
    orderBy: { targetCloseAt: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      domain: true,
      thesis: true,
      minCheck: true,
      maxCheck: true,
      targetSize: true,
      durationMonths: true,
      rbiCapMultiple: true,
      gp: { select: { name: true, gpYearsExp: true, gpPriorExits: true, gpLpNps: true } },
      _count: { select: { commitments: true, deals: true } },
    },
  });
}

export type RaisingFund = Awaited<ReturnType<typeof getRaisingFunds>>[number];

export async function getLpExistingDomains() {
  const lpId = await getCurrentLpId();
  if (!lpId) return [];
  const commits = await prisma.commitment.findMany({
    where: { lpId, status: { in: ['SIGNED', 'FUNDED'] } },
    include: { fund: { select: { domain: true } } },
  });
  const map = new Map<string, number>();
  for (const c of commits) {
    map.set(c.fund.domain, (map.get(c.fund.domain) ?? 0) + Number(c.amount));
  }
  return Array.from(map.entries()).map(([domain, amount]) => ({ domain, amount }));
}
