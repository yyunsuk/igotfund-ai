import * as React from 'react';
import { cn } from '@/lib/utils';

export const FormLabel = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  function FormLabel({ className, children, ...props }, ref) {
    return (
      <label
        ref={ref}
        className={cn('t-eyebrow text-[var(--ink-tertiary)] block mb-1.5', className)}
        {...props}
      >
        {children}
      </label>
    );
  },
);
