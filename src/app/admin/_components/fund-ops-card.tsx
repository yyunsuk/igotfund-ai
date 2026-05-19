// fund-ops-card.tsx — Signature 카드: 펀드 운영 현황 1개.
// 좌측 8col 영역의 첫 번째 row. 펀드 1장당 1카드.
//  - 펀드명 + status pill + 도메인
//  - 목표/raised 프로그레스 + LP n/49 + D-day
//  - 매물 stage 5종 dot row (검토/실사/협상/투자/거절)

import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';
import {
  daysUntil,
  fundedCount,
  fundStatusMeta,
  progressPct,
  stageDistribution,
  type GPFund,
} from '../_lib/gp-data';

export function FundOpsCard({ fund }: { fund: GPFund }) {
  const status = fundStatusMeta(fund.status);
  const dDay = daysUntil(fund.targetCloseAt);
  const taken = fundedCount(fund.commitments);
  const pct = progressPct(fund.raisedAmount, fund.targetSize);
  const distribution = stageDistribution(fund.deals);
  const totalDeals = fund.deals.length;

  return (
    <Link
      href={`/admin/funds/${fund.slug}`}
      className="group block rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4 transition-colors hover:bg-[var(--surface-2)] hover:border-[var(--hairline-strong)]"
    >
      {/* meta row */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Pill tone={status.tone} dot>
          {status.label}
        </Pill>
        <span className="text-[11px] text-[var(--ink-tertiary)] uppercase tracking-[0.4px]">
          {fund.domain}
        </span>
        <div className="flex-1" />
        {fund.status === 'RAISING' && dDay > 0 && (
          <span className="mono text-[11px] text-[var(--warning)]">D-{dDay}</span>
        )}
      </div>

      {/* title */}
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div className="text-[15px] font-medium text-[var(--ink)] group-hover:text-[var(--ink)]">
          {fund.name}
        </div>
        <span className="mono text-[12px] text-[var(--ink-subtle)]">
          {taken}/{fund.maxLps}명
        </span>
      </div>

      {/* progress */}
      <div className="mb-3">
        <div className="mb-1.5 flex items-baseline gap-2">
          <span className="mono text-[18px] font-semibold text-[var(--ink)]">
            {fmtShortWon(fund.raisedAmount)}
          </span>
          <span className="mono text-[11px] text-[var(--ink-tertiary)]">
            / {fmtShortWon(fund.targetSize)}
          </span>
          <div className="flex-1" />
          <span className="mono text-[12px] font-semibold text-[var(--primary)]">{pct}%</span>
        </div>
        <div className="relative h-1.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
          <div
            className="absolute left-0 top-0 h-full rounded-full"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, var(--primary) 0%, var(--gp-trust) 100%)',
            }}
          />
        </div>
      </div>

      {/* stage dot row — Signature element */}
      <div className="flex items-center gap-2.5 pt-3 border-t border-[var(--hairline)]">
        <span className="t-eyebrow text-[10px]">매물 {totalDeals}건</span>
        <div className="flex-1 flex items-center gap-2">
          {distribution.map((d) => (
            <div key={d.stage} className="flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  background: d.count > 0 ? d.color : 'var(--surface-3)',
                  outline: d.count > 0 ? `1px solid ${d.color}` : '1px solid var(--hairline)',
                  outlineOffset: -1,
                }}
                title={`${d.label} ${d.count}건`}
              />
              <span
                className="mono text-[10px]"
                style={{ color: d.count > 0 ? 'var(--ink-muted)' : 'var(--ink-tertiary)' }}
              >
                {d.count}
              </span>
            </div>
          ))}
        </div>
        <span className="text-[10px] text-[var(--primary)] opacity-0 transition-opacity group-hover:opacity-100">
          상세 →
        </span>
      </div>
    </Link>
  );
}
