// 상단 고정 배너 — ADMIN이 다른 user 신분으로 보고 있을 때만 표시.
import { getImpersonationState } from '@/lib/current-user';
import { stopImpersonate } from '@/app/admin/users/_lib/actions';

export async function ImpersonateBanner() {
  const state = await getImpersonationState();
  if (!state.isImpersonating) return null;

  return (
    <div
      className="sticky top-0 z-50 w-full px-4 py-2 flex items-center gap-3 justify-center text-[12.5px] border-b"
      style={{
        background: 'rgba(94,106,210,0.16)',
        borderColor: 'var(--gp-trust)',
        color: 'var(--ink)',
      }}
    >
      <span className="mono text-[11px] uppercase tracking-wider opacity-75">
        Impersonating
      </span>
      <span>
        <strong>{state.target.name}</strong>{' '}
        <span className="mono text-[11px] opacity-70">
          ({state.target.role} · {state.target.email})
        </span>
      </span>
      <span className="opacity-60">| 본인 ADMIN: {state.actual.name}</span>
      <form action={stopImpersonate}>
        <button
          type="submit"
          className="rounded-md border border-[var(--gp-trust)] bg-[var(--canvas)] px-2.5 py-1 text-[12px] text-[var(--gp-trust)] hover:bg-[var(--surface-1)]"
        >
          ← 원복
        </button>
      </form>
    </div>
  );
}
