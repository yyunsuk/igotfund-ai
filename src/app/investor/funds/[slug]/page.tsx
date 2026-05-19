// P2 · 펀드 페이지 (Agent Seed Fund 2026 외)
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtDateKo, fmtRelativeKo } from '@/lib/formatters';
import {
  getFundBySlug,
  getPastFundsByGp,
  daysUntil,
  fundedCommitmentCount,
  progressPct,
  statusMeta,
  trackLabel,
  domainLabel,
  stageMeta,
  anonymize,
} from './_lib/fund-data';
import { askFundQuestion } from './_lib/qa-actions';
import { FundHero } from './_components/fund-hero';
import { ThesisBlock } from './_components/thesis-block';
import { VehicleTerms } from './_components/vehicle-terms';
import { SectionHead } from './_components/section-head';

type QaTone = 'success' | 'warn' | 'danger';

const QA_MSG: Record<string, { tone: QaTone; text: string }> = {
  ok: { tone: 'success', text: '✓ 질문이 게시되었습니다. GP가 답변을 작성합니다.' },
  invalid: { tone: 'warn', text: '⚠ 질문은 5자 이상 입력해주세요.' },
  lp: { tone: 'danger', text: '✕ LP 인증이 필요합니다.' },
};

const QA_TONE_STYLE: Record<QaTone, { borderColor: string; background: string; color: string }> = {
  success: {
    borderColor: 'var(--success)',
    background: 'rgba(81,194,143,0.08)',
    color: 'var(--success)',
  },
  warn: {
    borderColor: 'var(--warning)',
    background: 'rgba(245,159,0,0.08)',
    color: 'var(--warning)',
  },
  danger: {
    borderColor: 'var(--danger)',
    background: 'rgba(229,72,77,0.08)',
    color: 'var(--danger)',
  },
};

export const dynamic = 'force-dynamic';

