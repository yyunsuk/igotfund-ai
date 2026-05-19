'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { GPScenario } from '@prisma/client';
import { cn } from '@/lib/utils';

const SCENARIOS: { key: GPScenario; short: string }[] = [
  { key: 'S1_ETF_MANAGER', short: 'S1 ETF' },
  { key: 'S2_THEME_FUND', short: 'S2 도메인' },
  { key: 'S3_SOLO_CAPITALIST', short: 'S3 Solo' },
  { key: 'S4_CO_GP', short: 'S4 Co-GP' },
  { key: 'S5_ANCHOR_LP', short: 'S5 Anchor' },
  { key: 'S6_FOUNDER_GP', short: 'S6 Founder' },
  { key: 'S7_DOMAIN_EXPERT', short: 'S7 Expert' },
];

const STATUS_OPTIONS = [
  { key: 'all' as const, label: '전체' },
  { key: 'raising' as const, label: '결성 중' },
  { key: 'investing' as const, label: '운용 중' },
];

export function GpFilterBar({
  domains,
  matchedCount,
  totalCount,
}: {
  domains: string[];
  matchedCount: number;
  totalCount: number;
}) {
  const sp = useSearchParams();
  const pathname = usePathname();

  const currentScenario = sp.get('scenario');
  const currentDomain = sp.get('domain');
  const currentStatus = (sp.get('status') as 'all' | 'raising' | 'investing') ?? 'all';
  const currentFav = sp.get('fav') === '1';

  function build(next: Record<string, string | null>) {
    const params = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v == null || v === '') params.delete(k);
      else params.set(k, v);
    }
    // strip selected gp when filters change to avoid stale sheet
    if ('scenario' in next || 'domain' in next || 'status' in next || 'fav' in next) {
      params.delete('gp');
    }
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  const anyActive =
    !!currentScenario || !!currentDomain || currentStatus !== 'all' || currentFav;

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="flex items-center gap-2.5 mb-3">
        <span className="t-eyebrow text-[var(--ink-tertiary)]">필터</span>
        <span className="mono text-[12px] text-[var(--ink-subtle)]">
          {matchedCount}/{totalCount} GP
        </span>
        <div className="flex-1" />
        {anyActive && (
          <Link
            href={pathname}
            className="text-[12px] text-[var(--ink-subtle)] hover:text-[var(--ink)] underline-offset-2 hover:underline"
          >
            초기화
          </Link>
        )}
      </div>

      {/* Status row */}
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <span className="t-eyebrow text-[10px] text-[var(--ink-tertiary)] mr-1 w-12">상태</span>
        {STATUS_OPTIONS.map((s) => {
          const active = currentStatus === s.key;
          return (
            <Link
              key={s.key}
              href={build({ status: s.key === 'all' ? null : s.key })}
              className={chip(active)}
            >
              {s.label}
            </Link>
          );
        })}
        <span className="mx-1 h-4 w-px bg-[var(--hairline)]" />
        <Link
          href={build({ fav: currentFav ? null : '1' })}
          className={chip(currentFav, 'amber')}
        >
          ★ 즐겨찾기만
        </Link>
      </div>

      {/* Scenario row */}
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <span className="t-eyebrow text-[10px] text-[var(--ink-tertiary)] mr-1 w-12">시나리오</span>
        <Link href={build({ scenario: null })} className={chip(!currentScenario)}>
          전체
        </Link>
        {SCENARIOS.map((s) => {
          const active = currentScenario === s.key;
          return (
            <Link
              key={s.key}
              href={build({ scenario: s.key })}
              className={chip(active, 'gp')}
            >
              {s.short}
            </Link>
          );
        })}
      </div>

      {/* Domain row */}
      {domains.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="t-eyebrow text-[10px] text-[var(--ink-tertiary)] mr-1 w-12">도메인</span>
          <Link href={build({ domain: null })} className={chip(!currentDomain)}>
            전체
          </Link>
          {domains.map((d) => {
            const active = currentDomain === d;
            return (
              <Link
                key={d}
                href={build({ domain: d })}
                className={chip(active, 'lavender')}
              >
                {d}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function chip(active: boolean, accent: 'lavender' | 'gp' | 'amber' | 'neutral' = 'neutral') {
  const accentMap = {
    lavender: 'border-[var(--primary)] text-[var(--primary)]',
    gp: 'border-[var(--gp-trust)] text-[var(--gp-trust)]',
    amber: 'border-[var(--try-amber)] text-[var(--try-amber)]',
    neutral: 'border-[var(--ink-muted)] text-[var(--ink)]',
  };
  return cn(
    'px-2.5 py-1 text-[12px] rounded-md border transition-colors',
    active
      ? `bg-[var(--surface-3)] ${accentMap[accent]}`
      : 'bg-[var(--canvas)] border-[var(--hairline)] text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)]',
  );
}
