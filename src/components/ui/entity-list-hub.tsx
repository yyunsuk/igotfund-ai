// EntityListHub — PRD v2 AC-MULTI-2
// 멀티아이템 L2 패턴: "내 펀드 / 내 매물" 처럼 핵심 엔티티의
// List-Detail 허브. 항목 카드 그리드 + [+ 추가] 카드 + 진행 카운터.
import * as React from 'react';
import Link from 'next/link';

export interface EntityListHubProps {
  eyebrow?: string;
  title: string;
  /** 현재 추가된 항목 수 */
  count: number;
  /** 항목 단위 (예: "매물", "펀드") */
  unit: string;
  /** accent CSS var */
  accent: string;
  add: { href: string; label: string; description?: string };
  /** 항목 카드들 */
  children?: React.ReactNode;
  /** 비었을 때 안내 문구 */
  emptyHint?: string;
}

export function EntityListHub({
  eyebrow,
  title,
  count,
  unit,
  accent,
  add,
  children,
  emptyHint,
}: EntityListHubProps) {
  const empty = count === 0;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        {eyebrow && <div className="t-eyebrow text-[var(--ink-tertiary)]">{eyebrow}</div>}
        <h2 className="t-headline text-[var(--ink)]">{title}</h2>
        <span
          className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
          style={{
            color: accent,
            borderColor: `color-mix(in srgb, ${accent} 35%, transparent)`,
            background: `color-mix(in srgb, ${accent} 10%, transparent)`,
          }}
        >
          {count}개 {unit} 추가됨
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {children}

        {/* + 추가 카드 */}
        <Link
          href={add.href}
          className="group flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center transition-colors"
          style={{
            minHeight: empty ? 220 : 200,
            borderColor: `color-mix(in srgb, ${accent} 40%, transparent)`,
            background: `color-mix(in srgb, ${accent} 5%, transparent)`,
          }}
        >
          <span
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[22px] text-white"
            style={{ background: accent }}
          >
            +
          </span>
          <div className="t-card-title" style={{ color: accent }}>
            {add.label}
          </div>
          {(empty ? emptyHint : add.description) && (
            <div className="max-w-[240px] text-[12px] leading-[1.5] text-[var(--ink-subtle)]">
              {empty ? emptyHint : add.description}
            </div>
          )}
          <div
            className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-medium transition-transform group-hover:translate-x-0.5"
            style={{ color: accent }}
          >
            {empty ? `첫 ${unit} 추가하기 →` : `${unit} 추가 →`}
          </div>
        </Link>
      </div>
    </section>
  );
}
