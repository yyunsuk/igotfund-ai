// Deal inbox loader for current GP
import { prisma } from '@/lib/prisma';
import { DealStage } from '@prisma/client';

import { getCurrentGpId } from '@/lib/current-user';

export async function getInboxData(stageFilter?: DealStage | 'ALL') {
  const gpId = await getCurrentGpId();
  if (!gpId) return null;
  const gp = await prisma.user.findUnique({
    where: { id: gpId },
  });
  if (!gp) return null;

  const statuses = await prisma.dealGpStatus.findMany({
    where: {
      gpId: gp.id,
      ...(stageFilter && stageFilter !== 'ALL' ? { stage: stageFilter } : {}),
    },
    include: {
      deal: {
        include: {
          founder: { select: { name: true, founderCase: true } },
        },
      },
    },
    orderBy: [{ starred: 'desc' }, { updatedAt: 'desc' }],
  });

  // counts by stage
  const allStatuses = await prisma.dealGpStatus.findMany({
    where: { gpId: gp.id },
    select: { stage: true },
  });
  const counts: Record<DealStage | 'ALL', number> = {
    ALL: allStatuses.length,
    SCREENING: 0,
    DD: 0,
    NEGOTIATING: 0,
    COMMITTED: 0,
    PASSED: 0,
  };
  for (const s of allStatuses) counts[s.stage]++;

  return { gp, statuses, counts };
}

export async function getDdNote(dealId: string, gpId: string) {
  return prisma.ddNote.findFirst({
    where: { dealId, gpId },
    orderBy: { generatedAt: 'desc' },
  });
}
