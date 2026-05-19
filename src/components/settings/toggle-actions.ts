'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import {
  getCurrentFounderId,
  getCurrentGpId,
  getCurrentLpId,
} from '@/lib/current-user';
import type { Toggles } from '@/lib/preferences';

type Workspace = 'gp' | 'lp' | 'founder';

const GET_ID: Record<Workspace, () => Promise<string | null>> = {
  gp: getCurrentGpId,
  lp: getCurrentLpId,
  founder: getCurrentFounderId,
};

const PATH_BY_WORKSPACE: Record<Workspace, string> = {
  gp: '/admin/settings',
  lp: '/investor/settings',
  founder: '/founder/settings',
};

function isWorkspace(v: unknown): v is Workspace {
  return v === 'gp' || v === 'lp' || v === 'founder';
}

export async function setToggle(formData: FormData): Promise<void> {
  const ws = formData.get('workspace');
  const key = formData.get('key');
  const current = formData.get('current');
  if (!isWorkspace(ws)) return;
  if (typeof key !== 'string' || !key) return;
  // current는 boolean 직렬화: 'true' | 'false'
  if (current !== 'true' && current !== 'false') return;

  const userId = await GET_ID[ws]();
  if (!userId) return;

  const existing = await prisma.userPreference.findUnique({ where: { userId } });
  const stored = ((existing?.toggles ?? {}) as Toggles) || {};
  const merged: Toggles = { ...stored, [key]: current === 'false' };

  await prisma.userPreference.upsert({
    where: { userId },
    create: { userId, toggles: merged },
    update: { toggles: merged },
  });
  revalidatePath(PATH_BY_WORKSPACE[ws]);
}
