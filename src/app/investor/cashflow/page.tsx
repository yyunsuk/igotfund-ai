// 분배 캐시 — RBI 분배 history table + 다음 분배 예정 + 분기 필터
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtDateKo, fmtQuarter } from '@/lib/formatters';
import { getPortfolio, buildCashflowSeries, computeSnapshot } from '../portfolio/_lib/data';
import { CashflowChart } from '../portfolio/_components/CashflowChart';
import { QuarterFilter } from './_components/quarter-filter';

export const dynamic = 'force-dynamic';

export default async function CashflowPage({
  searchParams,
}: {
  searchParams: Promise<{ quarter?: string }>;
}) {
  const sp = await searchParams;
  const quarterFilter = sp.quarter;
  const portfolio = await getPortfolio();
  if (!portfolio) {
    return (
      <>
        <TopBar workspace="lp" breadcrumbs={['investor', '분배 캐시']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">데이터 없음</div>
      </>
    );
  }
  const snap = computeSnapshot(portfolio);
  const series = buildCashflowSeries(portfolio);
  const allDistRaw = portfolio.commitments
    .flatMap((c) =>
      c.distributions.map((d) => ({
        id: d.id,
        fund: c.fund.name,
        fundSlug: c.fund.slug,
        kind: d.kind,
        amount: d.amount.toString(),
        paidAt: d.paidAt,
        note: d.note,
        quarter: fmtQuarter(d.paidAt),
      })),
    )
    .sort((a, b) => +b.paidAt - +a.paidAt);

  // 분기 후보 (최신순 unique)
  const quarters = Array.from(new Set(allDistRaw.map((d) => d.quarter)));
  const allDist = quarterFilter ? allDistRaw.filter((d) => d.quarter === quarterFilter) : allDistRaw;

  // 다음 RBI 분배 예정 (가장 최근 분배 + 90일)
  const lastPaid = allDistRaw[0]?.paidAt;
  const nextRbiDate = lastPaid ? new Date(lastPaid.getTime() + 90 * 86_400_000) : null;
  const nextRbiDDay = nextRbiDate
    ? Math.max(0, Math.ceil((nextRbiDate.getTime() - Date.now()) / 86_400_000))
    : null;
  // 평균 분배액 기준 예상
  const avgAmount = allDistRaw.length
    ? allDistRaw.reduce((acc, d) => acc + BigInt(d.amount), BigInt(0)) / BigInt(allDistRaw.length)
    : BigInt(0);

  // upcoming refund (next year 5월)
  const nextRefunds = portfolio.commitments
    .filter((c) => c.expectedTaxRefund && c.fundedAt)
    .map((c) => ({
      id: c.id,
      fund: c.fund.name,
      amount: c.expectedTaxRefund!.toString(),
      due: new Date(c.fundedAt!.getFullYear() + 1, 4, 31),
    }));

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '분배 캐시']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>P3b 하위 — 분배 캐시 흐름</MemoNote>
        <h1 className="t-display-md mt-5">RBI 분배 + 종합소득세 환급</h1>
        <p className="t-subhead mt-3">
          누계 분배 {fmtShortWon(snap.totalDistribution)} · 환급 예정 {fmtShortWon(snap.totalRefund)}
        </p>

        <div className="mt-8 grid lg:grid-cols-3 gap-5">
          <Card className="p-6 lg:col-span-2">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">12개월 캐시플로우</div>
            <h2 className="t-card-title mt-1">월별 분배 + 환급</h2>
            <CashflowChart data={series} />
          </Card>

          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">5월 환급 예정</div>
            <h2 className="t-card-title mt-1">자동 처리</h2>
            <ul className="mt-4 space-y-2">
              {nextRefunds.map((r) => (
                <li key={r.id} className="rounded-md bg-[var(--canvas)] border border-[var(--hairline)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium">{r.fund}</span>
                    <span className="mono text-[14px] text-[var(--try-amber)]">
                      {fmtShortWon(BigInt(r.amount))}
                    </span>
                  </div>
                  <div className="t-caption text-[var(--ink-subtle)] mt-1">
                    {fmtDateKo(r.due)} 신고 시
                  </div>
                </li>
              ))}
              {nextRefunds.length === 0 && (
                <li className="text-[12px] text-[var(--ink-subtle)]">예정된 환급이 없습니다.</li>
              )}
            </ul>
          </Card>
        </div>

        {/* 다음 RBI 예정 */}
        {nextRbiDate && (
          <Card className="mt-6 p-5 border-[var(--try-amber)] bg-[rgba(255,184,0,0.05)]">
            <div className="flex items-baseline gap-3">
              <Pill tone="amber" dot>
                다음 RBI 분배 예정
              </Pill>
              <span className="t-caption text-[var(--ink-subtle)]">
                평균 분배액 기반 예측 · 실 분배는 매물 매출에 따라 변동
              </span>
              <div className="flex-1" />
              <span className="mono text-[12px] text-[var(--ink-tertiary)]">
                {fmtDateKo(nextRbiDate)}
              </span>
              <span className="mono text-[20px] font-semibold text-[var(--try-amber)]">
                {fmtShortWon(avgAmount)}
              </span>
              {nextRbiDDay != null && (
                <span className="mono text-[14px] text-[var(--warning)]">D-{nextRbiDDay}</span>
              )}
            </div>
          </Card>
        )}

        <Card className="mt-5 overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--hairline)] flex items-center gap-3 flex-wrap">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">DISTRIBUTION LOG</div>
              <h2 className="t-card-title mt-1">분배 history</h2>
            </div>
            <div className="flex-1" />
            <QuarterFilter quarters={quarters} />
            <span className="t-caption mono text-[var(--ink-subtle)]">
              {allDist.length}건 · 정시률 99%
            </span>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">날짜</th>
                <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">펀드</th>
                <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">종류</th>
                <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">메모</th>
                <th className="text-right py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">금액</th>
              </tr>
            </thead>
            <tbody>
              {allDist.map((d) => (
                <tr
                  key={d.id}
                  className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                >
                  <td className="py-3 px-6 mono text-[12px]">{fmtDateKo(d.paidAt)}</td>
                  <td className="py-3 px-3 text-[var(--ink-muted)]">{d.fund}</td>
                  <td className="py-3 px-3">
                    <Pill tone="success">{d.kind}</Pill>
                  </td>
                  <td className="py-3 px-3 text-[var(--ink-subtle)] truncate max-w-[300px]">
                    {d.note ?? '—'}
                  </td>
                  <td className="py-3 px-6 mono text-right text-[var(--success)] font-medium">
                    +{fmtShortWon(BigInt(d.amount))}
                  </td>
                </tr>
              ))}
              {allDist.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-[var(--ink-subtle)] text-[13px]"
                  >
                    아직 분배 내역이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
