import { clsx } from 'clsx';

export type ProgressTone =
  | 'primary'
  | 'primary-hover'
  | 'primary-trust'
  | 'primary-amber'
  | 'amber-primary'
  | 'amber'
  | 'risk';

interface ProgressBarProps {
  value: number;
  size?: 'sm' | 'md';
  tone?: ProgressTone;
  trackTone?: 'soft' | 'softer';
  glow?: boolean;
  transition?: boolean;
  className?: string;
}

function resolveFill(tone: ProgressTone, value: number): string {
  switch (tone) {
    case 'primary':
      return 'var(--primary)';
    case 'primary-hover':
      return 'linear-gradient(90deg, var(--primary) 0%, var(--primary-hover) 100%)';
    case 'primary-trust':
      return 'linear-gradient(90deg, var(--primary), var(--gp-trust))';
    case 'primary-amber':
      return 'linear-gradient(90deg, var(--primary), var(--try-amber))';
    case 'amber-primary':
      return 'linear-gradient(90deg, var(--try-amber), var(--primary))';
    case 'amber':
      return 'var(--try-amber)';
    case 'risk':
      if (value >= 60) return 'var(--danger)';
      if (value >= 30) return 'var(--warning)';
      if (value > 0) return 'var(--primary)';
      return 'var(--success)';
  }
}

export function ProgressBar({
  value,
  size = 'sm',
  tone = 'primary',
  trackTone = 'soft',
  glow = false,
  transition = false,
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill = resolveFill(tone, clamped);
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-full',
        size === 'sm' ? 'h-1.5' : 'h-2',
        trackTone === 'soft' ? 'bg-[var(--surface-2)]' : 'bg-[var(--surface-3)]',
        className,
      )}
    >
      <div
        className={clsx('h-full rounded-full', transition && 'transition-all')}
        style={{
          width: `${clamped}%`,
          background: fill,
          ...(glow ? { boxShadow: '0 0 16px rgba(94,106,210,0.5)' } : null),
        }}
      />
    </div>
  );
}
