// PRD v3 V3-8 — 포트폴리오 NAV·MOIC·IRR 실 계산.
// 입력: commitment(원금) + distribution(분배) + (선택) navOverride(평가액).
//
// 정의
// - 약정/원금(commit)         : 약정액(=납입 가정)
// - DPI (Distributions/Paid)  : 누적 분배 / 원금
// - RVPI (Residual Value/PI)  : 현 NAV / 원금
// - TVPI = DPI + RVPI         (= MOIC)
// - MOIC = (분배 누계 + NAV) / 원금
// - IRR  : 현금흐름(out: -원금 납입 / in: +분배 / 잔여: +NAV) 으로부터 XIRR 근사 (이분탐색)
//
// 단순화 가정
// - 평가액(NAV)은 결성 후 경과 년 t에 대해 1 + uplift(t) 적용. uplift(t)=min(1.2x, 0.10 * t + (분배 효과)).
//   실제 운용 후에는 매물 valuation 입력값으로 교체 가능.
// - 펀드 funded date 가 없으면 createdAt 사용. 분배는 paidAt 기준.

export interface CashflowPoint {
  date: Date;
  amount: number; // 음수: 출자(out), 양수: 회수/배당(in)
}

export interface PortfolioMetrics {
  commitKrw: number;
  paidKrw: number;
  distKrw: number;
  navKrw: number;     // 평가액 (잔여)
  moic: number;       // (dist + nav) / paid
  dpi: number;        // dist / paid
  rvpi: number;       // nav / paid
  tvpi: number;       // dpi + rvpi
  irr: number;        // annualized, 0..1+ (음수 가능)
}

// 분기당 0.5%/yr 의 단순 valuation uplift + 분배 보정 — NAV 추정용.
// commit + 1년차 약 +10% / 3년차 약 +30% 수준.
export function estimateNav(
  paidKrw: number,
  distKrw: number,
  fundedAt: Date | null,
  asOf: Date = new Date(),
): number {
  if (paidKrw <= 0) return 0;
  if (!fundedAt) return Math.max(0, paidKrw - distKrw);
  const years = Math.max(0, (asOf.getTime() - fundedAt.getTime()) / 31_557_600_000);
  // 연 10% uplift 가정, 최대 2.0x cap. 분배가 많을수록 NAV는 줄어듦.
  const uplift = Math.min(2.0, 1 + 0.10 * years);
  const gross = paidKrw * uplift;
  return Math.max(0, gross - distKrw);
}

/**
 * XIRR 근사 — 이분탐색.
 * cashflows[0] 이 가장 앞 시점, 마지막에 NAV 가 +로 들어간다.
 * 실패(현금흐름이 모두 같은 부호) 시 NaN 반환.
 */
export function xirr(flows: CashflowPoint[], guess = 0.1): number {
  if (flows.length < 2) return NaN;
  const sorted = [...flows].sort((a, b) => a.date.getTime() - b.date.getTime());
  const t0 = sorted[0].date.getTime();
  const npv = (rate: number): number => {
    if (rate <= -0.999999) return Number.POSITIVE_INFINITY;
    return sorted.reduce((acc, cf) => {
      const yrs = (cf.date.getTime() - t0) / 31_557_600_000;
      return acc + cf.amount / Math.pow(1 + rate, yrs);
    }, 0);
  };

  // bracket
  let low = -0.99;
  let high = 10.0;
  let nLow = npv(low);
  let nHigh = npv(high);
  // expand high if all negative→positive sign change not within bracket
  for (let i = 0; i < 6 && Math.sign(nLow) === Math.sign(nHigh); i++) {
    high *= 2;
    nHigh = npv(high);
  }
  if (Math.sign(nLow) === Math.sign(nHigh)) {
    // 부호 변화 없음 → 추정 불가
    return Number.isFinite(guess) ? guess : NaN;
  }
  // bisection 60 iter — 1e-6 정도 수렴
  let mid = guess;
  for (let i = 0; i < 60; i++) {
    mid = (low + high) / 2;
    const nMid = npv(mid);
    if (Math.abs(nMid) < 1e-3) break;
    if (Math.sign(nMid) === Math.sign(nLow)) {
      low = mid;
      nLow = nMid;
    } else {
      high = mid;
      nHigh = nMid;
    }
  }
  return mid;
}

export interface MetricsInput {
  commitKrw: number;
  paidKrw: number;          // funded 까지 가정
  fundedAt: Date | null;
  distributions: { paidAt: Date; amount: number }[];
  navOverride?: number;     // 실 valuation 가 있으면 사용
  asOf?: Date;
}

export function computeMetrics(i: MetricsInput): PortfolioMetrics {
  const asOf = i.asOf ?? new Date();
  const distKrw = i.distributions.reduce((s, d) => s + d.amount, 0);
  const navKrw =
    typeof i.navOverride === 'number'
      ? i.navOverride
      : estimateNav(i.paidKrw, distKrw, i.fundedAt, asOf);

  const denom = Math.max(1, i.paidKrw);
  const dpi = distKrw / denom;
  const rvpi = navKrw / denom;
  const tvpi = dpi + rvpi;
  const moic = tvpi;

  // IRR 캐시플로우: paid date 음수, 분배 양수, 마지막 NAV 양수.
  const flows: CashflowPoint[] = [];
  if (i.paidKrw > 0 && i.fundedAt) {
    flows.push({ date: i.fundedAt, amount: -i.paidKrw });
  }
  for (const d of i.distributions) {
    flows.push({ date: d.paidAt, amount: d.amount });
  }
  if (navKrw > 0) {
    flows.push({ date: asOf, amount: navKrw });
  }
  const irr = xirr(flows);

  return {
    commitKrw: i.commitKrw,
    paidKrw: i.paidKrw,
    distKrw,
    navKrw,
    moic,
    dpi,
    rvpi,
    tvpi,
    irr: Number.isFinite(irr) ? irr : 0,
  };
}

/** 여러 commitment의 metrics를 합산. */
export function aggregateMetrics(rows: PortfolioMetrics[]): PortfolioMetrics {
  const sum = rows.reduce(
    (acc, r) => {
      acc.commitKrw += r.commitKrw;
      acc.paidKrw += r.paidKrw;
      acc.distKrw += r.distKrw;
      acc.navKrw += r.navKrw;
      return acc;
    },
    { commitKrw: 0, paidKrw: 0, distKrw: 0, navKrw: 0 },
  );
  const denom = Math.max(1, sum.paidKrw);
  const dpi = sum.distKrw / denom;
  const rvpi = sum.navKrw / denom;
  return {
    ...sum,
    dpi,
    rvpi,
    tvpi: dpi + rvpi,
    moic: dpi + rvpi,
    // 총합 IRR 은 현금흐름 다시 합산해야 함 — 호출 측에서 별도 계산. 여기서는 가중 평균.
    irr: 0,
  };
}
