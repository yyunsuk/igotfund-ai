import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const pillVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium border tracking-[0.2px]',
  {
    variants: {
      tone: {
        neutral:
          'bg-[var(--surface-2)] text-[var(--ink-muted)] border-[var(--hairline)]',
        success:
          'bg-[var(--success-soft)] text-[var(--success)] border-[rgba(39,166,68,0.35)]',
        warn:
          'bg-[var(--warning-soft)] text-[var(--warning)] border-[rgba(245,166,35,0.35)]',
        danger:
          'bg-[var(--danger-soft)] text-[var(--danger)] border-[rgba(229,72,77,0.35)]',
        lavender:
          'bg-[rgba(94,106,210,0.12)] text-[var(--primary)] border-[rgba(94,106,210,0.35)]',
        gp:
          'bg-[rgba(139,92,246,0.12)] text-[var(--gp-trust)] border-[rgba(139,92,246,0.35)]',
        amber:
          'bg-[rgba(251,191,36,0.12)] text-[var(--try-amber)] border-[rgba(251,191,36,0.35)]',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export interface PillProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof pillVariants> {
  dot?: boolean;
}

export function Pill({ className, tone, dot = false, children, ...props }: PillProps) {
  return (
    <span className={cn(pillVariants({ tone }), className)} {...props}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
