'use client';

// IRR 슬라이더 → carry pool 실시간. GP 본인 vs Co-GP 분배 (mock 80/20).

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { fmtShortWon } from '@/lib/formatters';

interface FundRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  raisedAmount: string;
  durationYears: number;
  mgmtAccrued: string;
  mgmtRemaining: string;
}

export function CarrySimulator({
  funds,
  carryAtIrr,
}: {
  funds: FundRow[];
  carryAtIrr: { [fundId: string]: { [irrPct: string]: string } };
}) {
  const [irr, setIrr] = useState(15);
  const [coGpRatio, setCoGpRatio] = useState(0); // 0 = 단독 GP

  const tableIrrs = [10, 15, 20, 25];

  function carryFor(fundId: string, irrPct: number): bigint {
    const v = carryAtIrr[fundId]?.[String(irrPct)];
    return v ? BigInt(v) : BigInt(0);
  }

  const totalCarry = funds.reduce((acc, f) => acc + carryFor(f.id, irr), BigInt(0));
  const gpShare = BigInt(Math.round(Number(totalCarry) * (1 - coGpRatio / 100)));
  const coShare = totalCarry - gpShare;

  return (
    <>
      <Card className="p-6 mt-5">
        <div className="flex items-baseline gap-3 mb-4">
          <div className="t-eyebrow text-[var(--ink-tertiary)]">가상 IRR 시나리오</div>
          <div className="flex-1" />
          <span className="mono text-[28px] font-bold text-[var(--gp-trust)]">{irr}%</span>
        </div>

        <input
          type="range"
          min={5}
          max={30}
          step={1}
          value={irr}
          onChange={(e) => setIrr(parseInt(e.target.value))}
          className="w-full accent-[var(--gp-trust)]"
        />
        <div className="flex justify-between t-caption text-[var(--ink-tertiary)] mono mt-1.5">
          <span>5%</span>
          <span>30%</span>
        </div>

        <hr className="hr my-5" />

        <div className="mb-3 flex items-baseline gap-3">
          <div className="t-eyebrow text-[var(--ink-tertiary)]">Co-GP 분배 비율</div>
          <div className="flex-1" />
          <span className="mono text-[18px] text-[var(--ink)]">
            본인 {100 - coGpRatio}% / Co-GP {coGpRatio}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={50}
          step={5}
          value={coGpRatio}
          onChange={(e) => setCoGpRatio(parseInt(e.target.value))}
          className="w-full accent-[var(--gp-trust)]"
        />

        <hr className="hr my-5" />

        <div className="grid grid-cols-3 gap-3">
          <Stat label="Carry Pool 총합" value={fmtShortWon(totalCarry)} />
          <Stat label="GP 본인 몫" value={fmtShortWon(gpShare)} highlight />
          <Stat label="Co-GP 몫" value={fmtShortWon(coShare)} />
        </div>
        <p className="t-caption text-[var(--ink-tertiary)] mt-3 leading-relaxed">
          Hurdle 8% 우선수익 후 초과수익의 20%를 GP carry. 펀드 만기 시점 산출 기준.
        </p>
      </Card>

      <Card className="mt-5 overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--hairline)]">
          <div className="t-eyebrow text-[var(--ink-tertiary)]">CARRY MATRIX</div>
          <h2 className="t-card-title mt-1">IRR 시나리오별 펀드 carry</h2>
        </div>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-[var(--canvas)]">
              <th className="text-left py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">펀드</th>
              <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">결성액</th>
              <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">관리보수 누적</th>
              {tableIrrs.map((p) => (
                <th
                  key={p}
                  className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] mono"
                >
                  IRR {p}%
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {funds.map((f) => (
              <tr key={f.id} className="border-t border-[var(--hairline)]">
                <td className="py-3 px-6">
                  <div className="text-[var(--ink)] font-medium">{f.name}</div>
                  <div className="t-caption text-[var(--ink-subtle)] mt-0.5">
                    {f.status} · {f.durationYears}년 존속
                  </div>
                </td>
                <td className="py-3 px-3 mono text-right">{fmtShortWon(BigInt(f.raisedAmount))}</td>
                <td className="py-3 px-3 mono text-right text-[var(--ink-subtle)]">
                  {fmtShortWon(BigInt(f.mgmtAccrued))}
                </td>
                {tableIrrs.map((p) => (
                  <td
                    key={p}
                    className={`py-3 px-3 mono text-right ${
                      p === irr ? 'text-[var(--gp-trust)] font-semibold bg-[rgba(139,92,246,0.04)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {fmtShortWon(carryFor(f.id, p))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-[var(--hairline-strong)] bg-[var(--surface-1)]">
              <td colSpan={3} className="py-3 px-6 t-eyebrow text-[var(--ink-tertiary)]">
                합계
              </td>
              {tableIrrs.map((p) => (
                <td key={p} className="py-3 px-3 mono text-right font-semibold text-[var(--ink)]">
                  {fmtShortWon(funds.reduce((acc, f) => acc + carryFor(f.id, p), BigInt(0)))}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </Card>
    </>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div
        className={`mono text-[20px] font-semibold mt-1 ${
          highlight ? 'text-[var(--gp-trust)]' : 'text-[var(--ink)]'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
