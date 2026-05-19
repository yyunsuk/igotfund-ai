// Waterfall 계산 — 순수 함수, 클라이언트/서버 양쪽 안전.
import { fmtShortWon } from '@/lib/formatters';

export interface WaterfallTier {
  id: 'LP_PRINCIPAL' | 'RBI_CAP' | 'GP_CARRY' | 'LP_EXTRA';
  label: string;
  amount: number;
  color: string;
  caption: string;
}

export interface WaterfallResult {
  saleAmount: number;
  raised: number;
  rbiCap: number;
  carryRate: number;
  tiers: WaterfallTier[];
  totalCheck: number;
  totalLp: number;
  totalGp: number;
}

export function computeWaterfall(
  saleAmount: number,
  raised: number,
  rbiCapMultiple: number,
  carryRate: number,
): WaterfallResult {
  let remaining = Math.max(0, saleAmount);

  // 1. LP 원금 회수 (raised까지)
  const lpPrincipal = Math.min(remaining, raised);
  remaining -= lpPrincipal;

  // 2. RBI cap 분배 (raised * cap - raised) — 초과분에서만
  const rbiCapMax = Math.max(0, raised * rbiCapMultiple - raised);
  const rbi = Math.min(remaining, rbiCapMax);
  remaining -= rbi;

  // 3. GP carry (잔여 * carryRate)
  const gpCarry = remaining * carryRate;

  // 4. LP 추가 분배
  const lpExtra = remaining - gpCarry;

  const tiers: WaterfallTier[] = [
    {
      id: 'LP_PRINCIPAL',
      label: 'LP 원금 회수',
      amount: lpPrincipal,
      color: 'var(--gp-trust)',
      caption: `결성액 ${fmtShortWon(raised)} 우선 회수`,
    },
    {
      id: 'RBI_CAP',
      label: `RBI cap 분배 (×${rbiCapMultiple.toFixed(1)})`,
      amount: rbi,
      color: 'var(--try-amber)',
      caption: `cap 한도 ${fmtShortWon(rbiCapMax)}까지`,
    },
    {
      id: 'GP_CARRY',
      label: `GP carry (${Math.round(carryRate * 100)}%)`,
      amount: gpCarry,
      color: 'var(--success)',
      caption: 'cap 초과분의 20%',
    },
    {
      id: 'LP_EXTRA',
      label: 'LP 추가 분배',
      amount: lpExtra,
      color: 'var(--primary)',
      caption: 'cap 초과분의 80%',
    },
  ];

  const totalCheck = tiers.reduce((acc, t) => acc + t.amount, 0);
  const totalLp = lpPrincipal + rbi + lpExtra;
  const totalGp = gpCarry;

  return {
    saleAmount,
    raised,
    rbiCap: raised * rbiCapMultiple,
    carryRate,
    tiers,
    totalCheck,
    totalLp,
    totalGp,
  };
}
