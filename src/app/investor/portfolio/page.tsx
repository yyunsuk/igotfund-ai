// P3b · LP 포트폴리오 대시보드
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtPctSimple, fmtDateKo } from '@/lib/formatters';
import { getPortfolio, computeSnapshot, buildCashflowSeries } from './_lib/data';
import { FundExpandRow } from './_components/FundExpandRow';
import { CashflowChart } from './_components/CashflowChart';
import { LockupCalendar } from './_components/LockupCalendar';

export const dynamic = 'force-dynamic';

export default async function PortfolioPage() {
  const portfolio = await getPortfolio();
  if (!portfolio) {
    return (
      <>
        <TopBar workspace="lp" breadcrumbs={['investor', '포트폴리오']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">
          LP 정보를 찾을 수 없습니다.
        </div>
      </>
    );
  }
  const snap = computeSnapshot(portfolio);
  const series = buildCashflowSeries(portfolio);

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '포트폴리오']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>P3b — LP 포트폴리오 대시보드</MemoNote>
        <h1 className="t-display-md mt-5">{portfolio.name} 님의 펀드 포트폴리오</h1>
        <p className="t-subhead mt-3">
          {portfolio.commitments.length}개 펀드 약정 · 누계 환급 {fmtShortWon(snap.totalRefund)} ·
          누계 분배 {fmtShortWon(snap.totalDistribution)}
        </p>

        {/* V3-8: NAV·MOIC·DPI·IRR KPI strip — 실 계산 */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="총 약정액 / 납입"
            value={fmtShortWon(snap.totalCommit)}
            sub={`납입 ${fmtShortWon(snap.totalPaid)}`}
            tone="default"
          />
          <KpiTile
            label="NAV (잔여 평가액)"
            value={fmtShortWon(snap.totalNav)}
            sub={`RVPI ${snap.rvpi.toFixed(2)}x`}
            tone="lavender"
          />
          <KpiTile
            label="MOIC (TVPI)"
            value={`${snap.moic.toFixed(2)}x`}
            sub={`DPI ${snap.dpi.toFixed(2)}x · 분배 ${fmtShortWon(snap.totalDistribution)}`}
            tone="success"
          />
          <KpiTile
            label="IRR (annualized)"
            value={fmtPctSimple(snap.irr * 100)}
            sub="현금흐름 + NAV 기반"
            tone="lavender"
          />
        </div>

        {/* fund expand list */}
        <section className="mt-10">
          <div className="flex items-end mb-4">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">FUND HOLDINGS</div>
              <h2 className="t-headline mt-1.5">펀드별 상세</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="neutral">클릭 시 매물 확장</Pill>
          </div>
          <div className="space-y-2">
            {portfolio.commitments.map((c) => (
              <FundExpandRow
                key={c.id}
                commit={{
                  id: c.id,
                  amount: c.amount.toString(),
                  status: c.status,
                  signedAt: c.signedAt?.toISOString() ?? null,
                  fundedAt: c.fundedAt?.toISOString() ?? null,
                  expectedTaxRefund: c.expectedTaxRefund?.toString() ?? null,
                }}
                fund={{
                  id: c.fund.id,
                  slug: c.fund.slug,
                  name: c.fund.name,
                  domain: c.fund.domain,
                  status: c.fund.status,
                  track: c.fund.track,
                  gpName: c.fund.gp.name,
                  durationMonths: c.fund.durationMonths,
                  deals: c.fund.deals.map((d) => ({
                    id: d.id,
                    stage: d.stage,
                    investedAmount: d.investedAmount?.toString() ?? null,
                    company: d.deal.companyName,
                    domain: d.deal.domain,
                    mrr: d.deal.mrrKrw?.toString() ?? null,
                    growth: d.deal.mrrGrowth30d,
                  })),
                }}
                distributions={c.distributions.map((d) => ({
                  id: d.id,
                  kind: d.kind,
                  amount: d.amount.toString(),
                  paidAt: d.paidAt.toISOString(),
                  note: d.note,
                }))}
              />
            ))}
          </div>
        </section>

        {/* cashflow + lockup */}
        <section className="mt-10 grid gap-5 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <div className="flex items-end mb-3">
              <div>
                <div className="t-eyebrow text-[var(--ink-tertiary)]">12개월 캐시플로우</div>
                <h2 className="t-card-title mt-1">분배 + 환급 cumulative</h2>
              </div>
              <div className="flex-1" />
              <span className="t-caption">총 {fmtShortWon(snap.totalDistribution + snap.totalRefund)}</span>
            </div>
            <CashflowChart data={series} />
          </Card>

          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">LOCK-UP 캘린더</div>
            <h2 className="t-card-title mt-1">3년 만기일</h2>
            <p className="t-caption mt-1 text-[var(--ink-subtle)]">
              임박 30일 amber · 만기 후 success
            </p>
            <LockupCalendar
              items={portfolio.commitments
                .filter((c) => c.fundedAt)
                .map((c) => {
                  const expire = new Date(c.fundedAt!);
                  expire.setFullYear(expire.getFullYear() + 3);
                  return {
                    id: c.id,
                    fundName: c.fund.name,
                    fundSlug: c.fund.slug,
                    amount: c.amount.toString(),
                    expireAt: expire.toISOString(),
                  };
                })}
            />
            {snap.lockupSoonest && (
              <p className="t-caption text-[var(--ink-tertiary)] mt-3">
                가장 빠른 lock-up 만기: {fmtDateKo(snap.lockupSoonest)}
              </p>
            )}
          </Card>
        </section>
      </div>
    </>
  );
}

function KpiTile({
  label,
  value,
  sub,
  tone,
  delta,
}: {
  label: string;
  value: string;
  sub: string;
  tone: 'default' | 'lavender' | 'success';
  delta?: string;
}) {
  const color =
    tone === 'lavender'
      ? 'text-[var(--primary)]'
      : tone === 'success'
        ? 'text-[var(--success)]'
        : 'text-[var(--ink)]';
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[26px] font-semibold mt-1.5 ${color}`}>{value}</div>
      <div className="flex items-center justify-between mt-1">
        <span className="t-caption text-[var(--ink-subtle)]">{sub}</span>
        {delta && (
          <span className="t-caption mono text-[var(--success)]">↑ {delta}</span>
        )}
      </div>
    </div>
  );
}
