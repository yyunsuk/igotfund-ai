import { UserRole } from '@prisma/client';
import { signOut } from '@/lib/auth';
import { getSession } from '@/lib/current-user';
import { ROLE_LABEL, ROLE_DOT_BG } from '@/lib/workspace';

async function logoutAction() {
  'use server';
  await signOut({ redirectTo: '/auth/sign-in' });
}

export async function UserMenu() {
  const session = await getSession();
  if (!session?.user) return null;
  const role = session.user.role;

  return (
    <div className="flex items-center gap-2.5">
      <div className="flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${ROLE_DOT_BG[role] ?? 'bg-[var(--ink-muted)]'}`} />
        <span className="text-[12px] text-[var(--ink-muted)] mono">
          {ROLE_LABEL[role] ?? '—'}
        </span>
        <span className="text-[12px] text-[var(--ink-tertiary)]">·</span>
        <span className="text-[12px] text-[var(--ink-muted)]">{session.user.name}</span>
      </div>
      <form action={logoutAction}>
        <button
          type="submit"
          className="text-[11px] text-[var(--ink-tertiary)] hover:text-[var(--ink)] underline-offset-2 hover:underline px-2 py-1"
        >
          로그아웃
        </button>
      </form>
    </div>
  );
}
