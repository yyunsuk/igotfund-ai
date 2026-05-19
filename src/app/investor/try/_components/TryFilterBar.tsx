'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { TryFund } from '../_lib/data';
import { cn } from '@/lib/utils';

export function TryFilterBar({
  funds,
  matchedCount,
  totalCount,
}: {
  funds: TryFund[];
  matchedCount: number;
  totalCount: number;
}) {
  const sp = useSearchParams();
  const pathname = usePathname();
  const currentFund = sp.get('fund');

  function build(next: Record<string, string | null>) {
    const params = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v == null) params.delete(k);
      else params.set(k, v);
    }
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="flex items-center gap-2.5 mb-2.5">
        <span className="t-eyebrow text-[var(--ink-tertiary)]">펀드 필터</span>
        <span className="mono text-[12px] text-[var(--ink-subtle)]">
          {matchedCount}/{totalCount} 매물
        </span>
        <div className="flex-1" />
        {currentFund && (
          <Link
            href={pathname}
            className="text-[12px] text-[var(--ink-subtle)] hover:text-[var(--ink)] underline-offset-2 hover:underline"
          >
            초기화
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={build({ fund: null })} className={chip(!currentFund)}>
          전체
        </Link>
        {funds.map((f) => (
          <Link key={f.slug} href={build({ fund: f.slug })} className={chip(currentFund === f.slug)}>
            {f.name}
            <span className="ml-1.5 mono text-[10px] text-[var(--ink-tertiary)]">{f.dealCount}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function chip(active: boolean) {
  return cn(
    'px-3 py-1.5 text-[12px] rounded-md border transition-colors',
    active
      ? 'bg-[var(--surface-3)] border-[var(--primary)] text-[var(--primary)]'
      : 'bg-[var(--canvas)] border-[var(--hairline)] text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)]',
  );
}
