// /founder/exit — EXIT 시나리오 시뮬 (M&A / IPO / RBI 만기) + 워터폴
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon } from '@/lib/formatters';
import { getCurrentFounderWithDeals } from '../_lib/founder';
import { ExitScenarioSimulator } from './_components/exit-simulator';
import { ProspectBoard } from '@/app/admin/exit/_components/ProspectBoard';
import { AddProspectForm } from '@/app/admin/exit/_components/AddProspectForm';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function FounderExitPage() {
  const founder = await getCurrentFounderWithDeals();
  if (!founder) {
    return (
      <>
        <TopBar workspace="founder" breadcrumbs={['founder', 'EXIT']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">
          창업가 데이터 없음
        </div>
      </>
    );
  }

  const deal = founder.foundedDeals[0];
  const valuation = deal?.valuation ?? BigInt(15_000_000_000);
  const arr = deal?.arrKrw ?? BigInt(864_000_000);

  // V3-10 — founder의 모든 매물에 대한 ExitProspect (자기 deal 한정)
  const founderDeals = founder.foundedDeals.map((d) => ({
    id: d.id,
    companyName: d.companyName,
  }));
  const prospects = founderDeals.length
    ? await prisma.exitProspect.findMany({
        where: { dealId: { in: founderDeals.map((d) => d.id) } },
        include: {
          deal: { select: { id: true, companyName: true, domain: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  // 펀드 holdings 합산 = LP 원금
  const lpPrincipal = (deal?.fundDeals ?? [])
    .filter((fd) => fd.investedAmount && fd.investedAmount > 0)
    .reduce((acc, fd) => acc + fd.investedAmount!, BigInt(0));

  // 창업자 지분 추정 (mock — Captable에서 산출됨)
  const founderPctEst = 60;

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', 'EXIT']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>F12 — EXIT 채널 (GP 주도)</MemoNote>
        <h1 className="t-display-md mt-5">EXIT 시나리오</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          EXIT 협상은 <strong>GP가 lead</strong>. 매수자도 GP 경유. 매각·IPO·RBI 만기 시나리오를 미리 시뮬레이션.
        </p>

        {/* 현 상황 */}
        <Card className="mt-8 p-6 bg-gradient-to-br from-[rgba(255,184,0,0.06)] to-transparent border-[var(--try-amber)]">
          <div className="flex items-baseline gap-3 mb-2">
            <Pill tone="amber" dot>
              현 valuation
            </Pill>
            <span className="t-caption text-[var(--ink-subtle)]">{deal?.companyName ?? '미등재'}</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="mono text-[36px] font-bold">{fmtShortWon(valuation)}</span>
            <span className="t-caption text-[var(--ink-subtle)]">
              ARR {fmtShortWon(arr)} · valuation/ARR{' '}
              <span className="mono">{(Number(valuation) / Number(arr)).toFixed(1)}x</span>
            </span>
          </div>
          <p className="text-[13px] text-[var(--ink-muted)] mt-2 leading-relaxed">
            펀드 LP 원금 합계 {fmtShortWon(lpPrincipal)} · 창업자 지분 ~{founderPctEst}% 추정
          </p>
        </Card>

        {/* V3-10 — 4채 EXIT 후보 보드 (창업가 시점: 보기 + 후보 추가만, stage 전이는 GP) */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">EXIT 4채 매수자 후보</div>
              <h2 className="t-card-title mt-1.5">Acquire · Fello · Thrive · GC</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="lavender">총 {prospects.length}건</Pill>
          </div>
          <p className="t-caption text-[var(--ink-tertiary)] mb-3">
            GP가 stage를 진행합니다. 창업가는 매수자 후보를 추가하거나 정보를 보강만 가능.
          </p>
          <div className="space-y-4">
            <AddProspectForm deals={founderDeals} />
            <ProspectBoard prospects={prospects} isAdmin={false} />
          </div>
        </section>

        {/* 시나리오 시뮬레이터 (Client) */}
        <ExitScenarioSimulator
          lpPrincipal={lpPrincipal.toString()}
          founderPct={founderPctEst}
          currentValuation={valuation.toString()}
          currentArr={arr.toString()}
        />

        {/* 시장 reference */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
          <RefCard
            channel="Acquire.com"
            tier="Tier 2 SaaS"
            multiple="ARR 4~6x"
            note="MRR ₩1천만 ~ ₩1억 SaaS — 평균 90일 클로징"
          />
          <RefCard
            channel="General Catalyst (롤업)"
            tier="AI Agent SaaS"
            multiple="ARR 8~15x"
            note="Thrive·General Catalyst — AI 매물 적극 매수"
          />
          <RefCard
            channel="국내 M&A"
            tier="중견 SaaS"
            multiple="ARR 3~5x"
            note="네이버·카카오·우아한형제 — 전략적 인수"
          />
        </div>

        {/* GP 안내 */}
        <Card className="mt-5 p-5 border-[var(--gp-trust)] bg-[rgba(139,92,246,0.04)]">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--gp-trust)] text-white mono text-[13px]">
              GP
            </div>
            <div className="flex-1">
              <div className="t-eyebrow text-[var(--gp-trust)] mb-1">GP가 EXIT을 lead합니다</div>
              <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
                매각 협상·실사·계약은 GP가 진행. 창업가는 GP와 1:1 소통, GP가 매수자·LP·법무를 조율합니다.
                Term Sheet 페이지에서 협상 진행 상황을 확인하세요.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function RefCard({
  channel,
  tier,
  multiple,
  note,
}: {
  channel: string;
  tier: string;
  multiple: string;
  note: string;
}) {
  return (
    <Card className="p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{channel}</div>
      <div className="text-[13px] font-medium mt-2">{tier}</div>
      <div className="mono text-[18px] font-bold text-[var(--gp-trust)] mt-1">{multiple}</div>
      <div className="t-caption text-[var(--ink-subtle)] mt-2 leading-relaxed">{note}</div>
    </Card>
  );
}
