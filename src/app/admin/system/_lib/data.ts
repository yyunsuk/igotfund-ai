// admin/system — Integration + SystemEvent 실 DB + 플랫폼 KPI derive.
import { prisma } from '@/lib/prisma';
import {
  FundStatus,
  IntegrationStatus,
  SystemEventLevel,
  UserRole,
} from '@prisma/client';

export const INTEGRATION_STATUS_PILL: Record<
  IntegrationStatus,
  { tone: 'success' | 'warn' | 'danger'; label: string }
> = {
  HEALTHY: { tone: 'success', label: '정상' },
  DEGRADED: { tone: 'warn', label: '저하' },
  DOWN: { tone: 'danger', label: '장애' },
};

export const SEVERITY_PILL: Record<
  SystemEventLevel,
  { tone: 'lavender' | 'warn' | 'danger'; label: string }
> = {
  INFO: { tone: 'lavender', label: 'info' },
  WARN: { tone: 'warn', label: 'warn' },
  ERROR: { tone: 'danger', label: 'error' },
};

export const INTEGRATION_CATEGORY_LABEL: Record<string, string> = {
  KYC: 'KYC',
  DATA: '공공 데이터',
  TAX: '세무',
  POLICY: '정책금융',
  SIGN: 'e-서명',
  PAY: '결제',
};

export const INTEGRATION_CATEGORIES_ORDER = ['KYC', 'DATA', 'TAX', 'POLICY', 'SIGN', 'PAY'];

export interface PlatformKpi {
  id: string;
  label: string;
  value: string;
  sub: string;
}

export async function getSystemData() {
  const [integrations, events, kacGpCount, raisingFundCount, totalLpCount] = await Promise.all([
    prisma.integration.findMany({ orderBy: { vendor: 'asc' } }),
    prisma.systemEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.user.count({ where: { role: UserRole.GP, gpKacVerified: true } }),
    prisma.fund.count({ where: { status: FundStatus.RAISING } }),
    prisma.user.count({ where: { role: UserRole.LP } }),
  ]);

  const operational = integrations.filter((i) => i.status === IntegrationStatus.HEALTHY).length;
  const degraded = integrations.filter((i) => i.status === IntegrationStatus.DEGRADED).length;

  // 플랫폼 KPI (DB-derived; 일부는 derived snapshot)
  const avgLatency =
    integrations.length === 0
      ? 0
      : Math.round(integrations.reduce((s, i) => s + i.latencyMs, 0) / integrations.length);
  const recentErrors = events.filter((e) => e.level === SystemEventLevel.ERROR).length;

  const kpis: PlatformKpi[] = [
    { id: 'lp', label: '활성 LP', value: totalLpCount.toLocaleString('ko-KR'), sub: '전체 가입 LP' },
    { id: 'gp', label: '활성 GP (K-AC)', value: String(kacGpCount), sub: 'K-AC 인증 완료' },
    { id: 'raising', label: '결성중 펀드', value: String(raisingFundCount), sub: 'RAISING status' },
    {
      id: 'lat',
      label: '연동 평균 latency',
      value: `${avgLatency}ms`,
      sub: '8개 외부 API 평균',
    },
    {
      id: 'err',
      label: '24h 에러 이벤트',
      value: String(recentErrors),
      sub: '최근 10건 중',
    },
    {
      id: 'health',
      label: '연동 상태',
      value: `${operational} / ${integrations.length}`,
      sub: 'HEALTHY 비율',
    },
  ];

  return { integrations, events, operational, degraded, kpis };
}
