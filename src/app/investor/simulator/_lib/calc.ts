/**
 * P3a — 펀드 시뮬레이터 pure functions
 * 단위테스트 가능한 시그니처. 모든 금액은 KRW number(원).
 *
 * 공식 출처:
 * - 환급액 모델: 조특법 16조 (3천만 100% / 5천만 70% / 1억 50% / 1억초과 30% 공제)
 *   본 시뮬레이터는 v0.2 handoff 기준 약정액 × 100% × 한계세율 × 1.155(지방세 포함) 모델 채택
 *   (3천만 이하 100% 공제 가정 + 지방세 10% 가산 = 1.155 multiplier)
 * - 시나리오 EXIT multiple: handoff sim에서 가져온 기본 4-tier
 *   Worst 1.5x (RBI cap만) · Base 2.0x · Good 2.5x (★ 2건 5x + 평균) · Best 3.5x
 *   기준 보유기간 4년, 3년 보유 시 양도세 비과세 → 세후=세전
 * - 분기 분배 비율: 8q 누계 ≈ 9.32% of commit (RBI cap 도달 전)
 *
 * 상수는 호출자가 fund props로 override 가능 (rbiCapMultiple 등).
 */

export const TAX_RATES = [25, 35, 40, 45, 49.5] as const;
export type TaxRate = (typeof TAX_RATES)[number];

export const LOCAL_SURCHARGE = 1.155 as const;

export interface ScenarioSpec {
  id: 'worst' | 'base' | 'good' | 'best';
  label: string;
  subtitle: string;
  /** 4년 EXIT 평균 multiple (분산 8~12개 가정) */
  mult: number;
  /** 4년 보유 IRR (세전 = 세후, 3년 비과세) */
  irr: number;
  highlight?: boolean;
}

export const SCENARIOS: readonly ScenarioSpec[] = [
  { id: 'worst', label: 'Worst', subtitle: 'RBI만 회수 (default tier)', mult: 1.5, irr: 0.1067 },
  { id: 'base', label: 'Base', subtitle: '평균 분산 (2x)', mult: 2.0, irr: 0.1892 },
  { id: 'good', label: 'Good', subtitle: '★ 2건 5x + 평균', mult: 2.5, irr: 0.2574, highlight: true },
  { id: 'best', label: 'Best', subtitle: '3건 5x EXIT', mult: 3.5, irr: 0.3697 },
];

/** 분기별 분배 비율 (8 quarter, 누계 ≈ 9.32% of commit) */
export const Q_RATIOS: readonly number[] = [
  0.00713, 0.0143, 0.01733, 0.0204, 0.0218, 0.0224, 0.0232, 0.024,
];

export interface FundConstants {
  /** 최소 약정액 (KRW) */
  minCheck: number;
  /** 최대 약정액 (KRW) */
  maxCheck: number;
  /** RBI cap multiple (예: 1.5x) */
  rbiCapMultiple: number;
  /** 펀드 존속기간 (개월) */
  durationMonths: number;
}

/**
 * Y1 세금 환급액 — 조특법 16조 + 지방세 10% 가산
 * 공식: commit × 100% × (taxRatePct/100) × 1.155
 */
export function computeRefund(commit: number, taxRatePct: number): number {
  return commit * 1.0 * (taxRatePct / 100) * LOCAL_SURCHARGE;
}

/**
 * 분기 분배 (8q, RBI cap 도달 전). 매물별 합산.
 * 회사 평균 매출 성장률 가정으로 commit × Q_RATIOS[i] 산출.
 */
export function computeQuarterly(commit: number): number[] {
  return Q_RATIOS.map((r) => commit * r);
}

/** 8q 누계 분배액 */
export function computeTotalDistribution(commit: number): number {
  return computeQuarterly(commit).reduce((a, b) => a + b, 0);
}

/**
 * 시나리오별 4년 회수액 (분배 + EXIT 합산).
 * mult = 4년차 평균 분배 multiple (commit 기준).
 */
export function computeScenarioReturn(commit: number, mult: number): number {
  return commit * mult;
}

/**
 * 세후 IRR (3년 보유 시 양도세 비과세 → 세후 = 세전).
 * Y1 환급은 별도 가산 보너스이므로 IRR과 분리해 노출.
 */
export function computeAfterTaxIrr(scenarioIrr: number): number {
  return scenarioIrr;
}

/**
 * 분산투자 도메인 비중 (도넛/막대용).
 * 펀드 내부 매물 도메인 분포 + LP 기존 약정 도메인을 간단 합산.
 */
export interface DomainSlice {
  domain: string;
  weight: number;
  color: string;
}

export const DOMAIN_PALETTE: Record<string, string> = {
  'AI Agent': 'var(--primary)',
  'B2B SaaS': 'var(--gp-trust)',
  'Cross-domain': 'var(--try-amber)',
  Vertical: '#7a7fad',
  기타: 'var(--ink-tertiary)',
};

