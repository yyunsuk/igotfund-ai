'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/current-user';
import { runAmlAndPersist, runKacAndPersist } from '@/lib/aml';

export async function runAmlOnUser(formData: FormData): Promise<void> {
  const me = await getCurrentUser();
  if (!me || me.role !== 'ADMIN' && me.role !== 'GP') return;
  const userId = String(formData.get('userId') ?? '');
  if (!userId) return;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
  if (!user) return;
  await runAmlAndPersist({
    userId: user.id,
    legalName: user.name,
    email: user.email,
  });
  revalidatePath('/admin/aml');
}

export async function runKacOnUser(formData: FormData): Promise<void> {
  const me = await getCurrentUser();
  if (!me || me.role !== 'ADMIN' && me.role !== 'GP') return;
  const userId = String(formData.get('userId') ?? '');
  const role = (String(formData.get('role') ?? 'LP') === 'GP' ? 'GP' : 'LP') as 'GP' | 'LP';
  const kacNumber = String(formData.get('kacNumber') ?? '').trim();
  if (!userId || !kacNumber) return;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true },
  });
  if (!user) return;
  await runKacAndPersist({ userId: user.id, kacNumber, legalName: user.name }, role);
  revalidatePath('/admin/aml');
}
