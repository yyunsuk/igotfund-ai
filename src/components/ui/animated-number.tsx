'use client';

import { useEffect, useRef, useState } from 'react';
import { fmtWon, fmtShortWon, fmtPct, fmtPctSimple } from '@/lib/formatters';

export type AnimatedNumberFormat = 'won' | 'shortWon' | 'int' | 'pct' | 'pctSimple';

const FORMATTERS: Record<AnimatedNumberFormat, (n: number) => string> = {
  won: fmtWon,
  shortWon: fmtShortWon,
  int: (n) => String(Math.round(n)),
  pct: (n) => fmtPct(n),
  pctSimple: (n) => fmtPctSimple(n),
};

export interface AnimatedNumberProps {
  value: number;
  duration?: number;
  /** Format preset (defaults to 'won'). Custom formatter functions are not supported across the server→client boundary. */
  format?: AnimatedNumberFormat | ((n: number) => string);
  className?: string;
}

export function AnimatedNumber({
  value,
  duration = 1200,
  format = 'won',
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const start = performance.now();
    const from = prevRef.current;
    const to = value;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const v = from + (to - from) * ease(t);
      setDisplay(v);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  const fn = typeof format === 'function' ? format : FORMATTERS[format];
  return <span className={className}>{fn(display)}</span>;
}
