'use client';

// 카드 wrapper — 클릭하면 GP detail sheet 토글 (URL ?gp=... 갱신).
// <Link> 로 감싸지 않는 이유: 카드 안쪽에 펀드 상세/시뮬레이터 등 다른 anchor 가 있어서
// nested <a> hydration 오류가 발생. 대신 router.push + role="button" 패턴 사용.

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, textarea, select, label, summary';

export function GpCardLink({
  gpId,
  className,
  children,
}: {
  gpId: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const active = sp.get('gp') === gpId;

  function buildHref() {
    const next = new URLSearchParams(sp.toString());
    if (active) next.delete('gp');
    else next.set('gp', gpId);
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  function isInteractiveTarget(target: EventTarget | null) {
    return target instanceof HTMLElement && !!target.closest(INTERACTIVE_SELECTOR);
  }

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (isInteractiveTarget(e.target)) return;
    router.push(buildHref(), { scroll: false });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (isInteractiveTarget(e.target)) return;
    e.preventDefault();
    router.push(buildHref(), { scroll: false });
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'block rounded-xl cursor-pointer transition-shadow outline-none',
        'focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)]',
        active && 'ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--canvas)]',
        className,
      )}
    >
      {children}
    </div>
  );
}
