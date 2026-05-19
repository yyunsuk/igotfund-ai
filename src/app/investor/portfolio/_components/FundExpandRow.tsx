'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon, fmtDateKo, fmtRelativeKo } from '@/lib/formatters';

interface FundData {
  id: string;
  slug: string;
  name: string;
  domain: string;
  status: string;
  track: string;
  gpName: string;
  durationMonths: number;
  deals: Array<{
    id: string;
    stage: string;
    investedAmount: string | null;
    company: string;
    domain: string;
    mrr: string | null;
    growth: number | null;
  }>;
}

interface CommitData {
  id: string;
  amount: string;
  status: string;
  signedAt: string | null;
  fundedAt: string | null;
  expectedTaxRefund: string | null;
}

interface DistData {
  id: string;
  kind: string;
  amount: string;
  paidAt: string;
  note: string | null;
}

const STATUS_TONE: Record<string, 'success' | 'lavender' | 'warn' | 'neutral'> = {
  RAISING: 'warn',
  CLOSED: 'lavender',
  INVESTING: 'lavender',
  WINDING_DOWN: 'neutral',
  CLOSED_OUT: 'neutral',
  FUNDED: 'success',
  SIGNED: 'lavender',
  DRAFT: 'neutral',
};

const STAGE_LABEL: Record<string, string> = {
  SCREENING: '스크리닝',
  DD: '실사',
  NEGOTIATING: '협상',
  COMMITTED: '투자 완료',
  PASSED: '거절',
};

const STAGE_TONE: Record<string, 'success' | 'lavender' | 'warn' | 'neutral'> = {
  SCREENING: 'neutral',
  DD: 'lavender',
  NEGOTIATING: 'warn',
  COMMITTED: 'success',
  PASSED: 'neutral',
};

export function FundExpandRow({
  fund,
  commit,
  distributions,
}: {
  fund: FundData;
  commit: CommitData;
  distributions: DistData[];
}) {
  const [open, setOpen] = useState(false);
  const amount = BigInt(commit.amount);
  const refund = commit.expectedTaxRefund ? BigInt(commit.expectedTaxRefund) : null;
  const totalDist = distributions.reduce((sum, d) => sum + Number(d.amount), 0);

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-4 px-5 py-4 hover:bg-[var(--surface-2)] transition-colors text-left"
      >
        <span className="text-[var(--ink-subtle)] mono w-4">{open ? '−' : '+'}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Pill tone={STATUS_TONE[commit.status] ?? 'neutral'} dot>
              {commit.status}
            </Pill>
            <span className="font-medium text-[var(--ink)]">{fund.name}</span>
            <span className="t-caption text-[var(--ink-subtle)]">· {fund.gpName} GP</span>
          </div>
          <div className="t-caption text-[var(--ink-tertiary)] mt-1">
            {fund.domain} · 매물 {fund.deals.length}건 · {commit.signedAt && `서명 ${fmtRelativeKo(commit.signedAt)}`}
          </div>
        </div>
        <div className="text-right">
          <div className="mono text-[15px] font-semibold">{fmtShortWon(amount)}</div>
          <div className="t-caption text-[var(--ink-subtle)]">
            {refund && `환급 ${fmtShortWon(refund)}`}
          </div>
        </div>
        <div className="text-right hidden md:block">
          <div className="mono text-[14px] text-[var(--success)]">
            +{fmtShortWon(totalDist)}
          </div>
          <div className="t-caption text-[var(--ink-tertiary)]">분배</div>
        </div>
      </button>

      {open && (
        <div className="border-t border-[var(--hairline)] bg-[var(--canvas)] p-5">
          {fund.deals.length === 0 && (
            <p className="t-caption text-[var(--ink-subtle)]">아직 투자한 매물이 없습니다.</p>
          )}
          {fund.deals.length > 0 && (
            <>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">
                펀드 투자 매물 · {fund.deals.length}건
              </div>
              <div className="grid gap-2">
                {fund.deals.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center gap-3 rounded-md bg-[var(--surface-1)] px-3.5 py-2.5"
                  >
                    <Pill tone={STAGE_TONE[d.stage] ?? 'neutral'}>{STAGE_LABEL[d.stage] ?? d.stage}</Pill>
                    <span className="font-medium text-[var(--ink)]">{d.company}</span>
                    <span className="t-caption">{d.domain}</span>
                    <div className="flex-1" />
                    {d.investedAmount && (
                      <span className="mono text-[13px]">{fmtShortWon(BigInt(d.investedAmount))}</span>
                    )}
                    {d.mrr && (
                      <span className="t-caption text-[var(--ink-subtle)]">
                        MRR {fmtShortWon(BigInt(d.mrr))}
                        {d.growth != null && (
                          <span className="ml-1.5 text-[var(--success)]">+{d.growth.toFixed(1)}%</span>
                        )}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {distributions.length > 0 && (
            <>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mt-5 mb-2">
                분배 history · {distributions.length}건
              </div>
              <div className="space-y-1.5">
                {distributions.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center gap-3 rounded-md bg-[var(--surface-1)] px-3.5 py-2"
                  >
                    <span className="mono text-[11px] text-[var(--ink-subtle)]">
                      {fmtDateKo(d.paidAt)}
                    </span>
                    <Pill tone="success">{d.kind}</Pill>
                    <span className="t-caption text-[var(--ink-muted)] flex-1 truncate">
                      {d.note ?? '—'}
                    </span>
                    <span className="mono text-[14px] text-[var(--success)] font-medium">
                      +{fmtShortWon(BigInt(d.amount))}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="mt-5">
            <Link
              href={`/investor/funds/${fund.slug}`}
              className="t-button text-[var(--primary)] hover:text-[var(--primary-hover)]"
            >
              펀드 페이지 →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
