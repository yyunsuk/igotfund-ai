// Founder tax — Revenue + TaxSchedule + Accountant 실 DB.
import { prisma } from '@/lib/prisma';
import { TaxScheduleStatus, TaxScheduleKind } from '@prisma/client';
import { getCurrentFounderId } from '@/lib/current-user';

export const TAX_KIND_LABEL: Record<TaxScheduleKind, string> = {
  VAT: '부가가치세',
  WITHHOLDING: '원천세',
  CORP_TAX: '법인세',
  INCOME_TAX: '사업소득세',
};

export const TAX_STATUS_PILL: Record<
  TaxScheduleStatus,
  { tone: 'lavender' | 'success' | 'warn' | 'danger'; label: string }
> = {
  PENDING: { tone: 'lavender', label: '예정' },
  IN_PROGRESS: { tone: 'warn', label: '신고 중' },
  DONE: { tone: 'success', label: '완료' },
  OVERDUE: { tone: 'danger', label: '지연' },
};

export interface DerivedRevenueRow {
  id: string;
  month: string;
  source: string;
  gross: bigint;
  vat: bigint;
  net: bigint;
}

function deriveVatNet(gross: bigint): { vat: bigint; net: bigint } {
  // VAT 10% — gross / 11 (공급가액 + VAT = gross 가정)
  const vat = gross / BigInt(11);
  return { vat, net: gross - vat };
}

export async function getFounderTax() {
  const founderId = await getCurrentFounderId();
  if (!founderId) return null;
  const founder = await prisma.user.findUnique({
    where: { id: founderId },
    select: {
      id: true,
      founderCase: true,
    },
  });
  if (!founder) return null;

  const [revenues, schedules, accountants] = await Promise.all([
    prisma.revenue.findMany({
      where: { founderId: founder.id },
      orderBy: { month: 'desc' },
    }),
    prisma.taxSchedule.findMany({
      where: { founderId: founder.id },
      orderBy: { dueAt: 'asc' },
    }),
    prisma.accountant.findMany({
      orderBy: { matchScore: 'desc' },
      take: 3,
    }),
  ]);

  const revenueRows: DerivedRevenueRow[] = revenues.map((r) => {
    const { vat, net } = deriveVatNet(r.amount);
    return {
      id: r.id,
      month: r.month,
      source: r.source,
      gross: r.amount,
      vat,
      net,
    };
  });

  const ytdGross = revenueRows.reduce((s, r) => s + r.gross, BigInt(0));
  const ytdVat = revenueRows.reduce((s, r) => s + r.vat, BigInt(0));
  const ytdNet = revenueRows.reduce((s, r) => s + r.net, BigInt(0));
  const upcoming = schedules
    .filter((s) => s.status === TaxScheduleStatus.PENDING || s.status === TaxScheduleStatus.IN_PROGRESS)
    .reduce((s, x) => s + (x.amountKrw ?? BigInt(0)), BigInt(0));

  return {
    founder,
    revenueRows,
    schedules,
    accountants,
    ytdGross,
    ytdVat,
    ytdNet,
    upcoming,
  };
}
