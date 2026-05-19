// 분기 IR raw data (F11) + LLM 자동 draft 생성 — PRD v3 V3-3
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtDateKo } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';
import { submitQuarterReport } from './_lib/actions';

export const dynamic = 'force-dynamic';

function currentQuarter(): string {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) + 1;
  return `${now.getFullYear()} Q${q}`;
}

export default async function FounderIrPage() {
  const founderId = await getCurrentFounderId();
  const founder = founderId
    ? await prisma.user.findUnique({
        where: { id: founderId },
        include: {
          foundedDeals: {
            include: {
              fundDeals: {
                include: {
                  fund: {
                    include: {
                      irReports: { orderBy: { createdAt: 'desc' }, take: 4 },
                    },
                  },
                },
              },
            },
          },
        },
      })
    : null;
  const deal = founder?.foundedDeals[0];
  const reports =
    deal?.fundDeals.flatMap((fd) =>
      fd.fund.irReports.map((r) => ({ ...r, fund: fd.fund })),
    ) ?? [];

  const quarter = currentQuarter();
  const currentReport = deal
    ? await prisma.founderQuarterReport.findUnique({
        where: { dealId_quarter: { dealId: deal.id, quarter } },
      })
    : null;
  const hasDraft = !!currentReport?.draftSummary;

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '분기 IR']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1100px] mx-auto w-full">
        <MemoNote>F11 — 분기 raw data + LLM 자동 draft</MemoNote>
        <h1 className="t-display-md mt-5">분기 raw data 제출</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          창업가는 매출·KPI·하이라이트·코멘트만 제공. 제출 즉시 Claude Opus 4.7이 LP-facing
          <strong> draft</strong>를 생성하고, <strong>GP가 검토·수정·승인 후</strong> LP에게
          배포합니다. auto-send 차단.
        </p>

        {!deal ? (
          <Card className="mt-8 p-8 text-center">
            <Pill tone="warn">매물 미등재</Pill>
            <p className="t-subhead mt-3 text-[var(--ink-muted)]">
              먼저 매물을 등재하면 분기 raw data 제출이 가능합니다.
            </p>
          </Card>
        ) : (
          <div className="mt-8 grid lg:grid-cols-[1fr_360px] gap-6">
            <div className="space-y-4">
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Pill tone={hasDraft ? 'success' : 'warn'} dot>
                    {hasDraft ? 'draft 생성됨' : '초안 작성 중'}
                  </Pill>
                  <span className="t-caption mono text-[var(--ink-subtle)]">{quarter}</span>
                  <div className="flex-1" />
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    {deal.companyName}
                  </span>
                </div>
                <h2 className="t-headline">{quarter} raw data</h2>

                <form action={submitQuarterReport} className="mt-4">
                  <input type="hidden" name="dealId" value={deal.id} />
                  <input type="hidden" name="quarter" value={quarter} />

                  <RawDataField label="MRR / ARR (이번 분기 종료)">
                    <input
                      name="mrr"
                      defaultValue={currentReport?.mrrText ?? ''}
                      className="mono w-full bg-[var(--canvas)] border border-[var(--hairline)] rounded-md px-3 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--try-amber)] outline-none"
                      placeholder="예: ₩720만 / ₩8,640만"
                    />
                  </RawDataField>
                  <RawDataField label="유료 사용자 증감">
                    <input
                      name="paidUsers"
                      defaultValue={currentReport?.paidUsersText ?? ''}
                      className="mono w-full bg-[var(--canvas)] border border-[var(--hairline)] rounded-md px-3 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--try-amber)] outline-none"
                      placeholder="예: +124명 (412 → 536)"
                    />
                  </RawDataField>
                  <RawDataField label="이번 분기 하이라이트 (1줄)">
                    <input
                      name="highlight"
                      defaultValue={currentReport?.highlight ?? ''}
                      className="w-full bg-[var(--canvas)] border border-[var(--hairline)] rounded-md px-3 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--try-amber)] outline-none"
                      placeholder="예: Slack 워크스페이스 채택 3건"
                    />
                  </RawDataField>
                  <RawDataField label="GP에게 코멘트">
                    <textarea
                      name="comment"
                      rows={4}
                      defaultValue={currentReport?.comment ?? ''}
                      className="w-full bg-[var(--canvas)] border border-[var(--hairline)] rounded-md px-3 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--try-amber)] outline-none resize-none"
                      placeholder="다음 분기 plan, 도움 필요한 부분 등 — GP가 LP-facing 으로 가공"
                    />
                  </RawDataField>

                  <div className="mt-4 flex items-center gap-2">
                    <Button type="submit" variant="primary" size="md">
                      {hasDraft ? 'draft 재생성' : 'raw data 제출 + AI draft 생성'}
                    </Button>
                  </div>
                  <p className="t-caption text-[var(--ink-tertiary)] mt-3">
                    제출 즉시 Claude Opus 4.7이 GP-facing draft 4축(summary·highlights·risks·plan)을
                    생성합니다. GP 승인 전 LP 발송 차단.
                  </p>
                </form>
              </Card>

              {hasDraft && currentReport && (
                <Card className="p-6 border-[rgba(94,106,210,0.3)]">
                  <div className="flex items-center gap-2 mb-4">
                    <Pill tone="lavender">AI 자동 작성 draft</Pill>
                    <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                      {currentReport.draftModel ?? 'mock'}
                    </span>
                    <div className="flex-1" />
                    <Pill tone="warn" dot>
                      GP 검토 대기
                    </Pill>
                  </div>
                  <DraftSection title="Summary" body={currentReport.draftSummary} />
                  <DraftSection title="Highlights" body={currentReport.draftHighlights} />
                  <DraftSection title="Risks" body={currentReport.draftRisks} />
                  <DraftSection title="Next Quarter Plan" body={currentReport.draftNextPlan} />
                  <div className="mt-4 pt-3 border-t border-[var(--hairline)] flex items-center justify-between">
                    <span className="t-caption text-[var(--ink-tertiary)]">
                      생성 {currentReport.draftAt ? fmtDateKo(currentReport.draftAt) : '—'} ·
                      status {currentReport.status}
                    </span>
                    <span className="t-caption text-[var(--ink-subtle)]">
                      GP 검토 후 LP에게 발송됩니다 (auto-send 차단)
                    </span>
                  </div>
                </Card>
              )}
            </div>

            <aside className="space-y-4">
              <Card className="p-5">
                <div className="t-eyebrow text-[var(--ink-tertiary)]">미팅·Q&A 요청 (분기)</div>
                <div className="mono text-[36px] font-semibold mt-2 text-[var(--try-amber)]">3</div>
                <p className="t-caption text-[var(--ink-subtle)] mt-1">
                  모두 GP가 필터 — 창업가 시간 보호
                </p>
              </Card>

              <Card className="p-5">
                <div className="t-eyebrow text-[var(--ink-tertiary)]">GP 작성 IR (배포됨)</div>
                <ul className="mt-3 space-y-2">
                  {reports.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-md bg-[var(--canvas)] border border-[var(--hairline)] p-3"
                    >
                      <div className="flex items-center gap-2 text-[12px]">
                        <Pill tone="gp">{r.quarter}</Pill>
                        <span className="font-medium truncate">{r.fund.name}</span>
                      </div>
                      <div className="t-caption mt-1 text-[var(--ink-subtle)] line-clamp-2">
                        {r.body}
                      </div>
                      <div className="t-caption mt-1 text-[var(--ink-tertiary)]">
                        {r.publishedAt ? fmtDateKo(r.publishedAt) : '미발행'}
                      </div>
                    </li>
                  ))}
                  {reports.length === 0 && (
                    <li className="t-caption text-[var(--ink-subtle)]">
                      아직 배포된 IR이 없습니다.
                    </li>
                  )}
                </ul>
              </Card>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}

function RawDataField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-4">
      <label className="t-eyebrow text-[var(--ink-subtle)] block mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function DraftSection({ title, body }: { title: string; body: string | null }) {
  if (!body) return null;
  return (
    <div className="mt-4 first:mt-0">
      <div className="t-eyebrow text-[var(--primary)] mb-1.5">{title}</div>
      <p className="text-[13.5px] text-[var(--ink-muted)] leading-[1.65] whitespace-pre-wrap">
        {body}
      </p>
    </div>
  );
}
