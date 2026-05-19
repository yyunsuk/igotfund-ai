import { Pill } from '@/components/ui/pill';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';

interface Item {
  id: string;
  fundName: string;
  fundSlug: string;
  amount: string;
  expireAt: string;
}

export function LockupCalendar({ items }: { items: Item[] }) {
  const now = Date.now();
  const sorted = [...items].sort((a, b) => +new Date(a.expireAt) - +new Date(b.expireAt));
  return (
    <div className="mt-4 space-y-2">
      {sorted.length === 0 && (
        <p className="t-caption text-[var(--ink-subtle)]">lock-up 만기 정보 없음</p>
      )}
      {sorted.map((it) => {
        const expire = new Date(it.expireAt);
        const days = Math.ceil((+expire - now) / 86_400_000);
        const tone = days <= 0 ? 'success' : days <= 30 ? 'amber' : 'lavender';
        return (
          <div
            key={it.id}
            className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3"
          >
            <div className="flex items-center gap-2">
              <Pill tone={tone} dot>
                {days <= 0 ? '만기 후' : `D-${days}`}
              </Pill>
              <span className="text-[12px] font-medium truncate">{it.fundName}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="t-caption text-[var(--ink-tertiary)]">{fmtDateKo(it.expireAt)}</span>
              <span className="mono text-[13px]">{fmtShortWon(BigInt(it.amount))}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
