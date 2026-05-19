'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export async function rsvpEvent(formData: FormData): Promise<void> {
  const lpId = await getCurrentLpId();
  if (!lpId) return;
  const eventId = String(formData.get('eventId') ?? '');
  if (!eventId) return;

  try {
    await prisma.$transaction(async (tx) => {
      const event = await tx.communityEvent.findUnique({
        where: { id: eventId },
        select: { capacity: true, rsvpCount: true },
      });
      if (!event) throw new Error('NOT_FOUND');
      if (event.rsvpCount >= event.capacity) throw new Error('FULL');
      await tx.eventRsvp.create({ data: { eventId, userId: lpId } });
      await tx.communityEvent.update({
        where: { id: eventId },
        data: { rsvpCount: { increment: 1 } },
      });
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      // 이미 RSVP — 무시
    } else if (err instanceof Error && (err.message === 'FULL' || err.message === 'NOT_FOUND')) {
      // 정원 초과 또는 없음 — 무시 (UI에서 막아야 정상)
    } else {
      throw err;
    }
  }
  revalidatePath('/investor/community');
}

export async function cancelRsvp(formData: FormData): Promise<void> {
  const lpId = await getCurrentLpId();
  if (!lpId) return;
  const eventId = String(formData.get('eventId') ?? '');
  if (!eventId) return;

  const deleted = await prisma.eventRsvp.deleteMany({
    where: { eventId, userId: lpId },
  });
  if (deleted.count > 0) {
    await prisma.communityEvent.update({
      where: { id: eventId },
      data: { rsvpCount: { decrement: 1 } },
    });
  }
  revalidatePath('/investor/community');
}
