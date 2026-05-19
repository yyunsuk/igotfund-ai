// P6 · 매물 인박스 + LLM DD 노트 (2-pane)
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon } from '@/lib/formatters';
import { DealStage } from '@prisma/client';
import { getInboxData, getDdNote } from './_lib/data';
import { DealQueue } from './_components/DealQueue';
import { DdNoteTypewriter } from './_components/DdNoteTypewriter';
import { StageActions } from './_components/StageActions';
import { generateDdNote } from './actions';

export const dynamic = 'force-dynamic';

const STAGE_LABEL: Record<DealStage | 'ALL', string> = {
  ALL: '전체',
  SCREENING: '스크리닝',
  DD: 'DD',
  NEGOTIATING: '협상',
  COMMITTED: '확정',
  PASSED: '거절',
};

const STAGE_LIST: (DealStage | 'ALL')[] = [
  'ALL',
  'SCREENING',
  'DD',
  'NEGOTIATING',
  'COMMITTED',
  'PASSED',
];

const CASE_LABEL: Record<string, string> = {
  A_REVENUE_NO_CORP: 'Case A',
  B_IDEA_TRACK: 'Case B',
  C_MVP_CORP: 'Case C',
  MATURE: 'Mature',
};

export default async function DealInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; deal?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const stageFilter = (sp.stage as DealStage | 'ALL' | undefined) ?? 'ALL';
  const data = await getInboxData(stageFilter === 'ALL' ? undefined : stageFilter);
  if (!data) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '매물 인박스']} />
        <div className="flex-1 p-12 text-center">GP 정보 없음</div>
      </>
    );
  }
  const { gp, statuses, counts } = data;

  // Search filter (server-side)
  const q = sp.q?.toLowerCase().trim() ?? '';
  const filtered = q
    ? statuses.filter(
        (s) =>
          s.deal.companyName.toLowerCase().includes(q) ||
          s.deal.domain.toLowerCase().includes(q),
      )
    : statuses;

  // Active deal selection
  const activeStatus =
    filtered.find((s) => s.deal.slug === sp.deal) ?? filtered[0] ?? null;
  const ddNote = activeStatus ? await getDdNote(activeStatus.dealId, gp.id) : null;

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '매물 인박스']} />
      <div className="flex-1 px-6 py-6 max-w-[1440px] mx-auto w-full">
        <div className="mb-4 flex items-center gap-3">
          <MemoNote>P6 — 매물 인박스 + LLM DD</MemoNote>
          <div className="flex-1" />
          <Pill tone="gp">{gp.name} GP 시점</Pill>
        </div>

        {/* stage tabs */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {STAGE_LIST.map((s) => {
            const active = s === stageFilter;
            return (
              <Link
                key={s}
                href={`/admin/deal-inbox?stage=${s}`}
                className={`px-3 py-1.5 rounded-md text-[13px] border transition-colors ${
                  active
                    ? 'bg-[var(--surface-3)] text-[var(--ink)] border-[var(--gp-trust)]'
                    : 'bg-[var(--surface-1)] text-[var(--ink-subtle)] border-[var(--hairline)] hover:text-[var(--ink)]'
                }`}
              >
                {STAGE_LABEL[s]}{' '}
                <span className="mono ml-1 text-[11px] text-[var(--ink-tertiary)]">
                  {counts[s]}
                </span>
              </Link>
            );
          })}
          <div className="flex-1" />
          <form className="flex">
            <input
              type="search"
              name="q"
              defaultValue={sp.q ?? ''}
              placeholder="회사명 / 도메인 검색"
              className="px-3 py-1.5 rounded-md text-[13px] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--gp-trust)] outline-none"
            />
            {stageFilter !== 'ALL' && <input type="hidden" name="stage" value={stageFilter} />}
            {activeStatus && <input type="hidden" name="deal" value={activeStatus.deal.slug} />}
          </form>
        </div>

        {/* 2-pane */}
        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-4">
          <DealQueue
            items={filtered.map((s) => ({
              id: s.id,
              dealId: s.dealId,
              slug: s.deal.slug,
              companyName: s.deal.companyName,
              oneLiner: s.deal.oneLiner,
              domain: s.deal.domain,
              caseType: s.deal.caseType,
              caseLabel: CASE_LABEL[s.deal.caseType] ?? s.deal.caseType,
              stage: s.stage,
              stageLabel: STAGE_LABEL[s.stage],
              score: s.score,
              starred: s.starred,
              founder: s.deal.founder.name,
              mrr: s.deal.mrrKrw?.toString() ?? null,
              growth: s.deal.mrrGrowth30d,
            }))}
            activeSlug={activeStatus?.deal.slug ?? null}
            currentStage={stageFilter}
          />

          {activeStatus ? (
            <div>
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  <Pill tone="lavender">{activeStatus.deal.domain}</Pill>
                  <Pill tone="neutral">
                    {CASE_LABEL[activeStatus.deal.caseType] ?? activeStatus.deal.caseType}
                  </Pill>
                  <Pill tone="gp" dot>
                    {STAGE_LABEL[activeStatus.stage]}
                  </Pill>
                  <div className="flex-1" />
                  <span className="mono text-[12px] text-[var(--ink-subtle)]">
                    GP score{' '}
                    <span className="text-[var(--gp-trust)] text-[14px] font-semibold">
                      {activeStatus.score ?? '—'}
                    </span>
                    /100
                  </span>
                </div>
                <h1 className="t-display-md mt-1">{activeStatus.deal.companyName}</h1>
                <p className="t-subhead mt-2">{activeStatus.deal.oneLiner}</p>

                <div className="mt-5 grid grid-cols-4 gap-3">
                  <Metric
                    label="MRR"
                    value={
                      activeStatus.deal.mrrKrw
                        ? fmtShortWon(activeStatus.deal.mrrKrw)
                        : '—'
                    }
                    sub={
                      activeStatus.deal.mrrGrowth30d != null
                        ? `+${activeStatus.deal.mrrGrowth30d.toFixed(1)}% MoM`
                        : ''
                    }
                  />
                  <Metric
                    label="유료 사용자"
                    value={activeStatus.deal.paidUsers?.toLocaleString('ko-KR') ?? '—'}
                  />
                  <Metric
                    label="라운드"
                    value={activeStatus.deal.roundType}
                    sub={
                      activeStatus.deal.roundSize
                        ? fmtShortWon(activeStatus.deal.roundSize)
                        : ''
                    }
                  />
                  <Metric
                    label="밸류"
                    value={
                      activeStatus.deal.valuation
                        ? fmtShortWon(activeStatus.deal.valuation)
                        : '—'
                    }
                  />
                </div>

                {/* demo embed placeholder */}
                <div className="mt-6 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4 flex items-center gap-3">
                  <div className="h-12 w-12 rounded-md bg-[var(--surface-2)] flex items-center justify-center mono text-[var(--try-amber)]">
                    ▶
                  </div>
                  <div className="flex-1">
                    <div className="text-[13px] font-medium">1분 데모 임베드</div>
                    <div className="t-caption text-[var(--ink-subtle)]">
                      {activeStatus.deal.demoUrl ?? '데모 준비 중'}
                    </div>
                  </div>
                  <Button variant="secondary" size="sm">
                    데모 열기
                  </Button>
                </div>

                <hr className="hr my-6" />

                <StageActions dealId={activeStatus.dealId} currentStage={activeStatus.stage} />
              </Card>

              {ddNote ? (
                <Card className="mt-4 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Pill tone="lavender">LLM DD 노트</Pill>
                    <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                      {ddNote.llmModel ?? 'mock'}
                    </span>
                    <div className="flex-1" />
                    <Pill
                      tone={
                        ddNote.recommendation === 'INVEST'
                          ? 'success'
                          : ddNote.recommendation === 'PASS'
                            ? 'danger'
                            : 'warn'
                      }
                      dot
                    >
                      {ddNote.recommendation}
                    </Pill>
                  </div>
                  <DdNoteTypewriter
                    sections={[
                      { heading: 'Thesis fit', body: ddNote.thesis },
                      { heading: 'Market', body: ddNote.market },
                      { heading: 'Product', body: ddNote.product },
                      { heading: 'Team', body: ddNote.team },
                      { heading: 'Risks', body: ddNote.risks },
                    ]}
                  />
                </Card>
              ) : (
                <Card className="mt-4 p-8 text-center">
                  <Pill tone="neutral">LLM DD 노트 미생성</Pill>
                  <p className="t-caption mt-3 text-[var(--ink-subtle)]">
                    이 매물의 DD 노트는 아직 생성되지 않았습니다. Claude Opus 4.7이 강점·약점·리스크를
                    분석합니다.
                  </p>
                  <form action={generateDdNote} className="mt-4">
                    <input type="hidden" name="dealId" value={activeStatus.dealId} />
                    <Button type="submit" variant="primary" size="sm">
                      LLM DD 노트 생성
                    </Button>
                  </form>
                </Card>
              )}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <p className="t-subhead text-[var(--ink-subtle)]">
                매물을 선택하세요.
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[16px] font-semibold mt-1">{value}</div>
      {sub && <div className="t-caption text-[var(--success)] mt-0.5">{sub}</div>}
    </div>
  );
}
