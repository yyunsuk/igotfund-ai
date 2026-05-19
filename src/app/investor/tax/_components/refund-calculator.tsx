'use client';

// 한계세율 슬라이더 + 펀드별 환급 산출 실시간 재계산.

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';
import { TAX_BRACKETS, REFUND_RATE_CAP, REFUND_ANNUAL_CAP } from '../_lib/data';

interface RowInput {
  id: string;
  fundName: string;
  fundSlug: string;
  domain: string;
  gpName: string;
  amount: string; // BigInt as string (serializable across Server→Client boundary)
  fundedAt: string | null;
}

export function RefundCalculator({
  rows,
  defaultTaxRate,
}: {
  rows: RowInput[];
  defaultTaxRate: number;
}) {
  const [taxRate, setTaxRate] = useState(defaultTaxRate);

  const effectiveRate = Math.min(REFUND_RATE_CAP, taxRate / 100);
  const perRow = rows.map((r) => {
    const amount = BigInt(r.amount);
    const refund = BigInt(Math.round(Number(amount) * effectiveRate));
    return { ...r, amount, refund };
  });
  const totalRaw = perRow.reduce((acc, r) => acc + r.refund, BigInt(0));
  const capped = totalRaw > REFUND_ANNUAL_CAP;
  const total = capped ? REFUND_ANNUAL_CAP : totalRaw;

  return (
    <>
      <Card className="p-6 mt-6">
        <div className="flex items-baseline gap-3 mb-4">
          <div className="t-eyebrow text-[var(--ink-tertiary)]">한계세율 시뮬</div>
          <div className="flex-1" />
          <span className="mono text-[24px] font-semibold text-[var(--gp-trust)]">
            {taxRate.toFixed(1)}%
          </span>
        </div>

        <input
          type="range"
          min={6.6}
          max={49.5}
          step={0.1}
          value={taxRate}
          onChange={(e) => setTaxRate(parseFloat(e.target.value))}
          className="w-full accent-[var(--gp-trust)]"
        />
        <div className="flex justify-between t-caption text-[var(--ink-tertiary)] mono mt-1.5">
          <span>6.6%</span>
          <span>49.5%</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {TAX_BRACKETS.map((b) => (
            <button
              key={b.rate}
              onClick={() => setTaxRate(b.rate)}
              className={`rounded-full px-2.5 py-1 text-[11px] mono border transition-colors ${
                Math.abs(taxRate - b.rate) < 0.05
                  ? 'border-[var(--gp-trust)] bg-[var(--gp-trust)] text-white'
                  : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:border-[var(--hairline-strong)]'
              }`}
            >
              {b.label.split(' ')[0]}
            </button>
          ))}
        </div>

        <hr className="hr my-5" />

        <div className="grid grid-cols-3 gap-3">
          <Stat label="공제율 적용" value={`${(effectiveRate * 100).toFixed(1)}%`} />
          <Stat label="환급 산출 합계" value={fmtShortWon(totalRaw)} />
          <Stat
            label={capped ? '최종 환급 (한도 적용)' : '최종 환급'}
            value={fmtShortWon(total)}
            highlight
          />
        </div>
        {capped && (
          <div className="mt-3 rounded-lg border border-[var(--warning)] bg-[rgba(245,159,0,0.08)] p-3 text-[12px] text-[var(--warning)]">
            ⚠ 연간 한도 5천만원 적용 — 추가 {fmtShortWon(totalRaw - REFUND_ANNUAL_CAP)}는 이월되지 않음
          </div>
        )}
      </Card>

      <Card className="mt-5 overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--hairline)] flex items-center">
          <div>
            <div className="t-eyebrow text-[var(--ink-tertiary)]">FUND-BY-FUND</div>
            <h2 className="t-card-title mt-1">펀드별 환급 산출</h2>
          </div>
          <div className="flex-1" />
          <span className="t-caption mono text-[var(--ink-subtle)]">{rows.length}건</span>
        </div>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-[var(--canvas)]">
              <th className="text-left py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">펀드</th>
              <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">출자일</th>
              <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">약정액</th>
              <th className="text-right py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">예상 환급</th>
            </tr>
          </thead>
          <tbody>
            {perRow.map((r) => (
              <tr
                key={r.id}
                className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
              >
                <td className="py-3 px-6">
                  <div className="text-[var(--ink)] font-medium">{r.fundName}</div>
                  <div className="t-caption text-[var(--ink-subtle)] mt-0.5">
                    {r.gpName} GP · {r.domain}
                  </div>
                </td>
                <td className="py-3 px-3 mono text-[12px] text-[var(--ink-muted)]">
                  {r.fundedAt ?? '대기'}
                </td>
                <td className="py-3 px-3 mono text-right">{fmtShortWon(r.amount)}</td>
                <td className="py-3 px-6 mono text-right text-[var(--try-amber)] font-medium">
                  +{fmtShortWon(r.refund)}
                </td>
              </tr>
            ))}
            {perRow.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-[var(--ink-subtle)] text-[13px]">
                  운용 중인 약정이 없습니다. 펀드를 약정하면 자동으로 산출됩니다.
                </td>
              </tr>
            )}
          </tbody>
          {perRow.length > 0 && (
            <tfoot>
              <tr className="border-t border-[var(--hairline-strong)] bg-[var(--surface-1)]">
                <td colSpan={2} className="py-3 px-6 t-eyebrow text-[var(--ink-tertiary)]">
                  합계
                </td>
                <td className="py-3 px-3 mono text-right">
                  {fmtShortWon(perRow.reduce((acc, r) => acc + r.amount, BigInt(0)))}
                </td>
                <td className="py-3 px-6 mono text-right text-[var(--try-amber)] font-semibold">
                  +{fmtShortWon(total)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </Card>
    </>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div
        className={`mono text-[16px] font-semibold mt-1 ${
          highlight ? 'text-[var(--try-amber)]' : 'text-[var(--ink)]'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
