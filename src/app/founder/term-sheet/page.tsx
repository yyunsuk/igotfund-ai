// /founder/term-sheet — Multi-GP Term Sheet 협상 (창업가 view)
// PRD F6 — 협상 상대 GP들 list, 단계별 진행 status, e-서명 mock.

import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtRelativeKo } from '@/lib/formatters';
import { STAGE_LABEL, STAGE_TONE } from '@/lib/labels';
import { getCurrentFounderWithDeals } from '../_lib/founder';

export const dynamic = 'force-dynamic';

type TsStage = '제출' | '검토' | '수정' | '확정';

const TS_TONE: Record<TsStage, 'lavender' | 'amber' | 'warn' | 'success'> = {
  제출: 'lavender',
  검토: 'amber',
  수정: 'warn',
  확정: 'success',
};

interface TsRow {
  id: string;
  gpName: string;
  gpScenario: string;
  fundName: string;
  stage: TsStage;
  valuation: bigint;
  round: string;
  responseSlaHours: number;
  dDay: number;
  dealStage: string;
}

// 협상 단계 추정: DealGpStatus.stage 기반
function inferTsStage(dealStage: string): TsStage {
  if (dealStage === 'NEGOTIATING') return '검토';
  if (dealStage === 'DD') return '제출';
  if (dealStage === 'COMMITTED') return '확정';
  return '수정';
}