export function computeDomainSlices(
  fundDomain: string,
  fundWeight: number,
  existingDomains: { domain: string; amount: number }[],
): DomainSlice[] {
  const map = new Map<string, number>();
  // 본 펀드를 fundWeight 비중으로
  map.set(fundDomain, (map.get(fundDomain) ?? 0) + fundWeight);
  // 기존 약정 도메인
  const total = existingDomains.reduce((a, b) => a + b.amount, 0);
  if (total > 0) {
    for (const d of existingDomains) {
      map.set(d.domain, (map.get(d.domain) ?? 0) + (d.amount / total) * (1 - fundWeight));
    }
  }
  // normalize
  const sum = Array.from(map.values()).reduce((a, b) => a + b, 0) || 1;
  return Array.from(map.entries())
    .map(([domain, w]) => ({
      domain,
      weight: w / sum,
      color: DOMAIN_PALETTE[domain] ?? DOMAIN_PALETTE['기타'],
    }))
    .sort((a, b) => b.weight - a.weight);
}

/**
 * 분산 정도 (개수 기반). 8~15개 분산 가정 → σ 감소 시각화.
 * 1개 매물 σ를 100%로 두고, n개 분산은 1/√n.
 */
export function computeDispersionReduction(n: number): number {
  if (n <= 1) return 0;
  return 1 - 1 / Math.sqrt(n);
}

// ────────────────────────────────────────────────────────────────────────────
// RBI cap simulation
// ────────────────────────────────────────────────────────────────────────────

/**
 * RBI cap 도달까지 누계 분배액. cap = commit × capMult.
 * 8q 누계가 cap을 초과하면 cap에서 정지.
 */
export function computeCappedDistribution(
  commit: number,
  capMult: number,
): { capped: number; capReachedQuarter: number | null; isCap: boolean } {
  const cap = commit * capMult;
  let cumulative = 0;
  let capReachedQuarter: number | null = null;
  for (let i = 0; i < Q_RATIOS.length; i++) {
    cumulative += commit * Q_RATIOS[i];
    if (cumulative >= cap && capReachedQuarter === null) {
      capReachedQuarter = i + 1;
      cumulative = cap;
      break;
    }
  }
  return {
    capped: Math.min(cumulative, cap),
    capReachedQuarter,
    isCap: cumulative >= cap,
  };
}

// ────────────────────────────────────────────────────────────────────────────
// Cashflow timeline (월별, Y0~Y4)
// ────────────────────────────────────────────────────────────────────────────

export interface CashflowPoint {
  /** months from Y0 (0 ~ 48) */
  m: number;
  label: string;
  /** 이 시점의 cashflow event amount (음수=출자, 양수=환급/분배/EXIT) */
  flow: number;
  /** 누계 cash on hand */
  cumulative: number;
  /** 카테고리: outflow | refund | distribution | exit */
  kind: 'outflow' | 'refund' | 'distribution' | 'exit';
  /** 짧은 설명 */
  note: string;
}

/**
 * 4년 LP cashflow timeline:
 *  m=0:  -commit (출자)
 *  m=2:  +refund (5월 환급)
 *  m=3,6,9,...,24: 분기 분배 (Q1~Q8, 단 RBI cap 도달 전)
 *  m=48: +exit (시나리오별 multiple × commit, RBI 분배 차감)
 */
export function computeCashflowTimeline(
  commit: number,
  taxRatePct: number,
  scenario: ScenarioSpec,
  capMult: number,
): CashflowPoint[] {
  const refund = computeRefund(commit, taxRatePct);
  const points: CashflowPoint[] = [];

  // Y0 commit
  points.push({
    m: 0,
    label: 'Y0',
    flow: -commit,
    cumulative: -commit,
    kind: 'outflow',
    note: '출자',
  });

  // Y0+2: 환급
  points.push({
    m: 2,
    label: 'M+2',
    flow: refund,
    cumulative: -commit + refund,
    kind: 'refund',
    note: 'Y1 환급',
  });

  let cum = -commit + refund;
  let totalDist = 0;
  const cap = commit * capMult;

  for (let q = 0; q < Q_RATIOS.length; q++) {
    const m = 3 + q * 3; // M3, M6, ..., M24
    let dist = commit * Q_RATIOS[q];
    if (totalDist + dist > cap) {
      dist = Math.max(0, cap - totalDist);
    }
    if (dist <= 0) {
      // capped — push a zero marker so chart shows flatline
      points.push({
        m,
        label: `Q${q + 1}`,
        flow: 0,
        cumulative: cum,
        kind: 'distribution',
        note: 'RBI cap 도달',
      });
      continue;
    }
    totalDist += dist;
    cum += dist;
    points.push({
      m,
      label: `Q${q + 1}`,
      flow: dist,
      cumulative: cum,
      kind: 'distribution',
      note: `분기 분배`,
    });
  }

  // Y4 EXIT — scenario multiple, but subtract the RBI dist already received
  // For simplicity: EXIT lump = max(0, commit * mult - totalDist)
  const exitGross = commit * scenario.mult;
  const exitNet = Math.max(0, exitGross - totalDist);
  cum += exitNet;
  points.push({
    m: 48,
    label: 'Y4',
    flow: exitNet,
    cumulative: cum,
    kind: 'exit',
    note: `${scenario.label} EXIT`,
  });

  return points;
}

