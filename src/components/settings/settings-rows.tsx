// admin/founder/investor settings 페이지가 공유하는 기본 행 컴포넌트.

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { fmtDateKo } from '@/lib/formatters';
import { ToggleRow } from './toggle-row';

export { ToggleRow };

export function SettingsSection({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">{eyebrow}</div>
      <h2 className="t-card-title mb-3">{title}</h2>
      <Card className="p-1">
        <div className="divide-y divide-[var(--hairline)]">{children}</div>
      </Card>
    </section>
  );
}

export function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="px-4 py-3 flex items-center gap-4">
      <span className="text-[13px] text-[var(--ink-muted)] w-[180px] shrink-0">{label}</span>
      <span className={`flex-1 text-[13px] text-[var(--ink)] ${mono ? 'mono' : ''}`}>
        {value}
      </span>
    </div>
  );
}

export function RowAction({
  label,
  actionLabel,
  valueText,
  danger,
  href,
}: {
  label: string;
  actionLabel: string;
  valueText?: string;
  danger?: boolean;
  href?: string;
}) {
  return (
    <div className="px-4 py-3 flex items-center gap-4">
      <span className="text-[13px] text-[var(--ink-muted)] w-[180px] shrink-0">{label}</span>
      <span className="flex-1 t-caption text-[var(--ink-subtle)]">{valueText}</span>
      {href ? (
        <Button asChild variant={danger ? 'danger' : 'secondary'} size="sm">
          <Link href={href}>{actionLabel}</Link>
        </Button>
      ) : (
        <Button variant={danger ? 'danger' : 'secondary'} size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function PolicyRow({
  label,
  version,
  agreedAt,
}: {
  label: string;
  version: string;
  agreedAt: Date;
}) {
  return (
    <div className="px-4 py-3 flex items-center gap-4">
      <span className="text-[13px] text-[var(--ink-muted)] flex-1">{label}</span>
      <span className="mono text-[12px] text-[var(--ink-tertiary)]">{version}</span>
      <span className="t-caption text-[var(--success)] mono">
        ✓ {fmtDateKo(agreedAt)}
      </span>
      <Button variant="ghost" size="sm">
        보기
      </Button>
    </div>
  );
}
