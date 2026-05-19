'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { WORKSPACE_ACCENT_COLOR, type Workspace } from '@/lib/workspace';

export function ErrorShell({
  workspace,
  breadcrumbs,
  error,
  reset,
}: {
  workspace: Workspace;
  breadcrumbs: string[];
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // client component이므로 server-side TopBar/UserMenu를 import할 수 없어 헤더를 inline으로 둠.
  const dotColor = WORKSPACE_ACCENT_COLOR[workspace];

  return (
    <>
      <div className="h-12 shrink-0 flex items-center gap-3.5 border-b border-[var(--hairline)] bg-[var(--canvas)] px-5">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: dotColor }} />
        <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-subtle)]">
          {breadcrumbs.map((b, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-[var(--ink-tertiary)]">/</span>}
              <span
                className={
                  i === breadcrumbs.length - 1
                    ? 'text-[var(--ink)]'
                    : 'text-[var(--ink-subtle)]'
                }
              >
                {b}
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[900px] mx-auto w-full">
        <MemoNote>UNEXPECTED ERROR</MemoNote>
        <h1 className="mt-5 t-display-md">일시적인 오류가 발생했습니다</h1>
        <p className="mt-3 t-subhead">
          페이지를 다시 불러오거나 잠시 후 재시도해 주세요. 문제가 지속되면 시스템 관리자에게 알려 주세요.
        </p>

        <Card className="mt-8 p-6 border-[rgba(231,76,76,0.3)] bg-[rgba(231,76,76,0.04)]">
          <div className="t-eyebrow text-[var(--danger)]">ERROR DETAIL</div>
          <p className="mt-2 text-[13px] text-[var(--ink-muted)] leading-relaxed">
            {error.message || '알 수 없는 오류'}
          </p>
          {error.digest && (
            <p className="mt-3 mono text-[11px] text-[var(--ink-tertiary)]">digest · {error.digest}</p>
          )}
        </Card>

        <div className="mt-6 flex items-center gap-3">
          <Button variant="primary" size="md" onClick={reset}>
            다시 시도
          </Button>
          <a
            href="/"
            className="text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink)] underline-offset-4 hover:underline"
          >
            홈으로 돌아가기
          </a>
        </div>
      </div>
    </>
  );
}
