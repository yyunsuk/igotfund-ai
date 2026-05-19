'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';

export async function requestAccountantConsult(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;
  const founder = await prisma.user.findUnique({
    where: { id: founderId },
    select: { name: true, email: true },
  });
  if (!founder) return;
  const accountantId = String(formData.get('accountantId') ?? '');
  if (!accountantId) return;

  const accountant = await prisma.accountant.findUnique({
    where: { id: accountantId },
    select: { name: true, firmName: true, contactEmail: true },
  });
  if (!accountant) return;

  // 이력 시스템 이벤트로 기록 (실제 외부 메일 발송 대신)
  await prisma.systemEvent.create({
    data: {
      level: 'INFO',
      source: 'ACCOUNTANT_MATCH',
      message: `${founder.name} → ${accountant.firmName} ${accountant.name} 상담 요청`,
      metadata: {
        founderId,
        founderEmail: founder.email,
        accountantId,
        accountantEmail: accountant.contactEmail,
      },
    },
  });
  revalidatePath('/founder/tax');
}
