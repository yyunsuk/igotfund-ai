'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Pill } from '@/components/ui/pill';
import {
  SEGMENT_DESC,
  SEGMENT_LABEL,
  SEGMENT_TONE,
  type LpSegment,
} from '../_lib/data';
import { cn } from '@/lib/utils';

const ORDER: LpSegment[] = ['repeat', 'new', 'interested', 'dormant'];

export function SegmentTabs({
  counts,
  totalCount,
}: {
  counts: Record<LpSegment, number>;
  totalCount: number;
}) {
  const sp = useSearchParams();
  const pathname = usePathname();
  const current = sp.get('seg') as LpSegment | null;

  function build(next: LpSegment | null) {
    const params = new URLSearchParams(sp.toString());
    if (next == null) params.delete('seg');
    else params.set('seg', next);
    params.delete('lp'); // close drawer when switching tabs
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      <Link
        href={build(null)}
        className={cn(
          'rounded-lg border p-3 transition-colors',
          !current
            ? 'border-[var(--gp-trust)] bg-[var(--surface-2)]'
            : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]',
        )}
      >
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">전체</div>
        <div className="flex items-baseline gap-2">
          <span className="mono text-[20px] font-semibold text-[var(--ink)]">{totalCount}</span>
          <span className="t-caption text-[var(--ink-subtle)]">LP</span>
        </div>
      </Link>
      {ORDER.map((seg) => {
        const active = current === seg;
        return (
          <Link
            key={seg}
            href={build(seg)}
            className={cn(
              'rounded-lg border p-3 transition-colors',
              active
                ? 'border-[var(--gp-trust)] bg-[var(--surface-2)]'
                : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]',
            )}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <Pill tone={SEGMENT_TONE[seg]}>{SEGMENT_LABEL[seg]}</Pill>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="mono text-[20px] font-semibold text-[var(--ink)]">{counts[seg]}</span>
              <span className="t-caption text-[var(--ink-subtle)]">명</span>
            </div>
            <div className="t-caption text-[var(--ink-tertiary)] mt-1 truncate">
              {SEGMENT_DESC[seg]}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
