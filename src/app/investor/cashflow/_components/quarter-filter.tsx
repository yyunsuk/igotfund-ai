'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export function QuarterFilter({ quarters }: { quarters: string[] }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const active = sp.get('quarter') ?? 'ALL';

  function buildHref(q: string) {
    const next = new URLSearchParams(sp);
    if (q === 'ALL') next.delete('quarter');
    else next.set('quarter', q);
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  const all = ['ALL', ...quarters];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {all.map((q) => {
        const isActive = active === q;
        return (
          <Link
            key={q}
            href={buildHref(q)}
            scroll={false}
            className={`rounded-full px-3 py-1 text-[11px] mono border transition-colors ${
              isActive
                ? 'border-[var(--gp-trust)] bg-[var(--gp-trust)] text-white'
                : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:border-[var(--hairline-strong)]'
            }`}
          >
            {q === 'ALL' ? '전체' : q}
          </Link>
        );
      })}
    </div>
  );
}
