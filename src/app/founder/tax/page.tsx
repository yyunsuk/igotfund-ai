import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { KpiCard } from '@/components/ui/kpi-card';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { CASE_LABEL } from '@/lib/labels';
import { getFounderTax, TAX_KIND_LABEL, TAX_STATUS_PILL } from './_lib/data';
import { requestAccountantConsult } from './_lib/actions';

export const dynamic = 'force-dynamic';

export default async function FounderTaxPage() {
  const data = await getFounderTax();
  if (!data) {
    return (
      <EmptyShell
        workspace="founder"
        breadcrumbs={['founder', '정산·세무']}
        message="창업가 계정을 확인할 수 없습니다."
      />
    );
  }
  const { founder, revenueRows, schedules, accountants, ytdGross, ytdVat, ytdNet, upcoming } = data;
  const today = new Date();

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '정산·세무']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>정산·세무</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">정산·세무 자동화</h1>
          {founder.founderCase && (
            <Pill tone="success" dot>
              {CASE_LABEL[founder.founderCase as keyof typeof CASE_LABEL] ?? founder.founderCase}
            </Pill>
          )}
        </div>
        <p className="t-subhead mt-3 max-w-[760px]">
          매출 / 부가세 / 사업소득세 자동 계산. 세무사 매칭 시 모든 신고 자동.
        </p>

        {/* KPI strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="YTD 총매출" value={fmtShortWon(ytdGross)} sub={`${revenueRows.length}개월 누계`} />
          <KpiCard label="VAT 부담" value={fmtShortWon(ytdVat)} sub="공급가액 10%" />
          <KpiCard label="YTD 순매출" value={fmtShortWon(ytdNet)} sub="VAT 제외" tone="success" />
          <KpiCard
            label="향후 납부 예상"
            value={fmtShortWon(upcoming)}
            sub="VAT + 종합소득세"
            tone="warn"
          />
        </div>

        <div className="mt-10 grid lg:grid-cols-3 gap-6">
          {/* 매출 history */}
          <div className="lg:col-span-2">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">REVENUE</div>
            <h2 className="t-card-title mb-4">매출 자동 분류</h2>
            <Card className="overflow-hidden">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="bg-[var(--canvas)]">
                    <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">월</th>
                    <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">출처</th>
                    <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">총액</th>
                    <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">VAT</th>
                    <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">순매출</th>
                  </tr>
                </thead>
                <tbody>
                  {revenueRows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                    >
                      <td className="py-3 px-5 mono text-[12px] text-[var(--ink-muted)]">
                        {r.month}
                      </td>
                      <td className="py-3 px-3 text-[var(--ink-muted)]">{r.source}</td>
                      <td className="py-3 px-3 mono text-right text-[var(--ink)]">
                        {fmtShortWon(r.gross)}
                      </td>
                      <td className="py-3 px-3 mono text-right text-[var(--warning)]">
                        {fmtShortWon(r.vat)}
                      </td>
                      <td className="py-3 px-5 mono text-right text-[var(--success)] font-medium">
                        {fmtShortWon(r.net)}
                      </td>
                    </tr>
                  ))}
                  {revenueRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[var(--ink-subtle)]">
                        매출 기록이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Card>
          </div>

          {/* 신고 일정 */}
          <div>
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">SCHEDULE</div>
            <h2 className="t-card-title mb-4">신고·납부 일정</h2>
            <div className="space-y-3">
              {schedules.map((s) => {
                const days = Math.ceil((s.dueAt.getTime() - today.getTime()) / 86_400_000);
                const pill = TAX_STATUS_PILL[s.status];
                return (
                  <Card key={s.id} className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Pill tone={pill.tone} dot>
                        {pill.label}
                      </Pill>
                      <span className="t-caption text-[var(--ink-subtle)]">
                        {TAX_KIND_LABEL[s.kind]}
                      </span>
                      <div className="flex-1" />
                      <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                        {days > 0 ? `D-${days}` : `+${-days}일`}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="t-caption mono text-[var(--ink-muted)]">
                        {fmtDateKo(s.dueAt)}
                      </span>
                      {s.amountKrw && (
                        <span className="mono text-[16px] font-semibold text-[var(--ink)]">
                          {fmtShortWon(s.amountKrw)}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 t-caption text-[var(--ink-subtle)]">{s.title}</p>
                    {s.note && (
                      <p className="mt-1 t-caption text-[var(--ink-tertiary)]">{s.note}</p>
                    )}
                  </Card>
                );
              })}
              {schedules.length === 0 && (
                <Card className="p-6 text-center text-[13px] text-[var(--ink-subtle)]">
                  예정된 신고가 없습니다.
                </Card>
              )}
            </div>
          </div>
        </div>

        {/* 세무사 매칭 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">ACCOUNTANT MATCH</div>
            <h2 className="t-card-title">세무사 매칭 (선택)</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              매칭 score 기준 — 부가세·종합소득세·법인세 일임
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {accountants.map((a) => (
              <Card key={a.id} className="p-5">
                <div className="flex items-baseline gap-2">
                  <span className="text-[14px] font-semibold text-[var(--ink)]">{a.name}</span>
                  <span className="t-caption text-[var(--ink-subtle)]">· {a.firmName}</span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="mono text-[14px] text-[var(--try-amber)]">★</span>
                  <span className="mono text-[14px] font-semibold text-[var(--ink)]">
                    {a.matchScore}
                  </span>
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    매칭 score
                  </span>
                </div>
                <p className="mt-2 text-[12px] text-[var(--ink-muted)]">
                  {a.specialty} · {a.yearsExp}년차
                </p>
                <p className="mt-2 text-[12px] text-[var(--ink-muted)] leading-relaxed">
                  {a.introLine}
                </p>
                <div className="mt-4 mono text-[18px] font-semibold text-[var(--primary)]">
                  {fmtShortWon(a.hourlyKrw)}{' '}
                  <span className="text-[12px] font-normal text-[var(--ink-subtle)]">/시간</span>
                </div>
                <form action={requestAccountantConsult} className="mt-4">
                  <input type="hidden" name="accountantId" value={a.id} />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    className="w-full justify-center"
                  >
                    상담 요청
                  </Button>
                </form>
              </Card>
            ))}
          </div>
        </section>

        {/* Case 안내 */}
        <Card className="mt-10 p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">YOUR TAX CASE</div>
          <h3 className="t-card-title mb-4">
            {founder.founderCase
              ? CASE_LABEL[founder.founderCase as keyof typeof CASE_LABEL]
              : 'Case 미분류'}
          </h3>
          <div className="grid md:grid-cols-3 gap-4 text-[13px]">
            <div>
              <div className="t-eyebrow text-[var(--success)] mb-2">현재 적용</div>
              <ul className="space-y-1.5 text-[var(--ink-muted)]">
                <li>· 사업소득세 자동 계산</li>
                <li>· 부가세 분기 자동 신고</li>
                <li>· RBI 분배 시 사업소득 합산</li>
                <li>· 5월 종합소득세 자동 신고</li>
              </ul>
            </div>
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">Case B (아이디어)</div>
              <ul className="space-y-1.5 text-[var(--ink-tertiary)]">
                <li>· 매출 0 — 비과세</li>
                <li>· RBI 분배만 사업소득 신고</li>
                <li>· 부가세 의무 없음</li>
              </ul>
            </div>
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">Case C (MVP·법인有)</div>
              <ul className="space-y-1.5 text-[var(--ink-tertiary)]">
                <li>· 법인세 (22%) 자동</li>
                <li>· VAT 분기 신고</li>
                <li>· RBI 분배 = 매출 합산</li>
                <li>· 4대보험 자동 처리</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