export default async function FounderTermSheetPage() {
  const founder = await getCurrentFounderWithDeals();
  if (!founder) {
    return (
      <>
        <TopBar workspace="founder" breadcrumbs={['founder', 'Term Sheet']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">
          창업가 데이터 없음
        </div>
      </>
    );
  }

  const deal = founder.foundedDeals[0];
  // Multi-GP 협상: DealGpStatus + FundDeal 둘 다 활용
  const rows: TsRow[] =
    deal?.gpStatuses
      .filter((g) => g.stage === 'NEGOTIATING' || g.stage === 'DD' || g.stage === 'COMMITTED')
      .map((g, i) => ({
        id: g.id,
        gpName: g.gp.name,
        gpScenario: g.gp.gpScenario ?? '—',
        fundName: deal.fundDeals.find((fd) => fd.fund.gp.id === g.gp.id)?.fund.name ?? '검토 중',
        stage: inferTsStage(g.stage),
        valuation: deal.valuation ?? BigInt(5_000_000_000),
        round: deal.roundType,
        responseSlaHours: g.gp.gpResponseSlaHours ?? 48,
        // 잔여 D-day: SLA 시간 기준 mock
        dDay: Math.max(0, 14 - i * 3),
        dealStage: g.stage,
      })) ?? [];

  const totalNegotiating = rows.filter((r) => r.stage !== '확정').length;
  const totalConfirmed = rows.filter((r) => r.stage === '확정').length;
  const avgSla = rows.length
    ? Math.round(rows.reduce((acc, r) => acc + r.responseSlaHours, 0) / rows.length)
    : 0;

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', 'Term Sheet']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>F6 — Multi-GP Term Sheet 협상</MemoNote>
        <h1 className="t-display-md mt-5">Term Sheet 협상</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          여러 GP의 펀드와 동시 협상 가능. 청산우선 / 신주 + RBI 하이브리드. e-서명은 모두싸인 — 한국 법적 효력.
        </p>

        {/* 합계 KPI */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="진행 중 협상" value={`${totalNegotiating}건`} tone="amber" />
          <KpiCard label="확정 완료" value={`${totalConfirmed}건`} tone="success" />
          <KpiCard label="평균 GP 응답 SLA" value={`${avgSla}h`} />
          <KpiCard label="평균 협상 기간" value="12일" sub="제출→확정" />
        </div>

        {/* multi-GP 협상 table */}
        <Card className="mt-6 overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--hairline)]">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">MULTI-GP 협상</div>
            <h2 className="t-card-title mt-1">진행 중인 협상 {rows.length}건</h2>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">GP / 펀드</th>
                <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">TS 단계</th>
                <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">밸류에이션</th>
                <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">라운드</th>
                <th className="text-right py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">잔여 D-day</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[var(--ink-subtle)] text-[13px]">
                    아직 진행 중인 협상이 없습니다. 매물 등재 후 GP 검토를 기다려주세요.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]">
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--gp-trust)] text-white text-[12px]">
                          {r.gpName.slice(0, 1)}
                        </span>
                        <div>
                          <div className="text-[var(--ink)] font-medium">{r.gpName} GP</div>
                          <div className="t-caption text-[var(--ink-subtle)]">{r.fundName}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <Pill tone={TS_TONE[r.stage]} dot>
                        {r.stage}
                      </Pill>
                      <div className="t-caption text-[var(--ink-subtle)] mt-1">
                        {STAGE_LABEL[r.dealStage as keyof typeof STAGE_LABEL] ?? r.dealStage}
                      </div>
                    </td>
                    <td className="py-3 px-3 mono text-right">{fmtShortWon(r.valuation)}</td>
                    <td className="py-3 px-3 text-[var(--ink-muted)]">{r.round}</td>
                    <td className="py-3 px-6 text-right">
                      {r.stage !== '확정' ? (
                        <span className="mono text-[var(--warning)]">D-{r.dDay}</span>
                      ) : (
                        <Pill tone="success">완료</Pill>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* TS 표준 양식 */}
          <Card className="p-6 lg:col-span-2">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">표준 Term Sheet 양식</div>
            <h2 className="t-card-title">한국 시장 표준 — 청산우선 1x + RBI hybrid</h2>
            <ul className="mt-4 space-y-2.5 text-[13px] text-[var(--ink-muted)]">
              <li className="flex items-baseline gap-3">
                <span className="mono text-[11px] text-[var(--ink-tertiary)] min-w-[60px]">청산우선</span>
                <span>1x non-participating · LP 원금 우선 회수</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="mono text-[11px] text-[var(--ink-tertiary)] min-w-[60px]">RBI cap</span>
                <span>1.5x — LP 원금 × 1.5 회수 후 추가 분배 LP 80% / GP 20%</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="mono text-[11px] text-[var(--ink-tertiary)] min-w-[60px]">희석방지</span>
                <span>Weighted Average broad-based</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="mono text-[11px] text-[var(--ink-tertiary)] min-w-[60px]">drag/tag</span>
                <span>Drag-along 50% · Tag-along 100%</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="mono text-[11px] text-[var(--ink-tertiary)] min-w-[60px]">vesting</span>
                <span>창업가 4년 vesting + 1년 cliff</span>
              </li>
            </ul>
            <div className="mt-4 flex items-center gap-2">
              <Button variant="primary" size="md">
                기본 양식 다운로드 (PDF)
              </Button>
              <Button variant="ghost" size="md">
                법무 검토 의뢰
              </Button>
            </div>
          </Card>

          {/* Cal.com 미팅 mock */}
          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">예정 미팅 (Cal.com)</div>
            <ul className="space-y-2.5 mt-3">
              {MOCK_MEETINGS.map((m) => (
                <li
                  key={m.id}
                  className="rounded-md bg-[var(--canvas)] border border-[var(--hairline)] p-2.5"
                >
                  <div className="flex items-center gap-2 text-[12px]">
                    <Pill tone="gp">{m.gpName}</Pill>
                    <span className="t-caption text-[var(--ink-subtle)] ml-auto mono">{m.when}</span>
                  </div>
                  <div className="text-[12.5px] mt-1.5 text-[var(--ink-muted)]">{m.topic}</div>
                </li>
              ))}
            </ul>
            <Link
              href="https://cal.com"
              className="block t-caption text-[var(--gp-trust)] mt-3 hover:underline"
            >
              + 새 미팅 일정 추가 →
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'neutral' | 'amber' | 'success';
}) {
  const color =
    tone === 'amber'
      ? 'var(--try-amber)'
      : tone === 'success'
      ? 'var(--success)'
      : 'var(--ink)';
  return (
    <Card className="p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[24px] font-bold mt-2" style={{ color }}>
        {value}
      </div>
      {sub && <div className="t-caption text-[var(--ink-subtle)] mt-1">{sub}</div>}
    </Card>
  );
}

const MOCK_MEETINGS = [
  { id: '1', gpName: '정한울 GP', when: '5/16 14:00', topic: 'Term Sheet 1차 검토' },
  { id: '2', gpName: '김도윤 GP', when: '5/17 10:30', topic: '밸류에이션 협상' },
  { id: '3', gpName: '박지수 GP', when: '5/20 16:00', topic: '실사 마무리' },
];
