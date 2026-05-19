import { cn } from '@/lib/utils';
import { UserMenu } from './user-menu';

export interface TopBarProps {
  breadcrumbs?: string[];
  right?: React.ReactNode;
  /** Workspace context — TopBar 자체에선 시각적 차이 없음. Page 라우팅용 hint로만 유지(미사용 prop 제거 회피). */
  workspace?: 'lp' | 'gp' | 'founder';
  className?: string;
}

export function TopBar({ breadcrumbs = [], right, className }: TopBarProps) {
  return (
    <div
      className={cn(
        'h-12 shrink-0 flex items-center gap-2 sm:gap-3.5 border-b border-[var(--hairline)] bg-[var(--canvas)] px-3 sm:px-5 overflow-x-auto',
        className,
      )}
    >
      <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-subtle)]">
        {breadcrumbs.map((b, i) => (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-[var(--ink-tertiary)]">/</span>}
            <span
              className={
                i === breadcrumbs.length - 1 ? 'text-[var(--ink)]' : 'text-[var(--ink-subtle)]'
              }
            >
              {b}
            </span>
          </span>
        ))}
      </div>
      <div className="flex-1" />
      {right}
      <UserMenu />
    </div>
  );
}
