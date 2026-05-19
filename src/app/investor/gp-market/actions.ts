'use server';

import { revalidatePath } from 'next/cache';
import { toggleFundFavoriteForCurrentLp } from './_lib/actions';
import type { ToggleFavoriteResult } from './_lib/types';

export async function toggleFavoriteAction(
  fundId: string,
): Promise<ToggleFavoriteResult> {
  const res = await toggleFundFavoriteForCurrentLp(fundId);
  if (res.ok) {
    // refresh the GP market grid + portfolio if rendered
    revalidatePath('/investor/gp-market');
    revalidatePath('/investor');
  }
  return res;
}
