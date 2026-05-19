import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';

interface Item {
  id: string;
  dealId: string;
  slug: string;
  companyName: string;
  oneLiner: string;
  domain: string;
  caseType: string;
  caseLabel: string;
  stage: string;
  stageLabel: string;
  score: number | null;
  starred: boolean;
  founder: string;
  mrr: string | null;
  growth: number | null;
}

const STAGE_TONE: Record<string, 'success' | 'lavender' | 'warn' | 'neutral'> = {
  SCREENING: 'neutral',
  DD: 'lavender',
  NEGOTIATING: 'warn',
  COMMITTED: 'success',
  PASSED: 'neutral',
};

export function DealQueue({
  items,
  activeSlug,
  currentStage,
}: {
  items: Item[];
  activeSlug: string | null;
  currentStage: string;
}) {
  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <div className="rounded-lg border border-dashed border-[var(--hairline)] p-8 text-center">
          <p className="t-caption text-[var(--ink-subtle)]">매물이 없습니다.</p>
        </div>
      )}
      {items.map((it) => {
        const isActive = it.slug === activeSlug;
        return (
          <Link
            key={it.id}
            href={`/admin/deal-inbox?stage=${currentStage}&deal=${it.slug}`}
            className={`block rounded-xl border p-4 transition-colors ${
              isActive
                ? 'bg-[var(--surface-2)] border-[var(--gp-trust)]'
                : 'bg-[var(--surface-1)] border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <Pill tone={STAGE_TONE[it.stage] ?? 'neutral'}>{it.stageLabel}</Pill>
              <Pill tone="neutral">{it.caseLabel}</Pill>
              <div className="flex-1" />
              {it.score != null && (
                <span className="mono text-[12px] text-[var(--gp-trust)] font-semibold">
                  {it.score}
                </span>
              )}
              <span
                className={`mono text-[14px] ${
                  it.starred ? 'text-[var(--try-amber)]' : 'text-[var(--ink-tertiary)]'
                }`}
              >
                {it.starred ? '★' : '☆'}
              </span>
            </div>
            <div className="font-medium text-[15px] text-[var(--ink)]">{it.companyName}</div>
            <div className="t-caption mt-0.5 text-[var(--ink-subtle)] line-clamp-1">
              {it.oneLiner}
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-[var(--ink-tertiary)]">
              <span>{it.domain}</span>
              <span>·</span>
              <span>{it.founder}</span>
              {it.mrr && (
                <>
                  <span>·</span>
                  <span className="mono">MRR {fmtShortWon(BigInt(it.mrr))}</span>
                  {it.growth != null && (
                    <span className="text-[var(--success)]">+{it.growth.toFixed(1)}%</span>
                  )}
                </>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
