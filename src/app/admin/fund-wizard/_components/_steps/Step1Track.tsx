'use client';

import { Pill } from '@/components/ui/pill';
import { useFundForm } from '../use-fund-form';
import { TRACKS } from '../wizard-constants';

export function Step1Track() {
  const { state, set } = useFundForm();
  return (
    <div className="grid gap-3">
      {TRACKS.map((t) => (
        <button
          key={t.key}
          onClick={() => set('track', t.key)}
          className={`text-left rounded-lg border p-4 transition-colors ${
            state.track === t.key
              ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.08)]'
              : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]'
          }`}
        >
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="t-card-title text-[14px]">{t.label}</span>
            {t.recommended && <Pill tone="gp">추천</Pill>}
            <span className="t-caption text-[var(--ink-subtle)]">{t.weight}</span>
            <span className="mono text-[12px] text-[var(--ink-tertiary)]">· {t.size}</span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-[var(--ink-muted)] leading-relaxed">{t.desc}</p>
        </button>
      ))}
    </div>
  );
}