// ────────────────────────────────────────────────────────────────────────────
// Per-deal outcome breakdown (n개 매물 분산 가정)
// ────────────────────────────────────────────────────────────────────────────

export interface DealOutcome {
  idx: number;
  multiple: number;
  outcome: 'failed' | 'underwater' | 'rbi_only' | 'ok' | 'good' | 'star';
  weight: number; // 1/n
}

const OUTCOME_DIST: Record<ScenarioSpec['id'], number[]> = {
  // n개 deals 중 outcome 비중. 합=1.
  // [failed, underwater, rbi_only, ok, good, star]
  worst: [0.4, 0.3, 0.2, 0.07, 0.02, 0.01],
  base: [0.25, 0.25, 0.25, 0.15, 0.07, 0.03],
  good: [0.2, 0.2, 0.2, 0.18, 0.13, 0.09],
  best: [0.15, 0.15, 0.15, 0.2, 0.2, 0.15],
};

const OUTCOME_MULT: Record<DealOutcome['outcome'], number> = {
  failed: 0,
  underwater: 0.3,
  rbi_only: 1.0,
  ok: 1.8,
  good: 3.5,
  star: 8.0,
};

export const OUTCOME_LABEL: Record<DealOutcome['outcome'], string> = {
  failed: '0x · 폐업',
  underwater: '0.3x · 부진',
  rbi_only: '1x · RBI만',
  ok: '1.8x · 성장',
  good: '3.5x · 호조',
  star: '8x ★ EXIT',
};

export const OUTCOME_COLOR: Record<DealOutcome['outcome'], string> = {
  failed: 'var(--danger)',
  underwater: '#a16949',
  rbi_only: 'var(--ink-tertiary)',
  ok: 'var(--ink-muted)',
  good: 'var(--gp-trust)',
  star: 'var(--try-amber)',
};

/**
 * n개 매물의 결정론적 outcome 분포.
 * 시나리오별 fixed bucket distribution을 따른다.
 * idx-stable: scenarioId+seed 기반.
 */
export function computeDealOutcomes(
  scenarioId: ScenarioSpec['id'],
  n: number,
  seed = 0,
): DealOutcome[] {
  const dist = OUTCOME_DIST[scenarioId];
  const buckets: DealOutcome['outcome'][] = [
    'failed',
    'underwater',
    'rbi_only',
    'ok',
    'good',
    'star',
  ];
  // round counts to integers, guarantee sum = n
  const raw = dist.map((p) => Math.floor(p * n));
  let sum = raw.reduce((a, b) => a + b, 0);
  while (sum < n) {
    // distribute remainder by largest fractional residual
    const residuals = dist.map((p, i) => ({ i, r: p * n - raw[i] }));
    residuals.sort((a, b) => b.r - a.r);
    raw[residuals[0].i] += 1;
    sum += 1;
  }
  // expand buckets, then deterministic shuffle by seed
  const flat: DealOutcome['outcome'][] = [];
  for (let i = 0; i < buckets.length; i++) {
    for (let j = 0; j < raw[i]; j++) flat.push(buckets[i]);
  }
  // Fisher-Yates with seeded RNG
  const rng = mulberry32(seed + n * 31 + scenarioId.length);
  for (let i = flat.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [flat[i], flat[j]] = [flat[j], flat[i]];
  }
  return flat.map((o, idx) => ({
    idx,
    multiple: OUTCOME_MULT[o],
    outcome: o,
    weight: 1 / n,
  }));
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 매물별 multiple의 가중평균 (분산 결과의 실효 multiple) */
export function effectiveMultiple(outcomes: DealOutcome[]): number {
  if (outcomes.length === 0) return 0;
  const sum = outcomes.reduce((a, b) => a + b.multiple, 0);
  return sum / outcomes.length;
}

/**
 * URL 직렬화용 — 슬라이더 상태를 search params 형태로 반환.
 */
export interface SimulatorState {
  commit: number;
  tax: number;
  scenarioId: ScenarioSpec['id'];
}

export function stateToSearchParams(state: SimulatorState): URLSearchParams {
  const sp = new URLSearchParams();
  sp.set('c', String(state.commit));
  sp.set('t', String(state.tax));
  sp.set('s', state.scenarioId);
  return sp;
}

export function searchParamsToState(
  sp: URLSearchParams | Record<string, string | string[] | undefined>,
  defaults: SimulatorState,
): SimulatorState {
  const get = (k: string): string | undefined => {
    if (sp instanceof URLSearchParams) return sp.get(k) ?? undefined;
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const c = Number(get('c'));
  const t = Number(get('t'));
  const s = get('s');
  return {
    commit: Number.isFinite(c) && c > 0 ? c : defaults.commit,
    tax: Number.isFinite(t) && t > 0 ? t : defaults.tax,
    scenarioId:
      s === 'worst' || s === 'base' || s === 'good' || s === 'best' ? s : defaults.scenarioId,
  };
}
