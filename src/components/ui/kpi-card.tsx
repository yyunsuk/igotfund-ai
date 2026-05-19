// 페이지별 KPI 4-card 또는 6-card strip에서 공유하는 단일 카드.
// admin/legal · admin/system · founder/tax · investor/secondary · admin/profile · founder/profile 공통.

import { Card } from '@/components/ui/card';

export type KpiTone = 'default' | 'success' | 'warn' | 'danger' | 'lavender';

const VALUE_COLOR: Record<KpiTone, string> = {
  default: 'text-[var(--ink)]',
  success: 'text-[var(--success)]',
  warn: 'text-[var(--warning)]',
  danger: 'text-[var(--danger)]',
  lavender: 'text-[var(--primary)]',
};

export interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  tone?: KpiTone;
}

export function KpiCard({ label, value, sub, tone = 'default' }: KpiCardProps) {
  return (
    <Card className="p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[24px] font-semibold mt-1.5 ${VALUE_COLOR[tone]}`}>
        {value}
      </div>
      {sub && <div className="t-caption text-[var(--ink-subtle)] mt-1">{sub}</div>}
    </Card>
  );
}
