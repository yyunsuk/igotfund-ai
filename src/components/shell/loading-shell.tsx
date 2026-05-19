// Loading skeleton for workspace routes.
import { TopBar } from './top-bar';
import { Card } from '@/components/ui/card';

type Workspace = 'lp' | 'gp' | 'founder';

export function LoadingShell({
  workspace,
  breadcrumbs,
}: {
  workspace: Workspace;
  breadcrumbs: string[];
}) {
  return (
    <>
      <TopBar workspace={workspace} breadcrumbs={breadcrumbs} />
      <div
        className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full animate-pulse"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="h-4 w-24 rounded bg-[var(--surface-3)]" />
        <div className="mt-5 h-9 w-72 rounded bg-[var(--surface-3)]" />
        <div className="mt-3 h-3 w-96 rounded bg-[var(--surface-3)]" />

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-5">
              <div className="h-3 w-16 rounded bg-[var(--surface-3)]" />
              <div className="mt-3 h-7 w-24 rounded bg-[var(--surface-3)]" />
              <div className="mt-2 h-3 w-20 rounded bg-[var(--surface-3)]" />
            </Card>
          ))}
        </div>

        <div className="mt-10 space-y-3">
          <div className="h-4 w-40 rounded bg-[var(--surface-3)]" />
          <Card className="p-4 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-[var(--surface-3)]" />
                <div className="h-3 flex-1 rounded bg-[var(--surface-3)]" />
                <div className="h-3 w-20 rounded bg-[var(--surface-3)]" />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
