// PRD v3 V3-13 — AML / K-AC 어댑터 상태 + 검증 결과 audit.
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { amlAdapter, kacAdapter } from '@/lib/aml';
import { fmtDateKo } from '@/lib/formatters';
import { AmlResult } from '@prisma/client';
import { runAmlOnUser, runKacOnUser } from './_lib/actions';

export const dynamic = 'force-dynamic';

const RESULT_TONE: Record<AmlResult, 'success' | 'warn' | 'danger' | 'neutral'> = {
  PASS: 'success',
  WARN: 'warn',
  FAIL: 'danger',
  PENDING: 'neutral',
};

export default async function AmlAdminPage() {
  const verifications = await prisma.amlVerification.findMany({
    orderBy: { checkedAt: 'desc' },
    take: 60,
  });
  const subjectIds = Array.from(new Set(verifications.map((v) => v.subjectId)));
  const users = subjectIds.length
    ? await prisma.user.findMany({
        where: { id: { in: subjectIds } },
        select: { id: true, name: true, email: true, role: true },
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  // 검증 가능 후보 — 모든 사용자.
  const allUsers = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 30,
    select: { id: true, name: true, email: true, role: true, gpKacVerified: true, lpQualified: true },
  });

  const counts = verifications.reduce(
    (acc, v) => {
      acc[v.result] = (acc[v.result] ?? 0) + 1;
      return acc;
    },
    {} as Record<AmlResult, number>,
  );

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'AML · K-AC']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>V3-13 — AML(NICE/KCB) · K-AC 협회 어댑터 + 검증 audit</MemoNote>
        <h1 className="t-display-md mt-5">AML · K-AC 어댑터</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          AML(NICE/KCB) · K-AC 협회 자격 검증을 어댑터 인터페이스로 추상화했습니다.
          기본은 mock 드라이버이며 자격증명을 env 에 추가하면 실 드라이버로 자동 전환됩니다.
          모든 호출은 <code>AmlVerification</code>에 기록됩니다.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Card className="p-4">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">AML 드라이버</div>
            <div className="flex items-center gap-2">
              <Pill tone={amlAdapter.isConfigured && amlAdapter.name !== 'mock' ? 'success' : 'warn'}>
                {amlAdapter.name}
              </Pill>
              <span className="t-caption text-[var(--ink-tertiary)]">
                {amlAdapter.isConfigured && amlAdapter.name !== 'mock'
                  ? '실 드라이버 활성'
                  : 'mock fallback'}
              </span>
            </div>
            <div className="mono text-[11px] text-[var(--ink-tertiary)] mt-2">
              env: AML_PROVIDER · NICE_AML_API_BASE · NICE_AML_API_KEY · NICE_AML_CLIENT_ID
            </div>
          </Card>
          <Card className="p-4">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">K-AC 드라이버</div>
            <div className="flex items-center gap-2">
              <Pill tone={kacAdapter.isConfigured && kacAdapter.name !== 'mock' ? 'success' : 'warn'}>
                {kacAdapter.name}
              </Pill>
              <span className="t-caption text-[var(--ink-tertiary)]">
                {kacAdapter.isConfigured && kacAdapter.name !== 'mock'
                  ? '실 드라이버 활성'
                  : 'mock fallback'}
              </span>
            </div>
            <div className="mono text-[11px] text-[var(--ink-tertiary)] mt-2">
              env: KAC_PROVIDER · KAC_API_BASE · KAC_API_KEY
            </div>
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-3">
          {(['PASS', 'WARN', 'FAIL', 'PENDING'] as AmlResult[]).map((r) => (
            <Card key={r} className="p-3">
              <div className="t-eyebrow text-[var(--ink-tertiary)]">{r}</div>
              <div className="mono text-[22px] font-semibold mt-1">{counts[r] ?? 0}</div>
            </Card>
          ))}
        </div>

        <h2 className="t-card-title mt-10 mb-3">사용자 검증 실행</h2>
        <Card className="overflow-hidden">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">사용자</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">role</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">자격</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">AML 실행</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">K-AC 실행</th>
              </tr>
            </thead>
            <tbody>
              {allUsers.map((u) => (
                <tr key={u.id} className="border-t border-[var(--hairline)]">
                  <td className="py-2.5 px-4">
                    <div className="text-[13px] font-medium">{u.name}</div>
                    <div className="t-caption text-[var(--ink-tertiary)] mono">{u.email}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <Pill tone="neutral">{u.role}</Pill>
                  </td>
                  <td className="py-2.5 px-3 t-caption text-[var(--ink-muted)]">
                    {u.gpKacVerified && <Pill tone="success">GP K-AC</Pill>}
                    {u.lpQualified && <Pill tone="success">LP 적격</Pill>}
                    {!u.gpKacVerified && !u.lpQualified && (
                      <span className="text-[var(--ink-tertiary)]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <form action={runAmlOnUser}>
                      <input type="hidden" name="userId" value={u.id} />
                      <Button type="submit" size="sm" variant="ghost">
                        AML 검증 실행
                      </Button>
                    </form>
                  </td>
                  <td className="py-2.5 px-3">
                    <form action={runKacOnUser} className="flex items-center gap-1">
                      <input type="hidden" name="userId" value={u.id} />
                      <input
                        name="kacNumber"
                        placeholder="K-AC 번호"
                        className="mono w-[110px] rounded border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 text-[11.5px]"
                      />
                      <select
                        name="role"
                        defaultValue={u.role === 'GP' ? 'GP' : 'LP'}
                        className="rounded border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 text-[11.5px]"
                      >
                        <option>GP</option>
                        <option>LP</option>
                      </select>
                      <Button type="submit" size="sm" variant="ghost">
                        K-AC
                      </Button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <h2 className="t-card-title mt-10 mb-3">최근 AML 검증 결과 (60건)</h2>
        <Card className="overflow-hidden">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">대상</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">driver</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">결과</th>
                <th className="text-right py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">score</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">사유</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">시각</th>
              </tr>
            </thead>
            <tbody>
              {verifications.map((v) => {
                const u = userMap.get(v.subjectId);
                return (
                  <tr key={v.id} className="border-t border-[var(--hairline)]">
                    <td className="py-2.5 px-4">
                      {u?.name ?? v.subjectId.slice(-8)}
                      <div className="t-caption text-[var(--ink-tertiary)] mono">{u?.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <Pill tone="neutral">{v.driver}</Pill>
                    </td>
                    <td className="py-2.5 px-3">
                      <Pill tone={RESULT_TONE[v.result]} dot>
                        {v.result}
                      </Pill>
                    </td>
                    <td className="py-2.5 px-3 mono text-right">{v.score ?? '—'}</td>
                    <td className="py-2.5 px-3 t-caption text-[var(--ink-muted)] max-w-[280px]">
                      {v.errorText ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 t-caption text-[var(--ink-tertiary)]">
                      {fmtDateKo(v.checkedAt)}
                    </td>
                  </tr>
                );
              })}
              {verifications.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--ink-subtle)]">
                    아직 AML 검증 이력이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
