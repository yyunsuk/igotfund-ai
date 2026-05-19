'use client';

import { useEffect, useMemo, useReducer } from 'react';
import * as RadixSlider from '@radix-ui/react-slider';
import { useRouter, usePathname } from 'next/navigation';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { fmtShortWon, fmtPctSimple } from '@/lib/formatters';
import {
  SCENARIOS,
  TAX_RATES,
  computeRefund,
  computeQuarterly,
  computeTotalDistribution,
  computeScenarioReturn,
  computeAfterTaxIrr,
  computeDomainSlices,
  computeCappedDistribution,
  computeCashflowTimeline,
  computeDealOutcomes,
  effectiveMultiple,
  type ScenarioSpec,
  type SimulatorState,
  stateToSearchParams,
} from '../_lib/calc';
import { CashflowTimeline } from './CashflowTimeline';
import { DealOutcomeGrid } from './DealOutcomeGrid';
import { DomainDonut } from './DomainDonut';

interface FundOpt {
  id: string;
  slug: string;
  name: string;
  domain: string;
  minCheck: number;
  maxCheck: number;
  durationMonths: number;
  rbiCapMultiple: number;
}

interface Props {
  funds: FundOpt[];
  activeFundSlug: string;
  existingDomains: { domain: string; amount: number }[];
  initial: SimulatorState;
}

type SimAction =
  | { type: 'DRAG_COMMIT'; value: number }
  | { type: 'COMMIT_COMMIT'; value: number }
  | { type: 'DRAG_TAX'; value: number }
  | { type: 'COMMIT_TAX'; value: number }
  | { type: 'SET_SCENARIO'; value: ScenarioSpec['id'] };

interface SimReducerState extends SimulatorState {
  dirtyUrl: number;
}

function simReducer(s: SimReducerState, a: SimAction): SimReducerState {
  switch (a.type) {
    case 'DRAG_COMMIT':
      return { ...s, commit: a.value };
    case 'COMMIT_COMMIT':
      return { ...s, commit: a.value, dirtyUrl: s.dirtyUrl + 1 };
    case 'DRAG_TAX':
      return { ...s, tax: a.value };
    case 'COMMIT_TAX':
      return { ...s, tax: a.value, dirtyUrl: s.dirtyUrl + 1 };
    case 'SET_SCENARIO':
      return { ...s, scenarioId: a.value, dirtyUrl: s.dirtyUrl + 1 };
  }
}

