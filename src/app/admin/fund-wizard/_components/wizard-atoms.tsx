'use client';

import * as RadixSlider from '@radix-ui/react-slider';

export function Label({ children }: { children: React.ReactNode }) {
  return <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">{children}</div>;
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <div className="t-caption text-[var(--ink-tertiary)] mt-1">{children}</div>;
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3">
      <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">{label}</div>
      <div className="mono text-[16px] font-semibold">{value}</div>
    </div>
  );
}

export function Calc({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-[var(--hairline)] pb-1.5 last:border-0 last:pb-0">
      <span className="text-[var(--ink-subtle)]">{label}</span>
      <span className="mono font-medium text-[var(--ink)]">{value}</span>
    </div>
  );
}

export function Term({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-2 border-b border-[var(--hairline)] pb-1.5 last:border-0 last:pb-0">
      <dt className="text-[var(--ink-tertiary)] min-w-[90px]">{k}</dt>
      <dd className="font-medium text-[var(--ink)]">{v}</dd>
    </div>
  );
}

export function WizardSlider({
  label,
  value,
  min,
  max,
  step,
  current,
  onChange,
  footer,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  current: number;
  onChange: (v: number) => void;
  footer: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="t-eyebrow text-[var(--ink-subtle)]">{label}</span>
        <span className="mono text-[16px] font-semibold text-[var(--ink)]">{value}</span>
      </div>
      <RadixSlider.Root
        min={min}
        max={max}
        step={step}
        value={[current]}
        onValueChange={(v) => onChange(v[0])}
        className="relative flex items-center select-none touch-none w-full h-5"
      >
        <RadixSlider.Track className="relative h-1.5 grow rounded-full bg-[var(--surface-2)]">
          <RadixSlider.Range
            className="absolute h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, var(--primary), var(--gp-trust))',
            }}
          />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          className="block h-4 w-4 rounded-full bg-white border-2 shadow-md cursor-grab active:cursor-grabbing"
          style={{ borderColor: 'var(--gp-trust)' }}
        />
      </RadixSlider.Root>
      <div className="t-caption text-[var(--ink-tertiary)] mt-1">{footer}</div>
    </div>
  );
}
