// WorkflowStatus — PRD v2 AC-FLOW-1
// 모든 홈 상단에 "현재 워크플로우 단계 + 다음 할 일 1개"를 노출한다.
// next-best-action 패턴: 방치된 작업을 능동적으로 끌어올린다.
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface WorkflowStatusProps {
  /** 워크스페이스 accent (CSS var 문자열) */
  accent: string;
  /** 전체 단계 라벨 — 펀딩 여정 */
  stages: string[];
  /** 현재 단계 인덱스 (0-based) */
  currentIndex: number;
  /** 다음 할 일 제목 */
  title: string;
  /** 보조 설명 */
  detail?: string;
  /** 다음 액션 CTA */
  action?: { label: string; href: string };
}

export function WorkflowStatus({
  accent,
  stages,
  currentIndex,
  title,
  detail,
  action,
}: WorkflowStatusProps) {
  return (
    <div
      className="rounded-xl border bg-[var(--surface-1)] p-5"
      style={{ borderColor: `color-mix(in srgb, ${accent} 38%, var(--hairline))` }}
    >
      {/* 단계 스테퍼 */}
      <div className="flex flex-wrap items-center gap-1.5">
        {stages.map((s, i) => {
          const done = i < currentIndex;
          const current = i === currentIndex;
          return (
            <span
              key={s}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                current
                  ? 'text-[var(--canvas)]'
                  : done
                    ? 'border-[var(--hairline-strong)] text-[var(--ink-muted)]'
                    : 'border-[var(--hairline)] text-[var(--ink-tertiary)]',
              )}
              style={
                current
                  ? { background: accent, borderColor: accent }
                  : undefined
              }
            >
              <span className="mono text-[9px] tabular-nums opacity-80">
                {String(i + 1).padStart(2, '0')}
              </span>
              {s}
              {done && <span aria-hidden>✓</span>}
            </span>
          );
        })}
      </div>

      {/* next-action */}
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="min-w-[240px] flex-1">
          <div className="t-eyebrow" style={{ color: accent }}>
            다음 할 일
          </div>
          <h2 className="t-card-title mt-1.5 text-[var(--ink)]">{title}</h2>
          {detail && (
            <p className="t-caption mt-1.5 text-[var(--ink-subtle)]">{detail}</p>
          )}
        </div>
        {action && (
          <Link
            href={action.href}
            className="inline-flex h-9 items-center rounded-md px-4 text-[13px] font-medium text-[var(--canvas)] transition-opacity hover:opacity-90"
            style={{ background: accent }}
          >
            {action.label} →
          </Link>
        )}
      </div>
    </div>
  );
}
