// 약정 페이지 데이터 로더 — 현재 LP의 약정 + 캡콜 schedule
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export async function getCurrentLp() {
  const lpId = await getCurrentLpId();
  if (!lpId) return null;
  return prisma.user.findUnique({
    where: { id: lpId },
    select: {
      id: true,
      name: true,
      email: true,
      lpKycPassed: true,
      lpKycAt: true,
      lpTaxRate: true,
      lpQualified: true,
    },
  });
}

export async function getCurrentLpCommitments() {
  const lp = await getCurrentLp();
  if (!lp) return { lp: null, commitments: [] as Awaited<ReturnType<typeof loadCommitmentsByLpId>> };
  const commitments = await loadCommitmentsByLpId(lp.id);
  return { lp, commitments };
}

async function loadCommitmentsByLpId(lpId: string) {
  return prisma.commitment.findMany({
    where: { lpId },
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    include: {
      fund: {
        select: {
          id: true,
          slug: true,
          name: true,
          domain: true,
          status: true,
          track: true,
          targetCloseAt: true,
          durationMonths: true,
          minCheck: true,
          maxCheck: true,
          rbiCapMultiple: true,
          gp: { select: { id: true, name: true, gpYearsExp: true } },
        },
      },
    },
  });
}

export type LpCommitmentRow = Awaited<ReturnType<typeof loadCommitmentsByLpId>>[number];

export async function getFundBySlugForCommit(slug: string) {
  return prisma.fund.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      domain: true,
      status: true,
      track: true,
      minCheck: true,
      maxCheck: true,
      targetSize: true,
      raisedAmount: true,
      durationMonths: true,
      gp: { select: { name: true } },
    },
  });
}

// 캡콜 schedule — DRAFT/SIGNED/FUNDED 상태별 안내문 + d-day
export interface CapcallStep {
  label: string;
  detail: string;
  tone: 'lavender' | 'amber' | 'success' | 'neutral';
  dDay?: number;
}

export function capcallStep(c: LpCommitmentRow): CapcallStep {
  if (c.status === 'DRAFT') {
    return { label: '약정서 e-서명 대기', detail: '모두싸인 e-서명 진행 후 가상계좌 발급', tone: 'amber' };
  }
  if (c.status === 'SIGNED' && c.signedAt) {
    // 서명 후 14일 이내 입금
    const due = new Date(c.signedAt);
    due.setDate(due.getDate() + 14);
    const ms = due.getTime() - Date.now();
    const dDay = Math.max(0, Math.ceil(ms / 86_400_000));
    return {
      label: '출자금 입금 대기',
      detail: '가상계좌로 입금 시 자동 확인',
      tone: 'lavender',
      dDay,
    };
  }
  if (c.status === 'FUNDED') {
    return { label: '운용 시작', detail: 'GP 운용 일임 · 분기 IR 발송', tone: 'success' };
  }
  return { label: '취소됨', detail: '추가 진행 없음', tone: 'neutral' };
}

// 예상 환급액 — expectedTaxRefund 컬럼 우선, 없으면 약정액 × min(0.1, taxRate)
export function expectedRefund(amount: bigint, lpTaxRate: number | null): bigint {
  const rate = Math.min(0.1, (lpTaxRate ?? 38.5) / 100);
  return BigInt(Math.round(Number(amount) * rate));
}

export function groupByStatus(rows: LpCommitmentRow[]) {
  const groups = { DRAFT: [], SIGNED: [], FUNDED: [], CANCELLED: [] } as Record<
    'DRAFT' | 'SIGNED' | 'FUNDED' | 'CANCELLED',
    LpCommitmentRow[]
  >;
  for (const r of rows) groups[r.status].push(r);
  return groups;
}