export default async function FundDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ qa?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const qaMsg = sp.qa ? QA_MSG[sp.qa] : null;
  const fund = await getFundBySlug(slug);
  if (!fund) notFound();
  const pastFunds = await getPastFundsByGp(fund.gp.id, fund.id);

  return (
    <>
      <TopBar
        workspace="lp"
        breadcrumbs={['investor', '펀드', fund.name]}
      />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <div>
          <MemoNote>P2 — 펀드 페이지</MemoNote>

          <div className="mt-6">
            <FundHero fund={fund} />
          </div>

          {/* thesis */}
          <section className="mt-10">
            <SectionHead
              eyebrow="GP THESIS"
              title="펀드 thesis"
              sub={`${domainLabel(fund.domain)} · ${trackLabel(fund.track)}`}
            />
            <Card className="p-6">
              <ThesisBlock text={fund.thesis} />
            </Card>
          </section>

          {/* vehicle */}
          <section className="mt-10">
            <SectionHead
              eyebrow="VEHICLE TERMS"
              title="비히클·조건"
              sub="청산우선 1x non-participating · 49인 한도 강제"
            />
            <VehicleTerms fund={fund} />
          </section>

          {/* try before invest */}
          <section className="mt-10">
            <SectionHead
              eyebrow="TRY BEFORE INVEST"
              title="펀드가 검토 중인 매물 1분 데모"
              sub="GP만 보는 anonymized 매물. 펀드 약정 후 회사명·상세 공개"
              right={
                <Pill tone="amber" dot>
                  체험 가능 1건
                </Pill>
              }
            />
            <div className="grid gap-4 md:grid-cols-2">
              {fund.deals.slice(0, 4).map((fd) => {
                const stage = stageMeta(fd.stage);
                return (
                  <Card key={fd.id} className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Pill tone={stage.tone} dot>
                        {stage.label}
                      </Pill>
                      <span className="t-caption">{fd.deal.domain}</span>
                    </div>
                    <div className="t-card-title mono">{anonymize(fd.deal.companyName)}</div>
                    <p className="text-[13px] text-[var(--ink-muted)] mt-2 line-clamp-2">
                      {fd.deal.blurb}
                    </p>

                    {fd.deal.demoUrl ? (
                      <div className="mt-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4 flex items-center gap-3">
                        <div className="h-10 w-10 rounded-md bg-[var(--surface-2)] flex items-center justify-center mono text-[var(--try-amber)]">
                          ▶
                        </div>
                        <div className="flex-1">
                          <div className="text-[12px] font-medium">1분 데모 임베드</div>
                          <div className="text-[11px] text-[var(--ink-subtle)]">
                            펀드 약정 후 직접 사용
                          </div>
                        </div>
                        <Button variant="secondary" size="sm">
                          미리보기
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-lg border border-dashed border-[var(--hairline)] p-4 text-center text-[12px] text-[var(--ink-tertiary)]">
                        데모 준비 중
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </section>

          {/* past funds */}
          {pastFunds.length > 0 && (
            <section className="mt-10">
              <SectionHead
                eyebrow="GP TRACK"
                title={`${fund.gp.name} GP의 과거 펀드 성과`}
                sub="동일 GP가 운영한 다른 펀드"
              />
              <div className="grid gap-3 md:grid-cols-3">
                {pastFunds.map((pf) => (
                  <Card key={pf.id} className="p-4">
                    <Pill tone={statusMeta(pf.status).tone} dot>
                      {statusMeta(pf.status).label}
                    </Pill>
                    <div className="t-card-title mt-3">{pf.name}</div>
                    <div className="mono text-[13px] text-[var(--ink-muted)] mt-2">
                      {fmtShortWon(pf.raisedAmount)}
                    </div>
                    <div className="t-caption text-[var(--ink-subtle)] mt-1">
                      투자 매물 {pf.deals.filter((d) => d.stage === 'COMMITTED').length}건
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* QA */}
          <section className="mt-10">
            <SectionHead
              eyebrow="LP Q&A"
              title="펀드 페이지 게시판"
              sub="GP가 직접 답변. 평균 응답 SLA 48h"
            />

            {qaMsg && (
              <div
                className="rounded-lg border p-3.5 mb-4 text-[13px]"
                style={QA_TONE_STYLE[qaMsg.tone]}
              >
                {qaMsg.text}
              </div>
            )}

            <Card className="p-5 mb-4">
              <form action={askFundQuestion} className="space-y-3">
                <input type="hidden" name="fundId" value={fund.id} />
                <input type="hidden" name="fundSlug" value={fund.slug} />
                <textarea
                  name="question"
                  rows={3}
                  required
                  minLength={5}
                  placeholder="펀드 thesis · 매물 검토 기준 · LP 권리 등 GP에게 직접 질문하세요"
                  className="w-full bg-[var(--canvas)] border border-[var(--hairline)] rounded-md px-3 py-2 text-[13px] text-[var(--ink)] focus:border-[var(--gp-trust)] outline-none resize-none"
                />
                <div className="flex items-center gap-2">
                  <p className="t-caption text-[var(--ink-tertiary)] flex-1">
                    질문은 다른 LP·GP에게 모두 공개됩니다. GP 응답 SLA 48시간.
                  </p>
                  <Button type="submit" variant="primary" size="sm">
                    질문 작성
                  </Button>
                </div>
              </form>
            </Card>

            <div className="space-y-3">
              {fund.qa.length === 0 && (
                <Card className="p-5 text-center text-[13px] text-[var(--ink-subtle)]">
                  아직 질문이 없습니다.
                </Card>
              )}
              {fund.qa.map((q) => (
                <Card key={q.id} className="p-5">
                  <div className="text-[14px] font-medium text-[var(--ink)] mb-2">
                    Q. {q.question}
                  </div>
                  {q.answer && (
                    <div className="rounded-lg bg-[var(--canvas)] border border-[var(--hairline)] p-3.5 mt-3">
                      <div className="t-eyebrow text-[var(--gp-trust)] mb-1.5">
                        {fund.gp.name} GP 답변
                      </div>
                      <div className="t-body text-[var(--ink-muted)]">{q.answer}</div>
                    </div>
                  )}
                  <div className="mt-2 t-caption text-[var(--ink-tertiary)]">
                    {fmtRelativeKo(q.askedAt)} · 답변 {q.answeredAt ? fmtDateKo(q.answeredAt) : '대기'}
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>

        {/* sticky CTA */}
        <aside className="lg:sticky lg:top-6 self-start">
          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-subtle)] mb-2">약정 시작</div>
            <div className="mono text-[28px] font-semibold text-[var(--ink)]">
              {fmtShortWon(fund.minCheck)}
            </div>
            <div className="t-caption text-[var(--ink-subtle)] mt-1">최소 약정액</div>
            <hr className="hr my-5" />
            <div className="space-y-2.5">
              <Row k="결성 진척" v={`${progressPct(fund.raisedAmount, fund.targetSize)}%`} />
              <Row
                k="LP n / 49"
                v={`${fundedCommitmentCount(fund.commitments)} / ${fund.maxLps}명`}
              />
              <Row k="D-day" v={`D-${daysUntil(fund.targetCloseAt)}`} />
              <Row k="존속" v={`${(fund.durationMonths / 12).toFixed(0)}년`} />
            </div>
            <div className="mt-5 space-y-2">
              <Button asChild variant="primary" size="lg" className="w-full justify-center">
                <Link href={`/investor/simulator?fund=${fund.slug}`}>
                  시뮬레이터로 환급액 보기
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="w-full justify-center">
                <Link href={`/investor/commitments?fund=${fund.slug}`}>약정 시작 →</Link>
              </Button>
            </div>
            <p className="t-caption text-[var(--ink-tertiary)] mt-4 leading-relaxed">
              3년 lock-up · GP 운용 일임 · 손실 가능 · 청약권유 출처 명시 · 환급은 5월 자동.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="t-caption text-[var(--ink-subtle)]">{k}</span>
      <span className="mono text-[13px] text-[var(--ink)]">{v}</span>
    </div>
  );
}
