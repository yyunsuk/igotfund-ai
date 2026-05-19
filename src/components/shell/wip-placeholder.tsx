import { TopBar } from './top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';

export interface WipPlaceholderProps {
  workspace: 'lp' | 'gp' | 'founder';
  breadcrumbs: string[];
  title: string;
  description: string;
  prdRef?: string;
  features?: string[];
}

export function WipPlaceholder({
  workspace,
  breadcrumbs,
  title,
  description,
  prdRef,
  features = [],
}: WipPlaceholderProps) {
  return (
    <>
      <TopBar workspace={workspace} breadcrumbs={breadcrumbs} />
      <div className="flex-1 px-8 py-12 max-w-[1100px] mx-auto w-full">
        <MemoNote>{breadcrumbs.join(' / ')}</MemoNote>
        <h1 className="t-display-md mt-5">{title}</h1>
        <p className="t-subhead mt-4 max-w-[700px]">{description}</p>

        <div className="mt-8 flex items-center gap-2">
          <Pill tone="warn" dot>
            아직 구현 전 (v0.2 wireframe 단계)
          </Pill>
          {prdRef && (
            <span className="t-caption mono text-[var(--ink-tertiary)]">{prdRef}</span>
          )}
        </div>

        {features.length > 0 && (
          <Card className="mt-8 p-6">
            <div className="t-eyebrow text-[var(--ink-subtle)] mb-3">예정 기능</div>
            <ul className="space-y-2">
              {features.map((f, i) => (
                <li key={i} className="t-body text-[var(--ink-muted)] flex gap-3">
                  <span className="text-[var(--primary)] mono">{String(i + 1).padStart(2, '0')}</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
