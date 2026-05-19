// fund-hero.tsx — 펀드 헤드라인 (이름 + domain + status + GP + D-day) + 결성 진척
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { fmtShortWon } from '@/lib/formatters';
import {
  daysUntil,
  domainLabel,
  fundedCommitmentCount,
  progressPct,
  statusMeta,
  trackLabel,
  type FundDetail,
} from '../_lib/fund-data';

export function FundHero({ fund }: { fund: FundDetail }) {
  const status = statusMeta(fund.status);
  const dDay = daysUntil(fund.targetCloseAt);
  const taken = fundedCommitmentCount(fund.commitments);
  const remaining = Math.max(0, fund.maxLps - taken);
  const pct = progressPct(fund.raisedAmount, fund.targetSize);
  const gpInitial = fund.gp.name.slice(0, 1);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-1)] p-9"
      style={{
        backgroundImage:
          'radial-gradient(80% 100% at 20% 0%, rgba(94, 106, 210, 0.18) 0%, rgba(94, 106, 210, 0) 60%)',
      }}
    >
      {/* corner glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(94, 106, 210, 0.18) 0%, transparent 70%)',
        }}
      />

      {/* meta row */}
      <div className="relative mb-3.5 flex flex-wrap items-center gap-2">
        <Pill tone="lavender">{trackLabel(fund.track)}</Pill>
        <Pill tone="neutral">{domainLabel(fund.domain)}</Pill>
        <Pill tone={status.tone} dot>
          {status.label}
        </Pill>
        <div className="flex-1" />
        <span className="mono text-[11px] text-[var(--ink-tertiary)]">
          /investor/funds/{fund.slug}
        </span>
      </div>

      {/* title */}
      <h1 className="t-display-lg relative mb-1.5 text-[var(--ink)]">{fund.name}</h1>

      {/* GP byline */}
      <div className="relative mb-6 flex flex-wrap items-center gap-2.5">
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[12px] font-bold text-white"
          style={{
            background:
              'linear-gradient(135deg, var(--gp-trust) 0%, rgba(139,92,246,0.6) 100%)',
          }}
        >
          {gpInitial}
        </span>
        <span className="text-[15px] text-[var(--ink-muted)]">
          by <span className="text-[var(--ink)]">{fund.gp.name} GP</span>
          {fund.gp.gpYearsExp ? ` · ${fund.gp.gpYearsExp}년 트랙` : ''}
          {fund.gp.gpPriorExits ? ` · ${fund.gp.gpPriorExits} EXIT` : ''}
        </span>
        <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
        <span className="text-[13px] text-[var(--ink-subtle)]">
          응답 SLA {fund.gp.gpResponseSlaHours ?? 48}h
        </span>
        {fund.gp.gpLpNps != null && (
          <>
            <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
            <span className="text-[13px] text-[var(--ink-subtle)]">
              LP NPS <span className="mono text-[var(--ink-muted)]">{Math.round(fund.gp.gpLpNps)}</span>
            </span>
          </>
        )}
      </div>

      {/* progress block */}
      <div className="relative grid grid-cols-1 items-center gap-6 rounded-xl border border-[var(--hairline)] bg-[var(--canvas)] p-5 lg:grid-cols-[1fr_220px]">
        <div>
          <div className="mb-2.5 flex flex-wrap items-baseline gap-2">
            <span className="mono text-[24px] font-semibold text-[var(--ink)]">
              {fmtShortWon(fund.raisedAmount)}
            </span>
            <span className="mono text-[13px] text-[var(--ink-subtle)]">
              / {fmtShortWon(fund.targetSize)}
            </span>
            <span className="mx-1.5 h-3.5 w-px bg-[var(--hairline)]" />
            <span className="mono text-[14px] text-[var(--ink-muted)]">
              {taken} / {fund.maxLps}명
            </span>
            <div className="flex-1" />
            <div className="flex items-center gap-3.5">
              <span className="mono text-[13px] font-semibold text-[var(--primary)]">{pct}%</span>
              {fund.status === 'RAISING' && (
                <Pill tone="lavender" dot>
                  D-{dDay} · 잔여 {remaining}석
                </Pill>
              )}
            </div>
          </div>
          {/* bar */}
          <div className="relative h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="absolute left-0 top-0 h-full rounded-full"
              style={{
                width: `${pct}%`,
                background: 'linear-gradient(90deg, var(--primary) 0%, var(--primary-hover) 100%)',
                boxShadow: '0 0 16px rgba(94, 106, 210, 0.6)',
              }}
            />
            {[25, 50, 75].map((s) => (
              <span
                key={s}
                aria-hidden
                className="absolute top-0 bottom-0 w-px bg-[rgba(1,1,2,0.6)]"
                style={{ left: `${s}%` }}
              />
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" className="flex-1 justify-center">
            시뮬레이터
          </Button>
          <Button variant="primary" size="lg" className="flex-1 justify-center">
            약정하기 →
          </Button>
        </div>
      </div>
    </div>
  );
}
