'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getActualSession, IMPERSONATE_COOKIE } from '@/lib/current-user';

export type ImpersonateResult = { ok: true } | { ok: false; error: string };

export async function startImpersonate(formData: FormData): Promise<void> {
  const targetId = String(formData.get('userId') ?? '').trim();
  if (!targetId) redirect('/admin/users?err=missing');

  const actual = await getActualSession();
  if (!actual?.user || actual.user.role !== UserRole.ADMIN) {
    redirect('/admin/users?err=forbidden');
  }
  if (actual.user.id === targetId) {
    redirect('/admin/users?err=self');
  }

  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, role: true },
  });
  if (!target) redirect('/admin/users?err=notfound');

  const cookieStore = await cookies();
  cookieStore.set(IMPERSONATE_COOKIE, target.id, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    // 4시간
    maxAge: 60 * 60 * 4,
  });

  // 역할별 홈으로 리다이렉트
  const home =
    target.role === UserRole.LP
      ? '/investor'
      : target.role === UserRole.GP
        ? '/admin'
        : target.role === UserRole.FOUNDER
          ? '/founder'
          : '/admin';
  redirect(home);
}

export async function stopImpersonate(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(IMPERSONATE_COOKIE);
  revalidatePath('/', 'layout');
  redirect('/admin/users');
}
