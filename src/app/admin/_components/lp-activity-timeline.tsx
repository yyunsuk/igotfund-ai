// lp-activity-timeline.tsx — 좌측 8col 영역의 세 번째 row.
// 최근 LP 활동 (commitment 변경 / 분배 / 신규 약정 검토 등) timeline.

import { fmtShortWon, fmtRelativeKo } from '@/lib/formatters';

type Activity = {
  id: string;
  when: Date;
  lpName: string;
  fundName: string;
  amount: bigint;
  status: string;
};

function activityCopy(status: string): { label: string; tone: string } {
  switch (status) {
    case 'FUNDED':
      return { label: '출자금 입금 완료', tone: 'var(--success)' };
    case 'SIGNED':
      return { label: 'e-서명 완료 — 입금 대기', tone: 'var(--gp-trust)' };
    case 'DRAFT':
      return { label: '약정 검토 중', tone: 'var(--warning)' };
    case 'CANCELLED':
      return { label: '약정 취소', tone: 'var(--ink-subtle)' };
    default:
      return { label: status, tone: 'var(--ink-subtle)' };
  }
}

export function LpActivityTimeline({ activities }: { activities: Activity[] }) {
  const top = activities.slice(0, 6);

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="mb-4 flex items-end gap-3">
        <div>
          <div className="t-eyebrow">◔ 최근 LP 활동</div>
          <div className="t-card-title mt-1 text-[var(--ink)]">최근 {top.length}건</div>
        </div>
        <div className="flex-1" />
        <span className="text-[11px] text-[var(--ink-tertiary)] mono">실시간</span>
      </div>

      {top.length === 0 ? (
        <div className="py-8 text-center text-[12px] text-[var(--ink-tertiary)]">
          최근 LP 활동이 없습니다.
        </div>
      ) : (
        <ol className="relative ml-2 space-y-3.5 border-l border-[var(--hairline)] pl-4">
          {top.map((a) => {
            const meta = activityCopy(a.status);
            return (
              <li key={a.id} className="relative">
                <span
                  className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ring-2 ring-[var(--surface-1)]"
                  style={{ background: meta.tone }}
                />
                <div className="flex items-baseline justify-between gap-3">
                  <div className="text-[12.5px] text-[var(--ink-muted)]">
                    <span className="font-medium text-[var(--ink)]">{a.lpName}</span>
                    <span className="text-[var(--ink-subtle)]"> · </span>
                    <span className="text-[var(--ink-subtle)]">{a.fundName}</span>
                  </div>
                  <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                    {fmtRelativeKo(a.when)}
                  </span>
                </div>
                <div className="mt-0.5 text-[11.5px]" style={{ color: meta.tone }}>
                  {meta.label} · <span className="mono text-[var(--ink-muted)]">{fmtShortWon(a.amount)}</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
