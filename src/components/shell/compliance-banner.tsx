import { cn } from '@/lib/utils';

type Tone = 'safe' | 'warn' | 'danger';

const STYLES: Record<Tone, { bg: string; border: string; color: string }> = {
  safe: {
    bg: 'rgba(39, 166, 68, 0.08)',
    border: 'rgba(39, 166, 68, 0.35)',
    color: 'var(--success)',
  },
  warn: {
    bg: 'rgba(245, 166, 35, 0.08)',
    border: 'rgba(245, 166, 35, 0.35)',
    color: 'var(--warning)',
  },
  danger: {
    bg: 'rgba(229, 72, 77, 0.08)',
    border: 'rgba(229, 72, 77, 0.35)',
    color: 'var(--danger)',
  },
};

export function ComplianceBanner({
  tone = 'safe',
  children,
  animated = true,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  animated?: boolean;
  className?: string;
}) {
  const t = STYLES[tone];
  return (
    <div
      className={cn(
        'h-10 shrink-0 flex items-center gap-3 border-b px-6 text-[12px] relative overflow-hidden',
        className,
      )}
      style={{
        background: t.bg,
        borderColor: t.border,
        color: t.color,
      }}
    >
      <span
        className={cn('h-2 w-2 rounded-full', animated && 'animate-pulse-success')}
        style={{ background: t.color }}
      />
      <span className="font-medium">{children}</span>
      <div className="flex-1" />
      <span className="mono text-[11px] text-[var(--ink-subtle)]">
        last check {new Date().toLocaleTimeString('en-US', { hour12: false }).slice(0, 5)} ·
        auto-refresh 60s
      </span>
    </div>
  );
}
