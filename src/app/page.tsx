// 루트 — 로그인 사용자는 자기 역할의 워크스페이스로 즉시 redirect.
// 비로그인 사용자는 sign-in 으로.
import { redirect } from 'next/navigation';
import { UserRole } from '@prisma/client';
import { getSession } from '@/lib/current-user';

const HOME_BY_ROLE: Record<UserRole, string> = {
  ADMIN: '/admin/users',
  GP: '/admin',
  LP: '/investor',
  FOUNDER: '/founder',
};

export const dynamic = 'force-dynamic';

export default async function RootRedirect() {
  const session = await getSession();
  if (!session?.user) redirect('/auth/sign-in');
  redirect(HOME_BY_ROLE[session.user.role] ?? '/admin');
}
