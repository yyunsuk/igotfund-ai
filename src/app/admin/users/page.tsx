// 사용자 일람 + Impersonate. ADMIN 전용.
import { redirect } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { getActualSession, getImpersonationState } from '@/lib/current-user';
import { startImpersonate, stopImpersonate } from './_lib/actions';
import { UserRole } from '@prisma/client';
import { fmtDateKo } from '@/lib/formatters';

export const dynamic = 'force-dynamic';

const ROLE_TONE: Record<UserRole, 'danger' | 'gp' | 'lavender' | 'warn'> = {
  ADMIN: 'danger',
  GP: 'gp',
  LP: 'lavender',
  FOUNDER: 'warn',
};

export default async function UsersAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; role?: UserRole | 'ALL' }>;
}) {
  const actual = await getActualSession();
  if (!actual?.user) redirect('/auth/sign-in?callbackUrl=/admin/users');
  if (actual.user.role !== UserRole.ADMIN) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '사용자']} />
        <div className="flex-1 px-8 py-12 text-center">
          <p className="t-display-md">접근 불가</p>
          <p className="t-subhead mt-3 text-[var(--ink-tertiary)]">
            ADMIN 사용자만 접근할 수 있습니다. 현재: {actual.user.role}
          </p>
        </div>
      </>
    );
  }

  const sp = await searchParams;
  const roleFilter = sp.role && sp.role !== 'ALL' ? (sp.role as UserRole) : null;
  const err = sp.err;
  const impersonate = await getImpersonationState();

  const users = await prisma.user.findMany({
    where: roleFilter ? { role: roleFilter } : {},
    orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      gpKacVerified: true,
      lpQualified: true,
      gpScenario: true,
      founderCase: true,
      _count: {
        select: {
          managedFunds: true,
          commitments: true,
          foundedDeals: true,
        },
      },
    },
  });
  const counts = await prisma.user.groupBy({
    by: ['role'],
    _count: true,
  });
  const countMap = Object.fromEntries(counts.map((c) => [c.role, c._count]));

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '사용자 · Impersonate']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>ADMIN — 사용자 목록 + Impersonate (다른 사용자 시점 체험)</MemoNote>
        <h1 className="t-display-md mt-5">사용자 · Impersonate</h1>
        <p className="t-subhead mt-3 max-w-[760px]">
          ADMIN 권한으로 다른 사용자의 시점에서 화면을 체험할 수 있습니다. 본인 ADMIN 신분은 유지되며,
          상단 배너에서 언제든 원복할 수 있습니다. cookie 기반(4시간 유효).
        </p>

        {/* Impersonate 진행 배너 */}
        {impersonate.isImpersonating && (
          <Card className="mt-5 p-4 border-[var(--gp-trust)] bg-[rgba(94,106,210,0.06)]">
            <div className="flex items-center gap-3 flex-wrap">
              <Pill tone="lavender" dot>
                현재 impersonate 중
              </Pill>
              <span className="text-[13px]">
                <strong>{impersonate.target.name}</strong>
                <span className="t-caption text-[var(--ink-tertiary)] mono ml-2">
                  ({impersonate.target.email} · {impersonate.target.role})
                </span>
              </span>
              <div className="flex-1" />
              <form action={stopImpersonate}>
                <Button type="submit" variant="primary" size="sm">
                  ← 원복 ({impersonate.actual.name})
                </Button>
              </form>
            </div>
          </Card>
        )}

        {err && (
          <Card className="mt-4 p-3 border-[var(--danger)] bg-[rgba(229,72,77,0.08)] text-[13px] text-[var(--danger)]">
            ✕ {err === 'forbidden'
              ? 'ADMIN 권한 필요'
              : err === 'self'
                ? '본인은 impersonate 할 수 없습니다'
                : err === 'notfound'
                  ? '사용자를 찾을 수 없습니다'
                  : '오류'}
          </Card>
        )}

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['ADMIN', 'GP', 'LP', 'FOUNDER'] as UserRole[]).map((r) => (
            <a
              key={r}
              href={`/admin/users?role=${r}`}
              className={`block rounded-lg border p-3 transition-colors ${
                roleFilter === r
                  ? 'border-[var(--gp-trust)] bg-[var(--surface-2)]'
                  : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]'
              }`}
            >
              <div className="t-eyebrow text-[var(--ink-tertiary)]">{r}</div>
              <div className="mono text-[20px] font-semibold mt-1">{countMap[r] ?? 0}</div>
            </a>
          ))}
        </div>
        {roleFilter && (
          <div className="mt-2 t-caption">
            <a href="/admin/users" className="text-[var(--gp-trust)] hover:underline">
              ← 전체 보기
            </a>
          </div>
        )}

        <Card className="mt-6 overflow-hidden">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">사용자</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">role</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">자격</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">활동</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">가입</th>
                <th className="text-right py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isMe = u.id === actual.user.id;
                const isCurrentImp = impersonate.isImpersonating && impersonate.target.id === u.id;
                const activity =
                  u.role === UserRole.GP
                    ? `펀드 ${u._count.managedFunds}`
                    : u.role === UserRole.LP
                      ? `약정 ${u._count.commitments}`
                      : u.role === UserRole.FOUNDER
                        ? `매물 ${u._count.foundedDeals}`
                        : '—';
                return (
                  <tr key={u.id} className="border-t border-[var(--hairline)] align-top">
                    <td className="py-2.5 px-4">
                      <div className="text-[13px] font-medium">
                        {u.name}
                        {isMe && (
                          <Pill tone="gp" className="ml-2">
                            본인
                          </Pill>
                        )}
                        {isCurrentImp && (
                          <Pill tone="lavender" className="ml-2">
                            impersonate 중
                          </Pill>
                        )}
                      </div>
                      <div className="t-caption text-[var(--ink-tertiary)] mono">{u.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <Pill tone={ROLE_TONE[u.role]}>{u.role}</Pill>
                    </td>
                    <td className="py-2.5 px-3 t-caption text-[var(--ink-muted)]">
                      {u.role === UserRole.GP && (
                        <>
                          {u.gpKacVerified && <Pill tone="success">K-AC ✓</Pill>}
                          {u.gpScenario && (
                            <div className="t-caption text-[var(--ink-tertiary)] mt-0.5">
                              {u.gpScenario.replace(/^S\d+_/, '')}
                            </div>
                          )}
                        </>
                      )}
                      {u.role === UserRole.LP && (
                        <>
                          {u.lpQualified ? (
                            <Pill tone="success">적격</Pill>
                          ) : (
                            <Pill tone="neutral">일반</Pill>
                          )}
                        </>
                      )}
                      {u.role === UserRole.FOUNDER && u.founderCase && (
                        <Pill tone="warn">{u.founderCase.replace(/_/g, ' ')}</Pill>
                      )}
                      {u.role === UserRole.ADMIN && (
                        <span className="text-[var(--ink-tertiary)]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 mono text-[var(--ink-muted)]">{activity}</td>
                    <td className="py-2.5 px-3 t-caption text-[var(--ink-tertiary)]">
                      {fmtDateKo(u.createdAt)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {isMe ? (
                        <span className="t-caption text-[var(--ink-tertiary)]">—</span>
                      ) : isCurrentImp ? (
                        <form action={stopImpersonate}>
                          <Button type="submit" variant="ghost" size="sm">
                            원복
                          </Button>
                        </form>
                      ) : (
                        <form action={startImpersonate}>
                          <input type="hidden" name="userId" value={u.id} />
                          <Button type="submit" variant="primary" size="sm">
                            impersonate →
                          </Button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