export function SimulatorView({ funds, activeFundSlug, existingDomains, initial }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const fund = funds.find((f) => f.slug === activeFundSlug) ?? funds[0];
  const [state, dispatch] = useReducer(simReducer, initial, (init) => ({
    commit: Math.max(fund.minCheck, Math.min(fund.maxCheck, init.commit)),
    tax: init.tax,
    scenarioId: init.scenarioId,
    dirtyUrl: 0,
  }));
  const { commit, tax, scenarioId } = state;
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;

  useEffect(() => {
    if (state.dirtyUrl === 0) return;
    const sp = stateToSearchParams({ commit, tax, scenarioId });
    sp.set('fund', fund.slug);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    // depend on dirtyUrl + fund.slug only — values are read inline
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.dirtyUrl, fund.slug]);

  const refund = computeRefund(commit, tax);
  const quarterly = computeQuarterly(commit);
  const totalDist = computeTotalDistribution(commit);
  const exitReturn = computeScenarioReturn(commit, scenario.mult);
  const irr = computeAfterTaxIrr(scenario.irr);
  const totalCash = exitReturn + refund;
  const fundWeight = commit / (commit + existingDomains.reduce((a, b) => a + b.amount, 0) + 1);
  const slices = useMemo(
    () => computeDomainSlices(fund.domain, fundWeight, existingDomains),
    [fund.domain, fundWeight, existingDomains],
  );

  // RBI cap & cashflow
  const cap = useMemo(
    () => computeCappedDistribution(commit, fund.rbiCapMultiple),
    [commit, fund.rbiCapMultiple],
  );
  const cashflow = useMemo(
    () => computeCashflowTimeline(commit, tax, scenario, fund.rbiCapMultiple),
    [commit, tax, scenario, fund.rbiCapMultiple],
  );

  const dispersion = 8 + Math.round((Math.min(commit, fund.maxCheck) / fund.maxCheck) * 7);
  const outcomes = useMemo(
    () => computeDealOutcomes(scenario.id, dispersion, Math.round(commit / 1_000_000)),
    [scenario.id, dispersion, commit],
  );
  const effMult = effectiveMultiple(outcomes);

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        {/* fund selector */}
        <Card className="p-5">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">시뮬레이션 대상 펀드</div>
          <div className="flex flex-wrap gap-2">
            {funds.map((f) => (
              <button
                key={f.id}
                onClick={() => router.push(`?fund=${f.slug}`)}
                className={`px-3 py-1.5 rounded-md text-[13px] border transition-colors ${
                  f.slug === fund.slug
                    ? 'bg-[var(--surface-3)] text-[var(--ink)] border-[var(--primary-focus)]'
                    : 'bg-[var(--surface-1)] text-[var(--ink-subtle)] border-[var(--hairline)]'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
        </Card>

        {/* sliders */}
        <Card className="p-6 space-y-7">
          <SliderRow
            label="약정액"
            value={fmtShortWon(commit)}
            min={fund.minCheck}
            max={fund.maxCheck}
            step={Math.max(1_000_000, Math.round(fund.minCheck / 10))}
            current={commit}
            onChange={(v) => dispatch({ type: 'DRAG_COMMIT', value: v })}
            onCommit={(v) => dispatch({ type: 'COMMIT_COMMIT', value: v })}
            footer={`${fmtShortWon(fund.minCheck)} ~ ${fmtShortWon(fund.maxCheck)}`}
          />
          <SliderRow
            label="한계 세율"
            value={`${tax}%`}
            min={20}
            max={49.5}
            step={0.5}
            current={tax}
            onChange={(v) => dispatch({ type: 'DRAG_TAX', value: v })}
            onCommit={(v) => dispatch({ type: 'COMMIT_TAX', value: v })}
            footer={`${TAX_RATES.join(' / ')}% 구간`}
          />
          <div>
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">EXIT 시나리오</div>
            <div className="grid grid-cols-4 gap-2">
              {SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => dispatch({ type: 'SET_SCENARIO', value: s.id })}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    s.id === scenarioId
                      ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.1)]'
                      : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]'
                  }`}
                >
                  <div className="t-eyebrow text-[var(--ink-subtle)]">{s.label}</div>
                  <div className="mono text-[18px] font-semibold mt-1">{s.mult.toFixed(1)}x</div>
                  <div className="t-caption mt-1 line-clamp-2">{s.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* cashflow timeline */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">4년 현금흐름 타임라인</div>
              <div className="t-caption text-[var(--ink-subtle)] mt-0.5">
                Y0 출자 → Y1 환급 → Q1~Q8 RBI 분배 → Y4 EXIT
              </div>
            </div>
            <div className="flex-1" />
            {cap.isCap && (
              <Pill tone="amber" dot>
                Q{cap.capReachedQuarter} RBI 1.5x cap 도달
              </Pill>
            )}
          </div>
          <CashflowTimeline points={cashflow} commit={commit} />
        </Card>

        {/* deal outcome grid */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">분산투자 시나리오</div>
              <div className="t-caption text-[var(--ink-subtle)] mt-0.5">
                {scenario.label} · {dispersion}개 매물 분산 → 실효 {effMult.toFixed(2)}x
              </div>
            </div>
            <div className="flex-1" />
            <Pill tone="lavender">σ −{Math.round((1 - 1 / Math.sqrt(dispersion)) * 100)}%</Pill>
          </div>
          <DealOutcomeGrid outcomes={outcomes} commit={commit} />
        </Card>

        {/* scenario comparison */}
        <Card className="p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">시나리오 비교</div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[var(--hairline)]">
                <th className="text-left py-2 t-eyebrow text-[var(--ink-tertiary)]">시나리오</th>
                <th className="text-right py-2 t-eyebrow text-[var(--ink-tertiary)]">EXIT 회수</th>
                <th className="text-right py-2 t-eyebrow text-[var(--ink-tertiary)]">세후 IRR</th>
                <th className="text-right py-2 t-eyebrow text-[var(--ink-tertiary)]">총 현금흐름</th>
              </tr>
            </thead>
            <tbody>
              {SCENARIOS.map((s) => {
                const ret = computeScenarioReturn(commit, s.mult);
                return (
                  <tr
                    key={s.id}
                    className={`border-b border-[var(--hairline)] ${
                      s.id === scenarioId ? 'bg-[rgba(94,106,210,0.05)]' : ''
                    }`}
                  >
                    <td className="py-2.5">
                      <span className="font-medium">{s.label}</span>
                      <span className="ml-2 text-[var(--ink-subtle)]">{s.subtitle}</span>
                    </td>
                    <td className="py-2.5 text-right mono">{fmtShortWon(ret)}</td>
                    <td className="py-2.5 text-right mono text-[var(--primary)]">
                      {fmtPctSimple(s.irr * 100)}
                    </td>
                    <td className="py-2.5 text-right mono">{fmtShortWon(ret + refund)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="t-caption text-[var(--ink-tertiary)] mt-3 leading-relaxed">
            * 세후 IRR은 3년 보유 시 양도세 비과세 가정. Y1 환급은 보너스 가산.
            8~15개 매물 분산 평균 가정.
          </p>
        </Card>

      </div>

      {/* right rail — hero numbers */}
      <aside className="space-y-4 lg:sticky lg:top-6 self-start">
        <Card className="p-6">
          <div className="t-eyebrow text-[var(--primary)] mb-2">Y1 즉시 환급</div>
          <div className="t-display-md mono text-[var(--primary)]">
            <AnimatedNumber value={refund} format="shortWon" />
          </div>
          <div className="t-caption text-[var(--ink-subtle)] mt-1">
            5월 종합소득세 신고 시 자동 차감
          </div>
        </Card>

        <Card className="p-6">
          <div className="t-eyebrow text-[var(--ink-subtle)] mb-2">{scenario.label} 시나리오</div>
          <Row k="EXIT 회수" v={fmtShortWon(exitReturn)} />
          <Row k="누계 RBI 분배" v={fmtShortWon(totalDist)} mono />
          <Row k="세후 IRR" v={fmtPctSimple(irr * 100)} accent />
          <hr className="hr my-4" />
          <Row k="총 현금흐름" v={fmtShortWon(totalCash)} bold />
          <Row k="net (− 약정)" v={fmtShortWon(totalCash - commit)} bold />
        </Card>

        <Card className="p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">도메인 분산</div>
          <DomainDonut slices={slices} />
        </Card>

        <Card className="p-5">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">RBI 1.5x cap</div>
          <div className="mono text-[16px] font-semibold text-[var(--ink)]">
            {fmtShortWon(commit * fund.rbiCapMultiple)}
          </div>
          <div className="t-caption text-[var(--ink-subtle)] mt-1.5">
            RBI 분배 누계 상한 (commit × {fund.rbiCapMultiple}x)
          </div>
          <div className="mt-3">
            <div className="mb-1.5 flex items-baseline justify-between text-[11px]">
              <span className="t-caption text-[var(--ink-subtle)]">현재 누계</span>
              <span className="mono text-[var(--ink-muted)]">
                {fmtShortWon(cap.capped)} ({Math.round((cap.capped / (commit * fund.rbiCapMultiple)) * 100)}%)
              </span>
            </div>
            <ProgressBar
              value={(cap.capped / (commit * fund.rbiCapMultiple)) * 100}
              tone={cap.isCap ? 'amber' : 'primary-trust'}
            />
            {cap.isCap && cap.capReachedQuarter != null && (
              <div className="mt-2 t-caption text-[var(--try-amber)]">
                ⛯ Q{cap.capReachedQuarter}에서 cap 도달 — 이후 분배 = EXIT 잔여로 이전
              </div>
            )}
          </div>
        </Card>

        <Button variant="primary" size="lg" className="w-full justify-center">
          이 시나리오로 약정 시작 →
        </Button>
        <Button variant="secondary" size="sm" className="w-full justify-center">
          시나리오 저장 (URL 복사)
        </Button>
      </aside>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  current,
  onChange,
  onCommit,
  footer,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  current: number;
  onChange: (v: number) => void;
  onCommit?: (v: number) => void;
  footer: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="t-eyebrow text-[var(--ink-subtle)]">{label}</span>
        <span className="mono text-[20px] font-semibold text-[var(--ink)]">{value}</span>
      </div>
      <RadixSlider.Root
        min={min}
        max={max}
        step={step}
        value={[current]}
        onValueChange={(v) => onChange(v[0])}
        onValueCommit={(v) => onCommit?.(v[0])}
        className="relative flex items-center select-none touch-none w-full h-5"
      >
        <RadixSlider.Track className="relative h-1.5 grow rounded-full bg-[var(--surface-2)]">
          <RadixSlider.Range
            className="absolute h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, var(--primary), var(--primary-hover))',
            }}
          />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          className="block h-5 w-5 rounded-full bg-white border-2 shadow-lg cursor-grab active:cursor-grabbing"
          style={{ borderColor: 'var(--primary)' }}
        />
      </RadixSlider.Root>
      <div className="t-caption text-[var(--ink-tertiary)] mt-1.5">{footer}</div>
    </div>
  );
}

function Row({
  k,
  v,
  accent,
  bold,
  mono = true,
}: {
  k: string;
  v: string;
  accent?: boolean;
  bold?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between py-1.5">
      <span className="t-caption text-[var(--ink-subtle)]">{k}</span>
      <span
        className={`text-[14px] ${mono ? 'mono' : ''} ${
          accent ? 'text-[var(--primary)] font-semibold' : 'text-[var(--ink)]'
        } ${bold ? 'font-semibold' : ''}`}
      >
        {v}
      </span>
    </div>
  );
}
