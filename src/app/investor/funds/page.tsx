// 펀드 리스트 — Agent Seed Fund 2026을 hero로 강조
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon } from '@/lib/formatters';
import {
  listFunds,
  daysUntil,
  fundedCommitmentCount,
  progressPct,
  statusMeta,
  trackLabel,
  domainLabel,
} from './[slug]/_lib/fund-data';

export const dynamic = 'force-dynamic';

export default async function FundsListPage() {
  const funds = await listFunds();
  const hero = funds.find((f) => f.slug === 'agent-seed-2026') ?? funds[0];
  const others = funds.filter((f) => f.id !== hero?.id);

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '펀드']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>P2 — 펀드 리스트</MemoNote>
        <h1 className="t-display-md mt-5">결성 중 / 운용 중 펀드</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          GP의 thesis를 보고, 펀드 단위로 약정하세요. AI 회사 직접 써보고 환급은 자동.
        </p>

        {/* hero */}
        {hero && (
          <div className="mt-8">
            <FundHeroCard fund={hero} />
          </div>
        )}

        {/* grid */}
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {others.map((f) => (
            <FundMiniCard key={f.id} fund={f} />
          ))}
        </div>
      </div>
    </>
  );
}

function FundHeroCard({ fund }: { fund: Awaited<ReturnType<typeof listFunds>>[number] }) {
  const status = statusMeta(fund.status);
  const dDay = daysUntil(fund.targetCloseAt);
  const taken = fundedCommitmentCount([]);
  const pct = progressPct(fund.raisedAmount, fund.targetSize);
  return (
    <Link
      href={`/investor/funds/${fund.slug}`}
      className="block rounded-2xl border border-[var(--hairline)] bg-[var(--surface-1)] p-8 hover:border-[var(--hairline-strong)] transition-colors"
      style={{
        backgroundImage:
          'radial-gradient(60% 80% at 0% 0%, rgba(94,106,210,0.14) 0%, transparent 60%)',
      }}
    >
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Pill tone="lavender">{trackLabel(fund.track)}</Pill>
        <Pill tone="neutral">{domainLabel(fund.domain)}</Pill>
        <Pill tone={status.tone} dot>
          {status.label}
        </Pill>
        {fund.status === 'RAISING' && (
          <Pill tone="warn">D-{dDay}</Pill>
        )}
      </div>
      <h2 className="t-display-md">{fund.name}</h2>
      <p className="t-subhead mt-3 line-clamp-2">{fund.thesis}</p>

      <div className="mt-6 grid grid-cols-4 gap-4">
        <Stat label="GP" value={fund.gp.name} />
        <Stat
          label="결성"
          value={`${fmtShortWon(fund.raisedAmount)} / ${fmtShortWon(fund.targetSize)}`}
        />
        <Stat label="LP" value={`${fund._count.commitments} / ${fund.maxLps}`} />
        <Stat label="진척" value={`${pct}%`} />
      </div>

      <ProgressBar value={pct} size="md" tone="primary-hover" glow className="mt-6" />
    </Link>
  );
}

function FundMiniCard({ fund }: { fund: Awaited<ReturnType<typeof listFunds>>[number] }) {
  const status = statusMeta(fund.status);
  const pct = progressPct(fund.raisedAmount, fund.targetSize);
  return (
    <Link
      href={`/investor/funds/${fund.slug}`}
      className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 hover:border-[var(--hairline-strong)] transition-colors block"
    >
      <div className="flex items-center gap-2 mb-3">
        <Pill tone={status.tone} dot>
          {status.label}
        </Pill>
        <span className="t-caption">{trackLabel(fund.track)}</span>
      </div>
      <h3 className="t-card-title">{fund.name}</h3>
      <p className="text-[12px] text-[var(--ink-subtle)] mt-1">{fund.gp.name} GP · {fund.domain}</p>

      <div className="mt-4 mono text-[15px]">
        {fmtShortWon(fund.raisedAmount)} <span className="text-[var(--ink-subtle)]">/ {fmtShortWon(fund.targetSize)}</span>
      </div>
      <ProgressBar value={pct} className="mt-2" />
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[14px] font-medium text-[var(--ink)] mt-1 truncate">{value}</div>
    </div>
  );
}
