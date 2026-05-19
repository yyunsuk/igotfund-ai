import * as React from 'react';
import { cn } from '@/lib/utils';

type Variant = 'default' | 'soft' | 'mono';

const BASE =
  'w-full px-3 py-2 text-[14px] border rounded-md text-[var(--ink)] focus:outline-none focus:border-[var(--primary)] disabled:opacity-60 placeholder:text-[var(--ink-tertiary)]';

const VARIANT: Record<Variant, string> = {
  default: 'bg-[var(--canvas)] border-[var(--hairline)]',
  soft: 'bg-[var(--surface-2)] border-[var(--hairline)]',
  mono: 'bg-[var(--canvas)] border-[var(--hairline)] mono',
};

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: Variant;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput({ className, variant = 'default', ...props }, ref) {
    return (
      <input ref={ref} className={cn(BASE, VARIANT[variant], className)} {...props} />
    );
  },
);
