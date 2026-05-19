'use client';

// 다음 라운드 dilution 시뮬 + EXIT waterfall preview.

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { WaterfallBar } from '@/components/ui/waterfall-bar';
import { fmtShortWon } from '@/lib/formatters';

interface Row {
  name: string;
  role: string;
  sharesPct: number;
  value: string;
  tone: 'founder' | 'fund' | 'team';
}

export function CaptableDilutionSim({
  currentValuation,
  rows,
  totalFundPct,
}: {
  currentValuation: string;
  rows: Row[];
  totalFundPct: number;
}) {
  const [roundSize, setRoundSize] = useState(2_000_000_000); // ₩20억
  const [roundVal, setRoundVal] = useState(15_000_000_000); // ₩150억 post
  const [exitPrice, setExitPrice] = useState(50_000_000_000); // ₩500억

  // 새 라운드 dilution: 새 투자자 지분 = round / val × 100, 기존 모두 비례 희석
  const newInvestorPct = (roundSize / roundVal) * 100;
  const dilutionFactor = (100 - newInvestorPct) / 100;

  const dilutedRows = rows.map((r) => ({
    ...r,
    newPct: r.sharesPct * dilutionFactor,
    newValue: BigInt(Math.round((roundVal * r.sharesPct * dilutionFactor) / 100)).toString(),
  }));

  const lpFundBigInt = rows
    .filter((r) => r.tone === 'fund')
    .reduce((acc, r) => acc + BigInt(r.value), BigInt(0));
  const lpFundCap = BigInt(Math.round(Number(lpFundBigInt) * 1.5)); // RBI cap 1.5x

  // EXIT waterfall: 1) LP 원금 회수, 2) RBI cap, 3) GP carry 20%, 4) 잔여
  const exit = BigInt(exitPrice);
  const step1 = exit > lpFundBigInt ? lpFundBigInt : exit;
  const after1 = exit - step1;
  const rbiAddl = lpFundCap - lpFundBigInt;
  const step2 = after1 > rbiAddl ? rbiAddl : after1;
  const after2 = after1 - step2;
  const step3 = BigInt(Math.round(Number(after2) * 0.2)); // GP carry
  const step4 = after2 - step3;

  return (
    <>
      <Card className="mt-6 p-6">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">DILUTION 시뮬</div>
        <h2 className="t-card-title">다음 라운드 시나리오</h2>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="t-eyebrow text-[var(--ink-tertiary)]">라운드 모집액</span>
              <span className="mono text-[20px] font-semibold ml-auto">
                {fmtShortWon(BigInt(roundSize))}
              </span>
            </div>
            <input
              type="range"
              min={500_000_000}
              max={10_000_000_000}
              step={500_000_000}
              value={roundSize}
              onChange={(e) => setRoundSize(parseInt(e.target.value))}
              className="w-full accent-[var(--gp-trust)]"
            />
          </div>
          <div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="t-eyebrow text-[var(--ink-tertiary)]">라운드 post-money</span>
              <span className="mono text-[20px] font-semibold ml-auto">
                {fmtShortWon(BigInt(roundVal))}
              </span>
            </div>
            <input
              type="range"
              min={5_000_000_000}
              max={50_000_000_000}
              step={1_000_000_000}
              value={roundVal}
              onChange={(e) => setRoundVal(parseInt(e.target.value))}
              className="w-full accent-[var(--gp-trust)]"
            />
          </div>
        </div>

        <hr className="hr my-5" />

        <div className="space-y-2">
          {dilutedRows.map((r, i) => {
            const tone =
              r.tone === 'founder'
                ? { bg: 'rgba(255,184,0,0.08)', dot: 'var(--try-amber)' }
                : r.tone === 'fund'
                ? { bg: 'rgba(139,92,246,0.08)', dot: 'var(--gp-trust)' }
                : { bg: 'var(--canvas)', dot: 'var(--ink-tertiary)' };
            return (
              <div
                key={`${r.name}-${i}`}
                className="flex items-center gap-3 rounded-md border border-[var(--hairline)] p-3"
                style={{ background: tone.bg }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: tone.dot }} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{r.name}</div>
                  <div className="t-caption text-[var(--ink-subtle)]">
                    {r.sharesPct.toFixed(1)}% → {r.newPct.toFixed(1)}%
                  </div>
                </div>
                <div className="mono text-[13px] text-[var(--ink-muted)]">
                  {fmtShortWon(BigInt(r.value))} →{' '}
                  <span className="text-[var(--ink)] font-medium">
                    {fmtShortWon(BigInt(r.newValue))}
                  </span>
                </div>
              </div>
            );
          })}
          <div
            className="flex items-center gap-3 rounded-md border border-dashed border-[var(--success)] p-3"
            style={{ background: 'rgba(81,194,143,0.08)' }}
          >
            <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium">신규 투자자 (Series A)</div>
              <div className="t-caption text-[var(--ink-subtle)]">
                0% → {newInvestorPct.toFixed(1)}% (post)
              </div>
            </div>
            <div className="mono text-[13px] text-[var(--success)] font-medium">
              {fmtShortWon(BigInt(roundSize))}
            </div>
          </div>
        </div>
      </Card>

      {/* EXIT waterfall preview */}
      <Card className="mt-5 p-6">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">EXIT WATERFALL PREVIEW</div>
        <h2 className="t-card-title">매각가 시나리오</h2>

        <div className="mt-4 flex items-baseline gap-3">
          <span className="mono text-[28px] font-bold text-[var(--ink)]">
            {fmtShortWon(BigInt(exitPrice))}
          </span>
          <span className="t-caption text-[var(--ink-subtle)]">매각가</span>
        </div>
        <input
          type="range"
          min={5_000_000_000}
          max={100_000_000_000}
          step={5_000_000_000}
          value={exitPrice}
          onChange={(e) => setExitPrice(parseInt(e.target.value))}
          className="w-full accent-[var(--success)] mt-3"
        />

        <div className="mt-5 space-y-2">
          <WaterfallBar
            label="① LP 원금 회수"
            amount={step1}
            total={exit}
            color="var(--gp-trust)"
            note="청산우선 1x non-participating"
          />
          <WaterfallBar
            label="② RBI cap (1.5x)"
            amount={step2}
            total={exit}
            color="var(--try-amber)"
            note="LP 원금 × 1.5까지 추가 분배"
          />
          <WaterfallBar
            label="③ GP carry (20%)"
            amount={step3}
            total={exit}
            color="var(--success)"
            note="hurdle 초과수익의 20%"
          />
          <WaterfallBar
            label="④ 창업자 + 보통주 잔여"
            amount={step4}
            total={exit}
            color="var(--primary)"
            note="dilution 적용 후 비례 분배"
            highlight
          />
        </div>

        <div className="mt-5 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
          <div className="flex items-baseline gap-3">
            <Pill tone="amber" dot>
              창업자 net
            </Pill>
            <span className="t-caption text-[var(--ink-subtle)]">
              ({totalFundPct.toFixed(1)}% 펀드 지분 가정)
            </span>
            <div className="flex-1" />
            <span className="mono text-[22px] font-bold text-[var(--try-amber)]">
              {fmtShortWon(BigInt(Math.round(Number(step4) * 0.5)))}
            </span>
          </div>
          <p className="t-caption text-[var(--ink-tertiary)] mt-2 leading-relaxed">
            잔여 분배 중 창업자 지분 비율로 추정. 실제는 captable + ESOP 행사 가정에 따라 달라짐.
          </p>
        </div>
      </Card>
    </>
  );
}
