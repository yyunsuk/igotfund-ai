'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export function CloseParamButton({
  paramKey,
  label = '✕',
}: {
  paramKey: string;
  label?: string;
}) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const params = new URLSearchParams(sp.toString());
  params.delete(paramKey);
  const qs = params.toString();
  return (
    <Link
      href={qs ? `${pathname}?${qs}` : pathname}
      scroll={false}
      className="text-[12px] text-[var(--ink-subtle)] hover:text-[var(--ink)] px-2 py-0.5 rounded border border-[var(--hairline)] hover:border-[var(--hairline-strong)] transition-colors"
      aria-label="닫기"
    >
      {label}
    </Link>
  );
}
