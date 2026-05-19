// P · /admin/exit — EXIT 협상 + Waterfall 분배 OS
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { ProgressBar } from '@/components/ui/progress-bar';
import { fmtDateKo, fmtShortWon } from '@/lib/formatters';
import {
  getActiveExits,
  getClosedFunds,
  getExitData,
  recoveryRate,
  sumDistributed,
} from './_lib/data';
import { WaterfallSimulator } from './_components/WaterfallSimulator';
import { ProspectBoard } from './_components/ProspectBoard';
import { AddProspectForm } from './_components/AddProspectForm';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';

export const dynamic = 'force-dynamic';

export default async function ExitPage() {
  const data = await getExitData();
  if (!data) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', 'EXIT 분배']} />
        <div className="flex-1 p-12 text-center text-[var(--ink-subtle)]">GP 정보 없음</div>
      </>
    );
  }

  const { gp, funds } = data;
  const gpIdForExits = (await getCurrentGpId()) ?? gp.id;
  const [activeExits, closedFunds] = await Promise.all([
    getActiveExits(gpIdForExits),
    getClosedFunds(gpIdForExits),
  ]);

  // V3-10 — GP가 투자한 deals 의 ExitProspect 일람
  const gpId = await getCurrentGpId();
  const gpDeals = gpId
    ? await prisma.deal.findMany({
        where: { fundDeals: { some: { fund: { gpId } } } },
        select: { id: true, companyName: true },
        orderBy: { createdAt: 'desc' },
      })
    : [];
  const prospects = gpDeals.length
    ? await prisma.exitProspect.findMany({
        where: { dealId: { in: gpDeals.map((d) => d.id) } },
        include: {
          deal: { select: { id: true, companyName: true, domain: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  // 시뮬레이터에 넣을 default 펀드 — 결성액 가장 큰 active 펀드
  const defaultFund = [...funds].sort((a, b) =>
    Number(b.raisedAmount) - Number(a.raisedAmount),
  )[0] ?? null;

  const defaultSale = defaultFund
    ? Math.max(1_000_000_000, Math.min(20_000_000_000, Number(defaultFund.raisedAmount) * 2))
    : 4_500_000_000;

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'EXIT 분배']} />
      <div className="flex-1 px-8 py-8 max-w-[1280px] mx-auto w-full">
        <MemoNote>P · EXIT 분배 워터폴 OS</MemoNote>
        <h1 className="t-display-md mt-5">{gp.name} GP — EXIT 분배</h1>
        <p className="t-subhead mt-3">
          운용 중 펀드 분배 현황 · Waterfall 시뮬레이터 · 진행 중 EXIT · 청산 펀드 history
        </p>

        {/* 운용 중 펀드 요약 */}
        <section className="mt-8">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">
            운용 중 / 청산 중 펀드 ({funds.length})
          </div>
          {funds.length === 0 ? (
            <Card className="p-8 text-center text-[var(--ink-subtle)] text-[13px]">
              현재 운용 중 또는 청산 중 펀드가 없습니다.
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {funds.map((f) => {
                const distributed = sumDistributed(f);
                const pct = recoveryRate(f);
                return (
                  <Card key={f.id} className="p-5">
                    <div className="flex items-center gap-2">
                      <div className="t-eyebrow text-[var(--ink-tertiary)]">
                        {f.domain}
                      </div>
                      <Pill tone={f.status === 'WINDING_DOWN' ? 'warn' : 'success'} dot>
                        {f.status === 'WINDING_DOWN' ? '청산 중' : '운용 중'}
                      </Pill>
                    </div>
                    <h3 className="t-card-title mt-1.5">{f.name}</h3>

                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <Metric label="결성액" value={fmtShortWon(f.raisedAmount)} />
                      <Metric label="누적 분배" value={fmtShortWon(distributed)} />
                      <Metric label="회수율" value={`${pct}%`} tone="primary" />
                    </div>

                    <div className="mt-4">
                      <ProgressBar
                        value={Math.min(100, pct)}
                        tone={pct >= 100 ? 'primary-trust' : 'primary-amber'}
                      />
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--ink-tertiary)] mono">
                        <span>회수 진행 {Math.min(100, pct)}%</span>
                        <span>{f.deals.length}개 매물</span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* V3-10 — 4채 EXIT 매칭 보드 */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">EXIT 4채 매칭 보드</div>
              <h2 className="t-card-title mt-1.5">Acquire · Fello · Thrive · GC</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="lavender">총 {prospects.length}건</Pill>
          </div>
          <div className="space-y-4">
            <AddProspectForm deals={gpDeals} />
            <ProspectBoard prospects={prospects} isAdmin />
          </div>
        </section>

        {/* EXIT 시뮬레이터 */}
        <section className="mt-10">
          <WaterfallSimulator
            defaultSaleAmount={defaultSale}
            raised={defaultFund ? Number(defaultFund.raisedAmount) : 3_000_000_000}
            rbiCapMultiple={defaultFund ? defaultFund.rbiCapMultiple : 1.5}
            carryRate={0.2}
            fundName={defaultFund?.name ?? '(시뮬레이션 펀드)'}
          />
        </section>

        {/* 진행 중 EXIT */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">진행 중 EXIT</div>
              <h2 className="t-card-title mt-1.5">매각 협상 · 실사 단계</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="lavender">{activeExits.length}건</Pill>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activeExits.map((x) => (
              <Card key={x.id} className="p-5">
                <div className="flex items-center gap-2">
                  <Pill tone="warn" dot>
                    {x.status}
                  </Pill>
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    매수자 후보 {x.buyerCandidates}
                  </span>
                </div>
                <h3 className="t-card-title mt-2">{x.projectName}</h3>
                <div className="t-caption text-[var(--ink-subtle)] mt-1">
                  {x.fundName}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Metric
                    label="예상 분배"
                    value={fmtShortWon(x.expectedProceeds)}
                    tone="amber"
                  />
                  <Metric label="진척도" value={`${x.progressPct}%`} tone="primary" />
                </div>

                <div className="mt-4">
                  <ProgressBar value={x.progressPct} tone="primary-amber" />
                </div>

                <div className="mt-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3">
                  <div className="t-caption text-[var(--ink-tertiary)]">다음 마일스톤</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[13px] text-[var(--ink)]">{x.nextMilestone}</span>
                    <span className="mono text-[12px] text-[var(--ink-muted)]">
                      {fmtDateKo(x.nextMilestoneAt)}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 청산 펀드 history */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">청산 펀드 히스토리</div>
              <h2 className="t-card-title mt-1.5">종결된 펀드 ({closedFunds.length})</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="neutral">
              평균 IRR{' '}
              {closedFunds.length === 0
                ? '—'
                : Math.round(
                    (closedFunds.reduce((a, c) => a + c.irr, 0) / closedFunds.length) * 100,
                  ) + '%'}
            </Pill>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--hairline)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    펀드명
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    청산일
                  </th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    결성액
                  </th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    총 분배
                  </th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    배수
                  </th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    IRR
                  </th>
                </tr>
              </thead>
              <tbody>
                {closedFunds.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                  >
                    <td className="py-3 px-5 text-[var(--ink)]">{c.fundName}</td>
                    <td className="py-3 px-3 mono text-[12px] text-[var(--ink-muted)]">
                      {fmtDateKo(c.closedAt)}
                    </td>
                    <td className="py-3 px-3 text-right mono">
                      {fmtShortWon(c.raisedAmount)}
                    </td>
                    <td className="py-3 px-3 text-right mono text-[var(--gp-trust)]">
                      {fmtShortWon(c.totalDistributed)}
                    </td>
                    <td className="py-3 px-3 text-right mono">{c.multiple.toFixed(1)}x</td>
                    <td className="py-3 px-5 text-right">
                      <Pill tone={c.irr >= 0.3 ? 'success' : c.irr >= 0.15 ? 'lavender' : 'neutral'}>
                        {Math.round(c.irr * 100)}%
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      </div>
    </>
  );
}

function Metric({
  label,
  value,
  tone = 'ink',
}: {
  label: string;
  value: string;
  tone?: 'ink' | 'primary' | 'amber';
}) {
  const color =
    tone === 'primary'
      ? 'text-[var(--primary)]'
      : tone === 'amber'
        ? 'text-[var(--try-amber)]'
        : 'text-[var(--ink)]';
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[15px] font-semibold mt-1 ${color}`}>{value}</div>
    </div>
  );
}
