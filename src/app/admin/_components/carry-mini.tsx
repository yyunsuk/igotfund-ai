// carry-mini.tsx — 우측 4col 두 번째 카드. 캐리 적립 시뮬 미니.
// 시뮬레이션 + AnimatedNumber 으로 "GP 직업이 매력적" 모멘트.

import { AnimatedNumber } from '@/components/ui/animated-number';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';

export function CarryMini({
  ytdMgmt,
  ytdMgmtTarget,
  carryRealized,
  carryUnrealized,
  nextSettle,
}: {
  ytdMgmt: number;
  ytdMgmtTarget: number;
  carryRealized: number;
  carryUnrealized: number;
  nextSettle: string;
}) {
  const mgmtPct = Math.round((ytdMgmt / ytdMgmtTarget) * 100);
  const totalCarry = carryRealized + carryUnrealized;

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="mb-4 flex items-center gap-2">
        <div className="t-eyebrow">✦ 캐리·보수</div>
        <div className="flex-1" />
        <Pill tone="gp" className="text-[10px]">
          YTD
        </Pill>
      </div>

      {/* management fee */}
      <div className="mb-4">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="t-eyebrow text-[10px]">관리보수 (YTD)</span>
          <span className="mono text-[11px] text-[var(--ink-tertiary)]">
            {mgmtPct}% of {fmtShortWon(ytdMgmtTarget)}/yr
          </span>
        </div>
        <div className="mb-2 mono text-[22px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
          <AnimatedNumber value={ytdMgmt} format="shortWon" />
        </div>
        <div className="relative h-1 overflow-hidden rounded-full bg-[var(--surface-3)]">
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-[var(--primary)]"
            style={{ width: `${mgmtPct}%` }}
          />
        </div>
      </div>

      <hr className="hr mb-4" />

      {/* carry */}
      <div>
        <div className="t-eyebrow text-[10px] mb-1.5">캐리 적립</div>
        <div className="flex items-baseline gap-2 mb-3">
          <div
            className="mono font-semibold tracking-[-0.02em]"
            style={{ fontSize: 22, color: 'var(--gp-trust)' }}
          >
            <AnimatedNumber value={totalCarry} format="shortWon" />
          </div>
          <span className="text-[11px] text-[var(--ink-tertiary)]">총 적립</span>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-2.5">
            <div className="text-[10px] text-[var(--ink-subtle)]">실현</div>
            <div className="mt-1 mono text-[13px] font-medium text-[var(--success)]">
              {fmtShortWon(carryRealized)}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-2.5">
            <div className="text-[10px] text-[var(--ink-subtle)]">미실현</div>
            <div className="mt-1 mono text-[13px] font-medium text-[var(--ink-muted)]">
              {fmtShortWon(carryUnrealized)}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[var(--ink-subtle)]">다음 정산일</span>
          <span className="mono text-[var(--ink-muted)]">{nextSettle}</span>
        </div>
      </div>
    </div>
  );
}
