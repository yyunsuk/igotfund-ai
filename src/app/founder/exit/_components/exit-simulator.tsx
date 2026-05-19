'use client';

// 3 시나리오 EXIT 시뮬: M&A / IPO / RBI 만기. 워터폴 + 시나리오 비교.

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { WaterfallBar } from '@/components/ui/waterfall-bar';
import { fmtShortWon } from '@/lib/formatters';

type Scenario = 'M&A' | 'IPO' | 'RBI';

export function ExitScenarioSimulator({
  lpPrincipal,
  founderPct,
  currentValuation,
  currentArr,
}: {
  lpPrincipal: string;
  founderPct: number;
  currentValuation: string;
  currentArr: string;
}) {
  const [scenario, setScenario] = useState<Scenario>('M&A');
  const [exitPrice, setExitPrice] = useState(Number(currentValuation) * 3);

  const lpBig = BigInt(lpPrincipal);
  const arrBig = BigInt(currentArr);
  const exit = BigInt(exitPrice);
  const lpCap = BigInt(Math.round(Number(lpBig) * 1.5));

  // 워터폴 산출
  const step1 = exit > lpBig ? lpBig : exit;
  const after1 = exit - step1;
  const rbiAddl = lpCap - lpBig;
  const step2 = after1 > rbiAddl ? rbiAddl : after1;
  const after2 = after1 - step2;
  const step3 = BigInt(Math.round(Number(after2) * 0.2));
  const step4 = after2 - step3;
  const founderNet = BigInt(Math.round((Number(step4) * founderPct) / 100));

  // 시나리오 비교: 같은 exit price 기준 창업자 net 추정
  const comparisons: Record<Scenario, { label: string; founderNet: bigint; note: string }> = {
    'M&A': {
      label: 'M&A 매각',
      founderNet,
      note: '청산우선 1x + RBI cap 1.5x 적용',
    },
    IPO: {
      label: 'IPO + lock-up',
      founderNet: BigInt(Math.round(Number(founderNet) * 0.8)),
      note: 'lock-up 12개월 + 분기 매도 제한',
    },
    RBI: {
      label: 'RBI 만기 (청산)',
      founderNet: BigInt(Math.round(Number(lpCap) * (founderPct / 100) * 0.4)),
      note: '매출 누적 분배 + 잔여 자산 청산',
    },
  };
  const maxFounderNet = Math.max(...Object.values(comparisons).map((c) => Number(c.founderNet)));

  return (
    <>
      <div className="mt-6 flex items-center gap-2">
        {(['M&A', 'IPO', 'RBI'] as Scenario[]).map((s) => (
          <Button
            key={s}
            variant={scenario === s ? 'primary' : 'ghost'}
            size="md"
            onClick={() => setScenario(s)}
          >
            {s === 'M&A' ? '매각 (M&A)' : s === 'IPO' ? 'IPO' : 'RBI 만기 (청산)'}
          </Button>
        ))}
      </div>

      <Card className="mt-4 p-6">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">{comparisons[scenario].label}</div>
        <div className="flex items-baseline gap-3">
          <span className="mono text-[28px] font-bold">{fmtShortWon(exit)}</span>
          <span className="t-caption text-[var(--ink-subtle)]">{scenario === 'IPO' ? '시가총액' : '매각가'}</span>
        </div>
        <input
          type="range"
          min={Number(lpPrincipal) * 0.5 || 1_000_000_000}
          max={100_000_000_000}
          step={1_000_000_000}
          value={exitPrice}
          onChange={(e) => setExitPrice(parseInt(e.target.value))}
          className="w-full accent-[var(--success)] mt-3"
        />
        <div className="flex justify-between t-caption text-[var(--ink-tertiary)] mono mt-1.5">
          <span>최소</span>
          <span>10억 ~ 1,000억</span>
        </div>

        {scenario === 'IPO' && (
          <div className="mt-4 rounded-lg border border-[var(--warning)] bg-[rgba(245,159,0,0.06)] p-3 text-[12px] text-[var(--warning)]">
            ⚠ Lock-up 12개월 — 상장 직후 매도 불가. 분기 25%씩 매도 가능
          </div>
        )}
        {scenario === 'RBI' && (
          <div className="mt-4 rounded-lg border border-[var(--gp-trust)] bg-[rgba(139,92,246,0.06)] p-3 text-[12px] text-[var(--gp-trust)]">
            ◎ RBI 만기 — 매출 누적 분배가 우선, 잔여 자산은 청산 후 비례 분배
          </div>
        )}

        <hr className="hr my-5" />

        <div className="space-y-2">
          <WaterfallBar
            label="① LP 원금 회수"
            amount={step1}
            total={exit}
            color="var(--gp-trust)"
            note="청산우선 1x"
          />
          <WaterfallBar
            label="② RBI cap (1.5x)"
            amount={step2}
            total={exit}
            color="var(--try-amber)"
            note="LP × 1.5까지 추가"
          />
          <WaterfallBar
            label="③ GP carry (20%)"
            amount={step3}
            total={exit}
            color="var(--success)"
            note="hurdle 초과수익"
          />
          <WaterfallBar
            label="④ 창업자 + 보통주 잔여"
            amount={step4}
            total={exit}
            color="var(--primary)"
            note={`창업자 ${founderPct}% 비례 추정`}
            highlight
          />
        </div>

        <div className="mt-5 rounded-lg border border-[var(--try-amber)] bg-[rgba(255,184,0,0.06)] p-4">
          <div className="flex items-baseline gap-3">
            <Pill tone="amber" dot>
              창업자 net
            </Pill>
            <span className="t-caption text-[var(--ink-subtle)]">{comparisons[scenario].note}</span>
            <div className="flex-1" />
            <span className="mono text-[26px] font-bold text-[var(--try-amber)]">
              {fmtShortWon(comparisons[scenario].founderNet)}
            </span>
          </div>
        </div>
      </Card>

      {/* 시나리오 비교 */}
      <Card className="mt-5 p-6">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">3 시나리오 비교 (창업자 net)</div>
        <div className="space-y-3">
          {(Object.keys(comparisons) as Scenario[]).map((k) => {
            const c = comparisons[k];
            const pct = maxFounderNet > 0 ? (Number(c.founderNet) / maxFounderNet) * 100 : 0;
            const color = k === scenario ? 'var(--try-amber)' : 'var(--gp-trust)';
            return (
              <div key={k}>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className={`text-[13px] ${k === scenario ? 'font-semibold' : 'font-medium'}`}>
                    {c.label}
                  </span>
                  <div className="flex-1" />
                  <span className="mono text-[14px] font-medium" style={{ color }}>
                    {fmtShortWon(c.founderNet)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-3)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="t-caption text-[var(--ink-tertiary)] mt-4 leading-relaxed">
          같은 매각가 기준. M&A는 즉시 cash, IPO는 lock-up·시가 변동, RBI는 만기 분배 누적.
        </p>
      </Card>
    </>
  );
}
