// 49인 한도 카운터 — 6개월 합산. GP별 모든 펀드 across.
// 한도: 49명. 알림 임계: 40, 45, 47, 49.
import { cache } from 'react';
import { subMonths } from 'date-fns';
import { CommitmentStatus, InboxKind } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export const FORTY_NINE_HARD_LIMIT = 49;
export const ALERT_THRESHOLDS = [40, 45, 47, 49] as const;

export type SeatTone = 'success' | 'warn' | 'danger';

/** 49인 잔여석 → UI tone. 0석 이하는 danger, 5석 이하는 warn, 그 외 success. */
export function seatTone(remaining: number): SeatTone {
  if (remaining <= 0) return 'danger';
  if (remaining <= 5) return 'warn';
  return 'success';
}

export interface CountResult {
  gpId: string;
  unique6mLpCount: number;
  hitThreshold: number | null;
  isHard: boolean;
}

// 6개월 내 SIGNED·FUNDED 한 unique LP id Set. React cache로 같은 request 내 dedupe.
export const loadUnique6mLpSet = cache(async (gpId: string): Promise<Set<string>> => {
  const since = subMonths(new Date(), 6);
  const rows = await prisma.commitment.findMany({
    where: {
      fund: { gpId },
      status: { in: [CommitmentStatus.SIGNED, CommitmentStatus.FUNDED] },
      OR: [{ signedAt: { gte: since } }, { fundedAt: { gte: since } }],
    },
    select: { lpId: true },
  });
  return new Set(rows.map((r) => r.lpId));
});

export async function countUnique6mLps(gpId: string): Promise<number> {
  return (await loadUnique6mLpSet(gpId)).size;
}

/** 청약 차단 — createDraftCommitment 등에서 사용. */
export async function isOver49Limit(gpId: string, prospectiveLpId: string): Promise<boolean> {
  const set = await loadUnique6mLpSet(gpId);
  if (set.has(prospectiveLpId)) return false;
  return set.size >= FORTY_NINE_HARD_LIMIT;
}

/** commitment 생성/funded 직후 호출. 임계점 통과 시 GP·admin에게 InboxMessage 발송. */
export async function notifyIfThresholdHit(gpId: string): Promise<CountResult> {
  const count = await countUnique6mLps(gpId);
  const hit = [...ALERT_THRESHOLDS].reverse().find((t) => count >= t) ?? null;
  if (hit === null) {
    return { gpId, unique6mLpCount: count, hitThreshold: null, isHard: false };
  }

  const oneHourAgo = new Date(Date.now() - 3_600_000);
  const recentSameAlert = await prisma.inboxMessage.findFirst({
    where: {
      recipientId: gpId,
      kind: InboxKind.SYSTEM,
      title: { contains: `[49인 한도] ${hit}명` },
      receivedAt: { gte: oneHourAgo },
    },
    select: { id: true },
  });

  if (!recentSameAlert) {
    const recipients = await prisma.user.findMany({
      where: {
        OR: [{ id: gpId }, { role: 'ADMIN' }],
      },
      select: { id: true },
    });
    const isHard = hit >= FORTY_NINE_HARD_LIMIT;
    const title = isHard
      ? `[49인 한도] ${hit}명 도달 — 청약 자동 거절`
      : `[49인 한도] ${hit}명 임박 — 잔여 ${FORTY_NINE_HARD_LIMIT - hit}석`;
    const preview = isHard
      ? '자본시장법상 6개월 합산 49인 한도에 도달했습니다. 신규 청약은 자동으로 거절됩니다. Side SPV 결성을 고려하세요.'
      : `최근 6개월 동안 ${hit}명의 LP가 약정·입금했습니다. 한도까지 ${FORTY_NINE_HARD_LIMIT - hit}석 남았습니다.`;

    await prisma.inboxMessage.createMany({
      data: recipients.map((r) => ({
        recipientId: r.id,
        kind: InboxKind.SYSTEM,
        title,
        preview,
        ctaLabel: '컴플라이언스 확인',
        ctaHref: '/admin/compliance',
      })),
    });
  }

  return {
    gpId,
    unique6mLpCount: count,
    hitThreshold: hit,
    isHard: hit >= FORTY_NINE_HARD_LIMIT,
  };
}
