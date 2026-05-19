/**
 * Finance drivers — 모두 순수 함수 호출. DB seed 없음, 결정성·경계값 위주.
 *
 * 다루는 모듈:
 *   - computeWaterfall    EXIT 분배 (LP 원금/RBI cap/GP carry/LP 추가)
 *   - computeMetrics      포트폴리오 NAV/MOIC/DPI/RVPI/TVPI/IRR
 *   - estimateNav         경과년수 기반 가치 추정
 *   - xirr                현금흐름 → annualized IRR
 *   - simulator/calc      LP 시뮬레이터 (환급·분기·시나리오·RBI cap)
 */
import type { Driver } from '../../core/types';
import {
  computeWaterfall,
  type WaterfallResult,
} from '../../../../src/app/admin/exit/_lib/waterfall';
import {
  computeMetrics,
  estimateNav,
  xirr,
  type CashflowPoint,
} from '../../../../src/lib/finance/metrics';
import {
  computeRefund,
  computeTotalDistribution,
  computeScenarioReturn,
  computeCappedDistribution,
  computeDispersionReduction,
} from '../../../../src/app/investor/simulator/_lib/calc';

// --- Waterfall ---------------------------------------------------------------

export const waterfall: Driver<{
  saleAmount: number;
  raised: number;
  rbiCapMultiple: number;
  carryRate: number;
}> = async (_ctx, p) => {
  const r: WaterfallResult = computeWaterfall(p.saleAmount, p.raised, p.rbiCapMultiple, p.carryRate);
  // tier color/caption은 비교 불필요 — 핵심 수치만 반환
  return {
    saleAmount: r.saleAmount,
    raised: r.raised,
    rbiCap: r.rbiCap,
    carryRate: r.carryRate,
    totalCheck: Math.round(r.totalCheck),
    totalLp: Math.round(r.totalLp),
    totalGp: Math.round(r.totalGp),
    lpPrincipal: Math.round(r.tiers.find((t) => t.id === 'LP_PRINCIPAL')?.amount ?? 0),
    rbi: Math.round(r.tiers.find((t) => t.id === 'RBI_CAP')?.amount ?? 0),
    gpCarry: Math.round(r.tiers.find((t) => t.id === 'GP_CARRY')?.amount ?? 0),
    lpExtra: Math.round(r.tiers.find((t) => t.id === 'LP_EXTRA')?.amount ?? 0),
  };
};

// --- Metrics -----------------------------------------------------------------

export const metrics: Driver<{
  commitKrw: number;
  paidKrw: number;
  fundedAtIso: string | null;
  distributions: Array<{ paidAtIso: string; amount: number }>;
  navOverride?: number;
  asOfIso?: string;
}> = async (_ctx, p) => {
  const m = computeMetrics({
    commitKrw: p.commitKrw,
    paidKrw: p.paidKrw,
    fundedAt: p.fundedAtIso ? new Date(p.fundedAtIso) : null,
    distributions: p.distributions.map((d) => ({ paidAt: new Date(d.paidAtIso), amount: d.amount })),
    navOverride: p.navOverride,
    asOf: p.asOfIso ? new Date(p.asOfIso) : undefined,
  });
  // 3-자리 반올림 — 부동소수 오차 흡수
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  return {
    commitKrw: m.commitKrw,
    paidKrw: m.paidKrw,
    distKrw: m.distKrw,
    navKrw: Math.round(m.navKrw),
    moic: r3(m.moic),
    dpi: r3(m.dpi),
    rvpi: r3(m.rvpi),
    tvpi: r3(m.tvpi),
    irr: r3(m.irr),
  };
};

export const nav: Driver<{
  paidKrw: number;
  distKrw: number;
  fundedAtIso: string | null;
  asOfIso?: string;
}> = async (_ctx, p) => {
  const v = estimateNav(
    p.paidKrw,
    p.distKrw,
    p.fundedAtIso ? new Date(p.fundedAtIso) : null,
    p.asOfIso ? new Date(p.asOfIso) : undefined,
  );
  return { nav: Math.round(v) };
};

export const computeXirr: Driver<{ flows: Array<{ dateIso: string; amount: number }> }> =
  async (_ctx, p) => {
    const flows: CashflowPoint[] = p.flows.map((f) => ({ date: new Date(f.dateIso), amount: f.amount }));
    const r = xirr(flows);
    return { irr: Number.isFinite(r) ? Math.round(r * 1000) / 1000 : null };
  };

// --- Simulator --------------------------------------------------------------

export const refund: Driver<{ commit: number; taxRatePct: number }> = async (_ctx, p) => {
  return { refund: Math.round(computeRefund(p.commit, p.taxRatePct)) };
};

export const totalDistribution: Driver<{ commit: number }> = async (_ctx, p) => {
  return { total: Math.round(computeTotalDistribution(p.commit)) };
};

export const scenarioReturn: Driver<{ commit: number; mult: number }> = async (_ctx, p) => {
  return { ret: Math.round(computeScenarioReturn(p.commit, p.mult)) };
};

export const cappedDistribution: Driver<{ commit: number; capMult: number }> = async (_ctx, p) => {
  const r = computeCappedDistribution(p.commit, p.capMult);
  return {
    capped: Math.round(r.capped),
    capReachedQuarter: r.capReachedQuarter,
    isCap: r.isCap,
  };
};

export const dispersionReduction: Driver<{ n: number }> = async (_ctx, p) => {
  return { reduction: Math.round(computeDispersionReduction(p.n) * 1000) / 1000 };
};

export const drivers = {
  waterfall,
  metrics,
  'estimate-nav': nav,
  xirr: computeXirr,
  'sim-refund': refund,
  'sim-total-distribution': totalDistribution,
  'sim-scenario-return': scenarioReturn,
  'sim-capped-distribution': cappedDistribution,
  'sim-dispersion-reduction': dispersionReduction,
};
