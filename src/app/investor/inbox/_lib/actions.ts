'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export async function markRead(formData: FormData): Promise<void> {
  const lpId = await getCurrentLpId();
  if (!lpId) return;
  const id = String(formData.get('id') ?? '');
  if (!id) return;
  await prisma.inboxMessage.updateMany({
    where: { id, recipientId: lpId, unread: true },
    data: { unread: false },
  });
  revalidatePath('/investor/inbox');
}

export async function markAllRead(): Promise<void> {
  const lpId = await getCurrentLpId();
  if (!lpId) return;
  await prisma.inboxMessage.updateMany({
    where: { recipientId: lpId, unread: true },
    data: { unread: false },
  });
  revalidatePath('/investor/inbox');
}
