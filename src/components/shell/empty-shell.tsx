// 페이지 진입 직후 current user를 찾지 못한 경우의 공용 빈 상태.
import { TopBar } from './top-bar';
import { Card } from '@/components/ui/card';

type Workspace = 'lp' | 'gp' | 'founder';

export function EmptyShell({
  workspace,
  breadcrumbs,
  message,
}: {
  workspace: Workspace;
  breadcrumbs: string[];
  message: string;
}) {
  return (
    <>
      <TopBar workspace={workspace} breadcrumbs={breadcrumbs} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1100px] mx-auto w-full">
        <Card className="p-10 text-center text-[13px] text-[var(--ink-subtle)]">
          {message}
        </Card>
      </div>
    </>
  );
}
