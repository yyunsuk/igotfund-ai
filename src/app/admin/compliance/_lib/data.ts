// Compliance dashboard data loader
import { prisma } from '@/lib/prisma';
import type { ComplianceSeverity } from '@prisma/client';

import { getCurrentGpId } from '@/lib/current-user';

export type SeverityFilter = 'ALL' | ComplianceSeverity;

export async function getComplianceData(severity: SeverityFilter = 'ALL') {
  const where = severity === 'ALL' ? {} : { severity };
  const gpId = await getCurrentGpId();
  if (!gpId) {
    return null;
  }

  const [gp, events, groups] = await Promise.all([
    prisma.user.findUnique({
      where: { id: gpId },
      include: {
        managedFunds: {
          include: {
            _count: { select: { commitments: true } },
            commitments: {
              select: {
                signedAt: true,
                status: true,
                amount: true,
              },
            },
          },
          orderBy: { targetCloseAt: 'asc' },
        },
      },
    }),
    prisma.complianceEvent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.complianceEvent.groupBy({
      by: ['severity'],
      _count: { _all: true },
    }),
  ]);

  const severityCounts = {
    ALL: 0,
    SAFE: 0,
    WARN: 0,
    DANGER: 0,
  };
  for (const g of groups) {
    severityCounts[g.severity] = g._count._all;
    severityCounts.ALL += g._count._all;
  }

  return { gp, events, severityCounts };
}

export type ComplianceData = Awaited<ReturnType<typeof getComplianceData>>;

// 한 ComplianceEvent가 "조치 완료" 마킹되었는지
export function isAcknowledged(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== 'object') return false;
  const m = metadata as Record<string, unknown>;
  return m.acknowledged === true;
}

// FUNDED commitment 수 (실제 49인 카운터 기준 — 출자금 입금 완료 기준)
export function fundedCount(commitments: { status: string }[]): number {
  return commitments.filter((c) => c.status === 'FUNDED').length;
}

// 6개월 month-bucket cumulative FUNDED LP count series (per fund)
export function build6MonthSeries(
  fund: { raisingOpenAt?: Date; commitments: { signedAt: Date | null }[] } | null,
) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const months: { label: string; date: Date; cum: number; limit: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(start);
    d.setMonth(d.getMonth() + i);
    months.push({
      label: `${d.getFullYear() % 100}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      date: d,
      cum: 0,
      limit: 49,
    });
  }
  if (!fund) return months;
  const signs = fund.commitments
    .filter((c) => c.signedAt)
    .map((c) => c.signedAt as Date)
    .sort((a, b) => +a - +b);
  let acc = 0;
  for (const m of months) {
    const next = new Date(m.date);
    next.setMonth(next.getMonth() + 1);
    while (signs.length > 0 && signs[0] < next) {
      signs.shift();
      acc++;
    }
    m.cum = acc;
  }
  // simulation if no real signups (시뮬레이션 fallback)
  if (acc === 0) {
    months.forEach((m, i) => {
      m.cum = Math.min(11, 2 + i * 2);
    });
  }
  return months;
}

// ─── 청약권유 스캔 history (mock — 모델 없음) ─────────────────────────────
export interface SuasionScanRow {
  id: string;
  scannedAt: Date;
  channel: string;
  recipientHint: string;
  outcome: 'PASS' | 'BLOCK' | 'WARN';
  reason: string;
}

export function getSuasionScanHistory(): SuasionScanRow[] {
  const now = Date.now();
  const day = 86_400_000;
  return [
    {
      id: 'scan-1',
      scannedAt: new Date(now - 0.2 * day),
      channel: '카톡 단체',
      recipientHint: 'LP 풀 12명',
      outcome: 'PASS',
      reason: '검수 통과',
    },
    {
      id: 'scan-2',
      scannedAt: new Date(now - 0.8 * day),
      channel: '이메일',
      recipientHint: '김재현 외 3명',
      outcome: 'WARN',
      reason: '"확정 수익률" 표현 — 부드러운 표현으로 자동 치환 권장',
    },
    {
      id: 'scan-3',
      scannedAt: new Date(now - 1.4 * day),
      channel: '이메일',
      recipientHint: 'LP 풀 18명',
      outcome: 'PASS',
      reason: '검수 통과',
    },
    {
      id: 'scan-4',
      scannedAt: new Date(now - 2.1 * day),
      channel: '카톡 1:1',
      recipientHint: '박소영',
      outcome: 'BLOCK',
      reason: '"원금 보장" 표현 — 발송 차단',
    },
    {
      id: 'scan-5',
      scannedAt: new Date(now - 2.6 * day),
      channel: '이메일',
      recipientHint: '플랫폼 매칭 5명',
      outcome: 'PASS',
      reason: '검수 통과 (LLM v2)',
    },
    {
      id: 'scan-6',
      scannedAt: new Date(now - 3.4 * day),
      channel: '이메일',
      recipientHint: '이민호',
      outcome: 'PASS',
      reason: '검수 통과',
    },
    {
      id: 'scan-7',
      scannedAt: new Date(now - 4.1 * day),
      channel: '카톡 단체',
      recipientHint: 'LP 풀 9명',
      outcome: 'WARN',
      reason: '"보장된 IRR" 표현 발견 — 검토 요망',
    },
    {
      id: 'scan-8',
      scannedAt: new Date(now - 5.2 * day),
      channel: '이메일',
      recipientHint: 'LP 풀 22명',
      outcome: 'PASS',
      reason: '검수 통과',
    },
    {
      id: 'scan-9',
      scannedAt: new Date(now - 6.4 * day),
      channel: 'SMS',
      recipientHint: '김혜원',
      outcome: 'PASS',
      reason: '검수 통과',
    },
    {
      id: 'scan-10',
      scannedAt: new Date(now - 7.7 * day),
      channel: '이메일',
      recipientHint: 'LP 풀 11명',
      outcome: 'PASS',
      reason: '검수 통과',
    },
  ];
}
