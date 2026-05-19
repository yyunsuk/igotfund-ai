import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { getCurrentLpId } from '@/lib/current-user';
import type { ToggleFavoriteResult } from './types';

export async function toggleFundFavoriteForCurrentLp(
  fundId: string,
): Promise<ToggleFavoriteResult> {
  const lpId = await getCurrentLpId();
  if (!lpId) return { ok: false, favored: false, error: 'LP not found' };

  try {
    await prisma.fundFavorite.create({ data: { userId: lpId, fundId } });
    return { ok: true, favored: true };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      await prisma.fundFavorite.delete({
        where: { userId_fundId: { userId: lpId, fundId } },
      });
      return { ok: true, favored: false };
    }
    const msg = err instanceof Error ? err.message : 'unknown';
    return { ok: false, favored: false, error: msg };
  }
}
