// OnboardingChecklist — PRD v2 AC-FLOW-2
// 리텐션 직결 4단계만 담는다 ("둘러보기" 류 배제).
// 전 항목 완료 시 컴포넌트 전체가 사라져 실데이터 위젯에 자리를 내준다.
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface ChecklistStep {
  label: string;
  done: boolean;
  /** 미완료 시 이동할 라우트 */
  href: string;
}

export function OnboardingChecklist({
  accent,
  steps,
}: {
  accent: string;
  steps: ChecklistStep[];
}) {
  const doneCount = steps.filter((s) => s.done).length;
  // 완주 시 렌더하지 않는다.
  if (doneCount === steps.length) return null;

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="flex items-center gap-2">
        <span className="t-eyebrow text-[var(--ink-tertiary)]">시작하기</span>
        <span className="mono text-[11px] text-[var(--ink-subtle)]">
          {doneCount}/{steps.length}
        </span>
        <div className="ml-2 h-1 flex-1 overflow-hidden rounded-full bg-[var(--surface-3)]">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${(doneCount / steps.length) * 100}%`, background: accent }}
          />
        </div>
      </div>
      <ul className="mt-3 space-y-1">
        {steps.map((step) => {
          const body = (
            <>
              <span
                className={cn(
                  'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px]',
                  step.done
                    ? 'text-[var(--canvas)]'
                    : 'border-[var(--hairline-strong)] text-transparent',
                )}
                style={step.done ? { background: accent, borderColor: accent } : undefined}
              >
                ✓
              </span>
              <span
                className={cn(
                  'text-[13px]',
                  step.done
                    ? 'text-[var(--ink-tertiary)] line-through'
                    : 'text-[var(--ink)] font-medium',
                )}
              >
                {step.label}
              </span>
            </>
          );
          return (
            <li key={step.label}>
              {step.done ? (
                <div className="flex items-center gap-2.5 px-1 py-1.5">{body}</div>
              ) : (
                <Link
                  href={step.href}
                  className="flex items-center gap-2.5 rounded-md px-1 py-1.5 transition-colors hover:bg-[var(--surface-2)]"
                >
                  {body}
                  <span className="flex-1" />
                  <span className="text-[11px] font-medium" style={{ color: accent }}>
                    진행 →
                  </span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
