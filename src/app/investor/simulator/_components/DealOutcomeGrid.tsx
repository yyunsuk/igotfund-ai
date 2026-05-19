'use client';

import {
  OUTCOME_COLOR,
  OUTCOME_LABEL,
  type DealOutcome,
} from '../_lib/calc';

export function DealOutcomeGrid({
  outcomes,
  commit,
}: {
  outcomes: DealOutcome[];
  commit: number;
}) {
  // counts per outcome
  const counts: Record<DealOutcome['outcome'], number> = {
    failed: 0,
    underwater: 0,
    rbi_only: 0,
    ok: 0,
    good: 0,
    star: 0,
  };
  for (const o of outcomes) counts[o.outcome] += 1;
  const ordered: DealOutcome['outcome'][] = [
    'star',
    'good',
    'ok',
    'rbi_only',
    'underwater',
    'failed',
  ];

  const perDealCheck = commit / Math.max(1, outcomes.length);

  return (
    <div>
      {/* 매물별 grid */}
      <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(46px, 1fr))' }}>
        {outcomes.map((o) => (
          <div
            key={o.idx}
            className="aspect-[4/5] rounded-md flex flex-col items-center justify-center text-center"
            style={{
              background: `linear-gradient(180deg, ${OUTCOME_COLOR[o.outcome]}33 0%, ${OUTCOME_COLOR[o.outcome]}11 100%)`,
              border: `1px solid ${OUTCOME_COLOR[o.outcome]}55`,
            }}
            title={OUTCOME_LABEL[o.outcome]}
          >
            <div
              className="mono text-[11px] font-semibold"
              style={{ color: OUTCOME_COLOR[o.outcome] }}
            >
              {o.multiple === 0 ? '0x' : `${o.multiple}x`}
            </div>
            {o.outcome === 'star' && (
              <div className="text-[9px] text-[var(--try-amber)] mt-0.5">★</div>
            )}
          </div>
        ))}
      </div>

      {/* legend */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {ordered.map((k) =>
          counts[k] > 0 ? (
            <div
              key={k}
              className="flex items-center gap-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1.5 text-[11px]"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: OUTCOME_COLOR[k] }}
              />
              <span className="text-[var(--ink-muted)] flex-1">{OUTCOME_LABEL[k]}</span>
              <span className="mono text-[var(--ink)]">{counts[k]}건</span>
            </div>
          ) : null,
        )}
      </div>

      <div className="mt-3 t-caption text-[var(--ink-tertiary)] leading-relaxed">
        매물 1개당 약 {Math.round(perDealCheck / 1_000_000).toLocaleString('ko-KR')}백만 ·{' '}
        <span className="text-[var(--ink-muted)]">분산 = 손실 평탄화</span>
      </div>
    </div>
  );
}
