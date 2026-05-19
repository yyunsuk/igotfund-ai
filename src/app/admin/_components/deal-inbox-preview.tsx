// deal-inbox-preview.tsx — 좌측 8col 영역의 두 번째 row.
// 매물 인박스 미리보기 (8건 중 5건 표시, 나머지는 '+ 3건 더보기').
//  - 매물명 + 도메인 / MRR / Match% / stage / CTA

import { Button } from '@/components/ui/button';
import { fmtShortWon } from '@/lib/formatters';
import { stageDot, type GPDealStatus } from '../_lib/gp-data';

const TOTAL_INBOX_COUNT = 8; // PRD: '매물 인박스 미리보기 (8건 중 5건)'

function rowMatch(score: number | null): number {
  if (score == null) return 0;
  return Math.min(99, Math.max(0, Math.round(score)));
}

export function DealInboxPreview({
  statuses,
}: {
  statuses: GPDealStatus[];
}) {
  const visible = statuses.slice(0, 5);
  const more = Math.max(0, TOTAL_INBOX_COUNT - visible.length);

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="mb-3.5 flex items-end gap-3">
        <div>
          <div className="t-eyebrow">▢ 매물 인박스 — Agent 도메인 매칭</div>
          <div className="t-card-title mt-1 text-[var(--ink)]">매칭 신호 {TOTAL_INBOX_COUNT}건</div>
        </div>
        <div className="flex-1" />
        <Button variant="secondary" size="sm">
          + {more}건 더보기
        </Button>
      </div>

      {/* header */}
      <div
        className="grid gap-2.5 pb-2 text-[10px] font-medium uppercase tracking-[0.4px] text-[var(--ink-subtle)]"
        style={{ gridTemplateColumns: '1.4fr 1fr 80px 110px 90px' }}
      >
        <div>매물</div>
        <div>지표</div>
        <div>매칭</div>
        <div>상태</div>
        <div className="text-right">액션</div>
      </div>

      {visible.map((s) => {
        const dot = stageDot(s.stage);
        const match = rowMatch(s.score);
        const urgent = s.stage === 'DD' || s.stage === 'NEGOTIATING';
        return (
          <div
            key={s.id}
            className="grid items-center gap-2.5 border-t border-[var(--hairline)] py-2.5"
            style={{ gridTemplateColumns: '1.4fr 1fr 80px 110px 90px' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--hairline)] bg-[var(--canvas)] mono text-[12px] text-[var(--ink-subtle)]">
                {s.deal.companyName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[var(--ink)] truncate">
                  {s.deal.companyName}
                </div>
                <div className="text-[11px] text-[var(--ink-subtle)] truncate">
                  {s.deal.domain} · {s.deal.roundType}
                </div>
              </div>
            </div>
            <div className="mono text-[12px] text-[var(--ink-muted)]">
              {s.deal.mrrKrw ? `MRR ${fmtShortWon(s.deal.mrrKrw)}` : '베타'}
            </div>
            <div>
              <div
                className="mono text-[14px] font-semibold"
                style={{ color: match >= 80 ? 'var(--primary)' : 'var(--ink-muted)' }}
              >
                {match}%
              </div>
              <div className="text-[9px] tracking-[0.4px] text-[var(--ink-tertiary)]">MATCH</div>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: dot.color }}
              />
              <span
                className="text-[11px]"
                style={{ color: urgent ? 'var(--primary)' : 'var(--ink-subtle)' }}
              >
                {dot.label}
              </span>
            </div>
            <div className="flex justify-end">
              <Button variant="secondary" size="sm">
                {urgent ? '검토 계속' : 'DD 시작'}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
