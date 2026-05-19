'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/current-user';

export async function sendDmMessage(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect('/auth/sign-in');
  }
  const senderId = session.user.id;
  const senderRole = session.user.role;
  const channelId = String(formData.get('channelId') ?? '');
  const body = String(formData.get('body') ?? '').trim();
  const returnTo = String(formData.get('returnTo') ?? '/');
  if (!channelId || !body || body.length < 1) {
    redirect(returnTo);
  }

  const channel = await prisma.dmChannel.findUnique({
    where: { id: channelId },
    select: { id: true, founderId: true, gpId: true },
  });
  if (!channel) redirect(returnTo);

  const isParticipant =
    (senderRole === UserRole.FOUNDER && channel.founderId === senderId) ||
    (senderRole === UserRole.GP && channel.gpId === senderId);
  if (!isParticipant) redirect(returnTo);

  const now = new Date();
  await prisma.$transaction([
    prisma.dmMessage.create({
      data: { channelId, senderId, body },
    }),
    prisma.dmChannel.update({
      where: { id: channelId },
      data: { lastMessageAt: now },
    }),
  ]);

  revalidatePath(returnTo);
  redirect(returnTo);
}

export async function markChannelRead(channelId: string, viewerId: string): Promise<void> {
  await prisma.dmMessage.updateMany({
    where: { channelId, senderId: { not: viewerId }, readAt: null },
    data: { readAt: new Date() },
  });
}
