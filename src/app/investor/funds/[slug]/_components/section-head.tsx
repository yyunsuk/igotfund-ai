// section-head.tsx — 섹션 eyebrow + title + sub + 우측 액션
import { ReactNode } from 'react';

export function SectionHead({
  eyebrow,
  title,
  sub,
  right,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end gap-3.5">
      <div className="flex-1 min-w-0">
        {eyebrow && <div className="t-eyebrow mb-1.5">{eyebrow}</div>}
        <h2 className="t-headline text-[var(--ink)]">{title}</h2>
        {sub && <p className="mt-1 text-[13px] text-[var(--ink-subtle)]">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
