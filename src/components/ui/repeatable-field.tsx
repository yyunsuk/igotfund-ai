'use client';

// RepeatableField — PRD v2 AC-MULTI-1
// 멀티아이템 L3 패턴: 온보딩 폼 안에서 팀원·제품 등 반복 항목을
// "계속 추가"할 수 있는 동적 리스트 입력. 행 추가/삭제 + "N개 추가됨" 카운터.
// 폼 제출은 name 으로 지정된 단일 hidden input 에 JSON 배열을 직렬화해 담는다.
import { useId, useState } from 'react';
import { TextInput } from '@/components/ui/text-input';

export interface RepeatableColumn {
  key: string;
  placeholder: string;
  /** grid 비율 (기본 1) */
  grow?: number;
}

export interface RepeatableFieldProps {
  /** 제출용 hidden input name — JSON 배열로 직렬화됨 */
  name: string;
  columns: RepeatableColumn[];
  initial?: Record<string, string>[];
  addLabel: string;
  /** 항목 단위 (카운터·빈 상태 표기) */
  unit: string;
  /** accent CSS var */
  accent: string;
  /** 최소 행 수 — 그 이하로는 삭제 불가 */
  min?: number;
}

function emptyRow(columns: RepeatableColumn[]): Record<string, string> {
  return Object.fromEntries(columns.map((c) => [c.key, '']));
}

export function RepeatableField({
  name,
  columns,
  initial,
  addLabel,
  unit,
  accent,
  min = 0,
}: RepeatableFieldProps) {
  const baseId = useId();
  const [rows, setRows] = useState<Record<string, string>[]>(
    initial && initial.length > 0 ? initial : [emptyRow(columns)],
  );

  const update = (idx: number, key: string, value: string) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  };
  const add = () => setRows((prev) => [...prev, emptyRow(columns)]);
  const remove = (idx: number) => setRows((prev) => prev.filter((_, i) => i !== idx));

  // 빈 행은 제출에서 제외 — 한 컬럼이라도 채워진 행만.
  const filled = rows.filter((r) => columns.some((c) => r[c.key]?.trim()));

  return (
    <div>
      {/* 제출용 직렬화 hidden input */}
      <input type="hidden" name={name} value={JSON.stringify(filled)} />

      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div key={`${baseId}-${idx}`} className="flex items-center gap-2">
            {columns.map((col) => (
              <div key={col.key} style={{ flexGrow: col.grow ?? 1, flexBasis: 0 }}>
                <TextInput
                  value={row[col.key] ?? ''}
                  placeholder={col.placeholder}
                  onChange={(e) => update(idx, col.key, e.target.value)}
                  aria-label={col.placeholder}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => remove(idx)}
              disabled={rows.length <= Math.max(min, 1)}
              aria-label={`${unit} 삭제`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--hairline)] text-[var(--ink-subtle)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={add}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed px-3 text-[12px] font-medium transition-colors"
          style={{
            color: accent,
            borderColor: `color-mix(in srgb, ${accent} 45%, transparent)`,
          }}
        >
          + {addLabel}
        </button>
        <span className="mono text-[11px] text-[var(--ink-subtle)]">
          {filled.length}개 {unit} 추가됨
        </span>
      </div>
    </div>
  );
}
