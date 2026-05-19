import type { KAcSubmissionRaw } from '../../_lib/actions';

export type SetField = <K extends keyof KAcSubmissionRaw>(
  key: K,
  value: KAcSubmissionRaw[K],
) => void;

export interface StepProps {
  form: KAcSubmissionRaw;
  setField: SetField;
}

export function Stepper({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="t-card-title text-[18px]">{title}</h2>
      {subtitle && <p className="t-caption text-[var(--ink-subtle)] mt-1.5 mb-5">{subtitle}</p>}
      {children}
    </div>
  );
}

export function PresetRow({
  value,
  onChange,
  presets,
}: {
  value: number;
  onChange: (v: number) => void;
  presets: { label: string; value: number }[];
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {presets.map((p) => (
        <button
          key={p.value}
          type="button"
          onClick={() => onChange(p.value)}
          className={`px-3 py-1.5 text-[12px] rounded-md border transition-colors ${
            value === p.value
              ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.12)] text-[var(--primary)]'
              : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-subtle)] hover:text-[var(--ink)]'
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

export function ChoiceChip({
  active,
  onClick,
  children,
  size = 'md',
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md';
}) {
  const padding = size === 'sm' ? 'px-3 py-1.5 text-[12px]' : 'px-4 py-2 text-[13px] mono';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${padding} rounded-md border transition-colors ${
        active
          ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.12)] text-[var(--primary)]'
          : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-subtle)] hover:text-[var(--ink)]'
      }`}
    >
      {children}
    </button>
  );
}
