// /admin/funds/[slug] — derived data helpers (RBI 분배 schedule, 다음 액션, deal kanban)
// Prisma 모델에 없는 필드(Carry/MgmtFee/RBI schedule)는 mock으로 산출.

import type { FundForGp } from '../../../_lib/gp-data';
import { STAGE_LABEL, STAGE_TONE, type StageTone } from '@/lib/labels';
import { fmtQuarter } from '@/lib/formatters';
import type { DealStage } from '@prisma/client';

// ─── LP commitment 다음 액션 ───────────────────────────────────────────────

export type LpNextAction =
  | { kind: 'request_esign'; label: string }
  | { kind: 'capital_call'; label: string }
  | { kind: 'push_ir'; label: string }
  | { kind: 'no_action'; label: string };

export function nextActionForCommitment(status: string): LpNextAction {
  switch (status) {
    case 'DRAFT':
      return { kind: 'request_esign', label: 'e-서명 발송' };
    case 'SIGNED':
      return { kind: 'capital_call', label: '캡콜 (입금 요청)' };
    case 'FUNDED':
      return { kind: 'push_ir', label: 'IR 푸시' };
    case 'CANCELLED':
      return { kind: 'no_action', label: '—' };
    default:
      return { kind: 'no_action', label: '—' };
  }
}

// ─── RBI 분배 schedule (mock) ──────────────────────────────────────────────
// 운용 중 펀드라면 분기별 분배액을 산출 (raisedAmount × RBI ratio × 분기 진척).
// Prisma에 schedule 모델이 없으므로 산출식: 분기당 분배액 ≈ raisedAmount × 0.07 × stage 가중치

export interface RbiQuarterPayout {
  label: string;        // "1Q26"
  amount: bigint;       // KRW
  status: 'paid' | 'upcoming' | 'projected';
  paidAt?: Date | null;
}

export const RBI_STATUS_PRESENTATION: Record<
  RbiQuarterPayout['status'],
  { bg: string; border: string; label: string }
> = {
  paid: { bg: 'rgba(81,194,143,0.08)', border: 'var(--success)', label: '지급 완료' },
  upcoming: { bg: 'rgba(255,184,0,0.08)', border: 'var(--try-amber)', label: '예정' },
  projected: { bg: 'var(--canvas)', border: 'var(--hairline)', label: '예측' },
};

export function projectRbiSchedule(fund: FundForGp): {
  quarters: RbiQuarterPayout[];
  nextDdays: number;       // 다음 분배까지 D-day
  ytdPaid: bigint;         // 올해 누적 지급
  totalProjected: bigint;  // 향후 4분기 예상 합계
} {
  // raisedAmount × 7%/년 ÷ 4분기 = 분기 RBI 추정 (mock)
  const annualRbi = (fund.raisedAmount * BigInt(7)) / BigInt(100);
  const quarterly = annualRbi / BigInt(4);

  const now = new Date();
  const year = now.getFullYear();
  const yy = year % 100;

  // 운용 중이 아니면 전부 projected
  const isInvesting = fund.status === 'INVESTING' || fund.status === 'WINDING_DOWN';

  const quarters: RbiQuarterPayout[] = [];
  const currentQ = Math.floor(now.getMonth() / 3) + 1;

  for (let i = -2; i <= 1; i += 1) {
    let q = currentQ + i;
    let y = yy;
    while (q < 1) { q += 4; y -= 1; }
    while (q > 4) { q -= 4; y += 1; }

    const paidDate = new Date(year + (y - yy), (q - 1) * 3 + 1, 15);
    const status: RbiQuarterPayout['status'] = !isInvesting
      ? 'projected'
      : i < 0
      ? 'paid'
      : i === 0
      ? 'upcoming'
      : 'projected';

    const wiggle = BigInt(95 + ((Math.abs(q + y) * 13) % 11));
    const amount = (quarterly * wiggle) / BigInt(100);

    quarters.push({
      label: fmtQuarter(paidDate),
      amount,
      status,
      paidAt: status === 'paid' ? paidDate : null,
    });
  }

  // 다음 분배 D-day = 이번 분기 마지막 달 15일 또는 다음 분기 첫 달
  const nextPayoutMonth = currentQ * 3;
  const nextPayoutDate = new Date(year, nextPayoutMonth - 1, 15);
  const nextDdays = Math.max(
    1,
    Math.ceil((nextPayoutDate.getTime() - now.getTime()) / 86_400_000),
  );

  const ytdPaid = quarters
    .filter((q) => q.status === 'paid')
    .reduce((acc, q) => acc + q.amount, BigInt(0));
  const totalProjected = quarters
    .filter((q) => q.status !== 'paid')
    .reduce((acc, q) => acc + q.amount, BigInt(0));

  return { quarters, nextDdays, ytdPaid, totalProjected };
}

// ─── Deal kanban grouping ──────────────────────────────────────────────────

export interface DealKanbanColumn {
  stage: DealStage;
  label: string;
  tone: StageTone;
  items: Array<{
    id: string;
    name: string;
    domain: string;
    invested?: bigint | null;
  }>;
}

const KANBAN_STAGES: DealStage[] = ['SCREENING', 'DD', 'NEGOTIATING', 'COMMITTED', 'PASSED'];

export function dealKanban(fund: FundForGp): DealKanbanColumn[] {
  return KANBAN_STAGES.map((stage) => ({
    stage,
    label: STAGE_LABEL[stage],
    tone: STAGE_TONE[stage],
    items: fund.deals
      .filter((fd) => fd.stage === stage)
      .map((fd) => ({
        id: fd.id,
        name: fd.deal.companyName,
        domain: fd.deal.domain,
        invested: fd.investedAmount,
      })),
  }));
}
