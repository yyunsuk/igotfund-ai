'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { computeWaterfall } from '../_lib/data';
import { fmtShortWon } from '@/lib/formatters';

interface Props {
  defaultSaleAmount: number; // KRW (예: 4_500_000_000)
  raised: number; // 펀드 결성액 (예: 3_000_000_000)
  rbiCapMultiple: number; // 1.5
  carryRate: number; // 0.2
  fundName: string;
}

const MIN_SALE = 1_000_000_000; // ₩10억
const MAX_SALE = 20_000_000_000; // ₩200억
const STEP = 100_000_000; // ₩1억

export function WaterfallSimulator({
  defaultSaleAmount,
  raised,
  rbiCapMultiple,
  carryRate,
  fundName,
}: Props) {
  const [sale, setSale] = useState(
    Math.min(MAX_SALE, Math.max(MIN_SALE, defaultSaleAmount)),
  );

  const result = useMemo(
    () => computeWaterfall(sale, raised, rbiCapMultiple, carryRate),
    [sale, raised, rbiCapMultiple, carryRate],
  );

  const maxTier = Math.max(1, ...result.tiers.map((t) => t.amount));

  // 합계 검증 (rounding 보정)
  const diff = Math.abs(result.totalCheck - sale);
  const isValid = diff < 1;

  return (
    <Card className="p-6">
      <div className="flex items-end gap-3 flex-wrap">
        <div>
          <div className="t-eyebrow text-[var(--ink-tertiary)]">EXIT 시뮬레이터</div>
          <h2 className="t-card-title mt-1">Waterfall 분배</h2>
          <p className="t-caption text-[var(--ink-subtle)] mt-1">
            {fundName} · 결성액 {fmtShortWon(raised)} · RBI cap ×
            {rbiCapMultiple.toFixed(1)} · carry {Math.round(carryRate * 100)}%
          </p>
        </div>
        <div className="flex-1" />
        <Pill tone={isValid ? 'success' : 'danger'} dot>
          {isValid ? '검증 OK' : '검증 실패'}
        </Pill>
      </div>

      {/* slider */}
      <div className="mt-5">
        <div className="flex items-end justify-between mb-2">
          <label className="t-eyebrow text-[var(--ink-tertiary)]" htmlFor="sale-slider">
            시나리오 매각가
          </label>
          <span className="mono text-[20px] font-semibold text-[var(--ink)]">
            {fmtShortWon(sale)}
          </span>
        </div>
        <input
          id="sale-slider"
          type="range"
          min={MIN_SALE}
          max={MAX_SALE}
          step={STEP}
          value={sale}
          onChange={(e) => setSale(Number(e.target.value))}
          className="w-full accent-[var(--primary)]"
          style={{ height: 6 }}
        />
        <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--ink-tertiary)] mono">
          <span>₩10억</span>
          <span>₩200억</span>
        </div>
      </div>

      {/* waterfall bars (수직 stacked) */}
      <div className="mt-7">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {result.tiers.map((tier, idx) => {
            const heightPct = (tier.amount / maxTier) * 100;
            return (
              <div key={tier.id} className="flex flex-col">
                <div className="flex items-end gap-2 mb-2">
                  <span
                    className="t-eyebrow text-[var(--ink-tertiary)] tabular-nums"
                    style={{ minWidth: 16 }}
                  >
                    {idx + 1}.
                  </span>
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[var(--ink)]">
                      {tier.label}
                    </div>
                    <div className="t-caption text-[var(--ink-tertiary)]">
                      {tier.caption}
                    </div>
                  </div>
                </div>
                <div
                  className="relative w-full rounded-md bg-[var(--surface-2)] border border-[var(--hairline)] overflow-hidden"
                  style={{ height: 180 }}
                  aria-label={`${tier.label} 시각화`}
                >
                  <div
                    className="absolute bottom-0 left-0 right-0 transition-all duration-300"
                    style={{
                      height: `${Math.max(2, heightPct)}%`,
                      background: tier.color,
                      boxShadow: `0 0 18px ${tier.color}44`,
                    }}
                  />
                  <div className="absolute bottom-2 inset-x-0 text-center mono text-[11px] text-[var(--ink)] font-semibold">
                    {fmtShortWon(tier.amount)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* totals */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <Total label="합계" value={result.totalCheck} tone="ink" />
        <Total label="LP 총 회수" value={result.totalLp} tone="primary" />
        <Total label="GP carry" value={result.totalGp} tone="success" />
        <Total
          label="LP 회수 배수"
          value={result.totalLp / Math.max(1, result.raised)}
          tone="amber"
          asMultiple
        />
      </div>

      <div className="mt-5 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3 text-[12px] text-[var(--ink-muted)]">
        ◇ 워터폴 우선순위: LP 원금 → RBI cap 한도 → 잔여를 carry 20% / LP 80% 분배.
        한국 KPC blind pool 표준 구조.
      </div>
    </Card>
  );
}

function Total({
  label,
  value,
  tone,
  asMultiple = false,
}: {
  label: string;
  value: number;
  tone: 'ink' | 'primary' | 'success' | 'amber';
  asMultiple?: boolean;
}) {
  const color =
    tone === 'primary'
      ? 'text-[var(--primary)]'
      : tone === 'success'
        ? 'text-[var(--success)]'
        : tone === 'amber'
          ? 'text-[var(--try-amber)]'
          : 'text-[var(--ink)]';
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[18px] font-semibold mt-1 ${color}`}>
        {asMultiple ? `${value.toFixed(2)}x` : fmtShortWon(value)}
      </div>
    </div>
  );
}
