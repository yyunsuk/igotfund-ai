// ops-card.tsx — col-12 운영 현황 카드 (활성 펀드 / AUM / LP / NPS)
// Signature: radial-gradient 보라 glow + 4-up stat row with hairline divider.

import { fmtShortWon } from '@/lib/formatters';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';

interface StatSpec {
  label: string;
  value: string | number;
  sub: string;
  mono?: boolean;
  tone?: 'success' | 'default';
}

export function OpsCard({
  fundsCount,
  aum,
  lpCount,
  npsValue,
  newLps30d,
  npsDelta,
  raisingCount,
  investingCount,
}: {
  fundsCount: number;
  aum: bigint;
  lpCount: number;
  npsValue: number | null;
  newLps30d: number;
  npsDelta: number;
  raisingCount: number;
  investingCount: number;
}) {
  const stats: StatSpec[] = [
    {
      label: '활성 펀드',
      value: fundsCount,
      sub: `결성 ${raisingCount} · 운영 ${investingCount}`,
      mono: true,
    },
    {
      label: 'AUM',
      value: fmtShortWon(aum),
      sub: '+12% vs Q1',
    },
    {
      label: 'LP 풀',
      value: lpCount,
      sub: `+${newLps30d} (30d)`,
      mono: true,
    },
    {
      label: 'NPS',
      value: npsValue != null ? Math.round(npsValue) : '—',
      sub: `▲ ${npsDelta} vs Q1`,
      mono: true,
      tone: 'success',
    },
  ];

  return (
    <div
      className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-1)] p-6"
      style={{
        backgroundImage:
          'radial-gradient(60% 100% at 0% 0%, rgba(139, 92, 246, 0.10) 0%, rgba(139,92,246,0) 60%)',
      }}
    >
      <div className="mb-4.5 flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="t-eyebrow mb-1.5">▦ 내 운영 현황</div>
          <div className="t-headline text-[var(--ink)]">전체 펀드 사이클</div>
        </div>
        <div className="flex items-center gap-2.5 text-[11px] text-[var(--ink-subtle)]">
          <Pill tone="success" dot>
            라이브
          </Pill>
          <Button variant="secondary" size="sm">
            전체 보기 →
          </Button>
        </div>
      </div>

      <div className="flex -mx-5">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className="flex-1 px-5"
            style={{
              borderRight: i < stats.length - 1 ? '1px solid var(--hairline)' : 'none',
            }}
          >
            <div className="t-eyebrow mb-2">{s.label}</div>
            <div
              className={s.mono ? 'mono' : ''}
              style={{
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: s.tone === 'success' ? 'var(--success)' : 'var(--ink)',
              }}
            >
              {s.value}
            </div>
            <div className="mt-1 text-[11px] text-[var(--ink-tertiary)]">{s.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
