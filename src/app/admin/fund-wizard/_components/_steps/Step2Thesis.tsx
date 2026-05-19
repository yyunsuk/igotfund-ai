'use client';

import { useFundForm } from '../use-fund-form';
import { Hint, Label } from '../wizard-atoms';

export function Step2Thesis() {
  const { state, set, context } = useFundForm();
  const suggestions = context.domainSuggestions;
  return (
    <div className="space-y-5">
      <div>
        <Label>펀드 이름</Label>
        <input
          value={state.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="예: Agent Seed Fund 2026"
          className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--primary)] focus:outline-none"
        />
        <Hint>2자 이상. 결성 완료 후에도 변경 가능합니다.</Hint>
      </div>

      <div>
        <Label>도메인</Label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => set('domain', s)}
              className={`px-2.5 py-1 text-[12px] rounded-md border transition-colors ${
                state.domain === s
                  ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.12)] text-[var(--primary)]'
                  : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-subtle)] hover:text-[var(--ink)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <input
          value={state.domain}
          onChange={(e) => set('domain', e.target.value)}
          placeholder="또는 직접 입력"
          className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--primary)] focus:outline-none"
        />
      </div>

      <div>
        <Label>Thesis (마크다운 OK)</Label>
        <textarea
          value={state.thesis}
          onChange={(e) => set('thesis', e.target.value)}
          rows={8}
          placeholder={`예시:
**투자 명제** — AI Agent 시대 1인 SaaS의 골든 윈도우.

**3가지 매물 기준**
- MRR ₩300만+
- WAU 500+
- AI Agent 핵심 기능 직접 구현 (wrapper 제외)

**4년 내 5건 EXIT, 평균 2.5x 목표.**`}
          className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--primary)] focus:outline-none font-mono leading-relaxed resize-y"
        />
        <Hint>10자 이상. LP 마켓플레이스에 공개됩니다.</Hint>
      </div>
    </div>
  );
}
