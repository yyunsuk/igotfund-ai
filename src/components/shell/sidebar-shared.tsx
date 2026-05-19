'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export interface NavItemSpec {
  id: string;
  glyph: string;
  label: string;
  href: string;
  badge?: number;
  danger?: boolean;
  muted?: boolean;
}

export function NavGroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="hidden lg:block px-3 pt-3.5 pb-1 text-[10px] font-medium uppercase tracking-[0.8px] text-[var(--ink-tertiary)]">
      {children}
    </div>
  );
}

/**
 * 워크플로우 단계 그룹 라벨 (PRD v2 — NavStageGroup).
 * 사이드바를 펀딩 여정 단계로 묶어 "지금 어느 단계인지" 읽히게 한다.
 * step: 단계 번호 (01, 02 …). 거버넌스 등 상시 그룹은 step 생략.
 */
export function NavStageGroup({
  step,
  children,
}: {
  step?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="hidden lg:flex items-center gap-1.5 px-3 pt-4 pb-1">
      {step != null && (
        <span className="mono text-[9px] leading-none text-[var(--ink-tertiary)] tabular-nums">
          {String(step).padStart(2, '0')}
        </span>
      )}
      <span className="text-[10px] font-medium uppercase tracking-[0.8px] text-[var(--ink-tertiary)] whitespace-nowrap">
        {children}
      </span>
      <span className="flex-1 h-px bg-[var(--hairline)]" />
    </div>
  );
}

export function NavItem({
  item,
  accentColor,
}: {
  item: NavItemSpec;
  accentColor: string;
}) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname?.startsWith(item.href + '/');
  return (
    <Link
      href={item.href}
      className={cn(
        'relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-md transition-colors',
        'text-[13px]',
        active
          ? 'bg-[var(--surface-2)] text-[var(--ink)] font-medium'
          : item.muted
            ? 'text-[var(--ink-tertiary)] hover:bg-[var(--surface-1)]'
            : 'text-[var(--ink-subtle)] hover:bg-[var(--surface-1)] hover:text-[var(--ink)]',
      )}
    >
      <span
        className="inline-flex w-4 justify-center text-[13px] shrink-0"
        style={{ color: active ? accentColor : 'inherit' }}
        aria-label={item.label}
        title={item.label}
      >
        {item.glyph}
      </span>
      <span className="hidden lg:block flex-1 truncate">{item.label}</span>
      {item.badge != null && (
        <span
          className={cn(
            'hidden lg:inline min-w-4 rounded-full px-1.5 text-[11px] leading-4 text-center font-medium',
            item.danger
              ? 'bg-[rgba(229,72,77,0.15)] text-[var(--danger)] border border-[rgba(229,72,77,0.3)]'
              : 'bg-[var(--surface-3)] text-[var(--ink-muted)]',
          )}
        >
          {item.badge}
        </span>
      )}
      {item.badge != null && (
        <span
          className={cn(
            'lg:hidden absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full',
            item.danger ? 'bg-[var(--danger)]' : 'bg-[var(--primary)]',
          )}
        />
      )}
    </Link>
  );
}

export function SidebarBrand({
  variant,
  label,
}: {
  variant: 'lp' | 'gp' | 'founder';
  label: string;
}) {
  const gradient =
    variant === 'lp'
      ? 'linear-gradient(135deg, var(--primary) 0%, var(--gp-trust) 100%)'
      : variant === 'gp'
        ? 'linear-gradient(135deg, var(--gp-trust) 0%, var(--primary) 100%)'
        : 'linear-gradient(135deg, var(--try-amber) 0%, var(--primary) 100%)';
  const pillTone =
    variant === 'lp'
      ? 'bg-[rgba(94,106,210,0.12)] text-[var(--primary)] border-[rgba(94,106,210,0.35)]'
      : variant === 'gp'
        ? 'bg-[rgba(139,92,246,0.12)] text-[var(--gp-trust)] border-[rgba(139,92,246,0.35)]'
        : 'bg-[rgba(251,191,36,0.12)] text-[var(--try-amber)] border-[rgba(251,191,36,0.35)]';
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 px-2 py-1 pb-3.5 hover:opacity-90 transition-opacity"
    >
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-md font-bold text-[13px] text-white"
        style={{
          background: gradient,
          letterSpacing: '-0.04em',
          boxShadow: '0 0 0 1px rgba(255,255,255,0.06) inset',
        }}
      >
        i
      </span>
      <span className="hidden lg:inline text-[14px] font-semibold tracking-[-0.2px]">igotfund</span>
      <span
        className={cn(
          'hidden lg:inline ml-auto rounded-full px-2 py-0.5 text-[10px] font-medium tracking-[0.3px] border',
          pillTone,
        )}
      >
        {label}
      </span>
    </Link>
  );
}

export function SidebarUserCard({
  name,
  subtitle,
  initial,
  variant,
}: {
  name: string;
  subtitle: string;
  initial: string;
  variant: 'lp' | 'gp' | 'founder';
}) {
  const gradient =
    variant === 'lp'
      ? 'var(--surface-3)'
      : variant === 'gp'
        ? 'linear-gradient(135deg, var(--gp-trust) 0%, var(--primary) 100%)'
        : 'linear-gradient(135deg, var(--try-amber) 0%, var(--primary) 100%)';
  return (
    <div className="mt-2 flex items-center gap-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] px-1.5 lg:px-2.5 py-2">
      <span
        className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full text-[11px] font-semibold shrink-0"
        style={{
          background: gradient,
          color: variant === 'lp' ? 'var(--ink-muted)' : '#fff',
        }}
      >
        {initial}
      </span>
      <div className="hidden lg:block min-w-0 flex-1">
        <div className="text-[12px] font-medium text-[var(--ink)] truncate">{name}</div>
        <div className="text-[10px] text-[var(--ink-tertiary)] truncate">{subtitle}</div>
      </div>
    </div>
  );
}

export function WorkspaceSwitcher({ current }: { current: 'lp' | 'gp' | 'founder' }) {
  const routes = [
    { id: 'lp' as const, label: 'LP', href: '/investor/gp-market' },
    { id: 'gp' as const, label: 'GP', href: '/admin' },
    { id: 'founder' as const, label: '창업가', href: '/founder' },
  ];
  return (
    <div className="inline-flex rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] p-0.5">
      {routes.map((r) => (
        <Link
          key={r.id}
          href={r.href}
          className={cn(
            'px-2.5 py-1 text-[11px] font-medium rounded-[5px] transition-colors',
            current === r.id
              ? 'bg-[var(--surface-3)] text-[var(--ink)]'
              : 'text-[var(--ink-subtle)] hover:text-[var(--ink)]',
          )}
        >
          {r.label}
        </Link>
      ))}
    </div>
  );
}
