// EXIT 워터폴 한 단계 막대 — captable / exit-simulator 공유.
import { fmtShortWon } from '@/lib/formatters';

export function WaterfallBar({
  label,
  amount,
  total,
  color,
  note,
  highlight,
}: {
  label: string;
  amount: bigint;
  total: bigint;
  color: string;
  note: string;
  highlight?: boolean;
}) {
  const pct = total > BigInt(0) ? (Number(amount) / Number(total)) * 100 : 0;
  return (
    <div>
      <div className="flex items-baseline gap-2 mb-1">
        <span className={`text-[13px] ${highlight ? 'font-semibold' : 'font-medium'}`}>{label}</span>
        <span className="t-caption text-[var(--ink-subtle)]">{note}</span>
        <div className="flex-1" />
        <span className="mono text-[14px] font-medium" style={{ color }}>
          {fmtShortWon(amount)}
        </span>
        <span className="mono text-[11px] text-[var(--ink-tertiary)] min-w-[44px] text-right">
          {pct.toFixed(1)}%
        </span>
      </div>
      <div className="h-2 rounded-full bg-[var(--surface-3)] overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
