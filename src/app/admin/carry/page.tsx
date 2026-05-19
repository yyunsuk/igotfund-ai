// /admin/carry — 관리보수 · 캐리 적립 시뮬레이션 · 세무 자료
// PRD v3: 정적 mockHistory 제거 — 실 Distribution 기반 history.
import { notFound } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { getGpWorkspace } from '../_lib/gp-data';
import {
  summarizeFunds,
  sumRaised,
  sumMgmtAccrued,
  sumMgmtRemaining,
} from './_lib/data';
import { CarrySimulator } from './_components/carry-simulator';

export const dynamic = 'force-dynamic';

// 실 Distribution + EsignRequest(세금계산서 stand-in) 기반 history.
async function loadSettlementHistory(gpId: string) {
  // 최근 12건 분배 — GP 본인 펀드 한정.
  const dists = await prisma.distribution.findMany({
    where: { commitment: { fund: { gpId } } },
    orderBy: { paidAt: 'desc' },
    take: 12,
    include: {
      commitment: {
        select: { fund: { select: { name: true } } },
      },
    },
  });
  return dists.map((d) => {
    const tone: 'success' | 'lavender' | 'amber' =
      d.kind === 'EXIT_PROCEEDS' ? 'amber' : d.kind === 'DIVIDEND' ? 'lavender' : 'success';
    const kindKr =
      d.kind === 'EXIT_PROCEEDS' ? 'EXIT 분배' : d.kind === 'DIVIDEND' ? '배당' : 'RBI 분배';
    return {
      period: fmtDateKo(d.paidAt),
      kind: kindKr,
      note: `${d.commitment.fund.name} · ${d.note ?? '정기 분배'}`,
      amount: `+${fmtShortWon(d.amount)}`,
      tone,
    };
  });
}

export default async function CarryPage() {
  const gp = await getGpWorkspace();
  if (!gp) notFound();

  const rows = summarizeFunds(gp.managedFunds);
  const totalRaised = sumRaised(rows);
  const totalAccrued = sumMgmtAccrued(rows);
  const totalRemaining = sumMgmtRemaining(rows);
  const gpId = (await getCurrentGpId()) ?? gp.id;
  const history = await loadSettlementHistory(gpId);

  // BigInt는 Server→Client serialization 불가 — 5~30% IRR 사전 산출 후 string으로 전달
  const carryAtIrr: { [fundId: string]: { [p: string]: string } } = {};
  for (const r of rows) {
    carryAtIrr[r.id] = {};
    for (let p = 5; p <= 30; p += 1) {
      carryAtIrr[r.id][String(p)] = r.carryAtIrr(p).toString();
    }
  }
  const clientFunds = rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    status: r.status,
    raisedAmount: r.raisedAmount.toString(),
    durationYears: r.durationYears,
    mgmtAccrued: r.mgmtAccrued.toString(),
    mgmtRemaining: r.mgmtRemaining.toString(),
  }));

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['GP', '캐리·보수']} />
      <div className="px-8 pt-6 pb-12 max-w-[1440px] w-full">
        <MemoNote>A15 — 관리보수·캐리·세무 자동화</MemoNote>
        <h1 className="t-display-md mt-5">캐리·보수 정산</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          관리보수 2%/년 자동 누적, EXIT 시점 캐리 20% (hurdle 8% 적용). 분기 세무 자료 자동 생성.
        </p>

        {/* 합계 KPI */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-3">
          <KpiCard label="운용 AUM" value={fmtShortWon(totalRaised)} />
          <KpiCard
            label="관리보수 누적"
            value={fmtShortWon(totalAccrued)}
            sub={`${gp.managedFunds.length}개 펀드 합산`}
            tone="success"
          />
          <KpiCard
            label="잔여 운용기간 보수"
            value={fmtShortWon(totalRemaining)}
            sub="존속기간 만료 시까지"
          />
          <KpiCard
            label="활성 펀드"
            value={`${gp.managedFunds.length}개`}
            sub={`${gp.name} GP`}
            tone="gp"
          />
        </div>

        {/* 시뮬레이터 + 매트릭스 */}
        <CarrySimulator funds={clientFunds} carryAtIrr={carryAtIrr} />

        {/* 세무 자료 */}
        <Card className="mt-5 p-6">
          <div className="flex items-start gap-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">세무 자료 자동 생성</div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
            <TaxAsset
              title="분기 부가세 신고용 매출 자료"
              caption="관리보수 매출 + 세금계산서 자동 발행"
              cta="이번 분기 다운로드"
              tone="lavender"
            />
            <TaxAsset
              title="사업소득 종합소득세 자료"
              caption="GP 본인 소득 + 경비 자동 분류"
              cta="2026년도 자료 보기"
              tone="amber"
            />
            <TaxAsset
              title="EXIT 캐리 양도소득세"
              caption="펀드 만기·EXIT 시 자동 산출"
              cta="시뮬 수익 기준 산출"
              tone="success"
            />
          </div>
        </Card>

        {/* 정산 history — 실 Distribution */}
        <Card className="mt-5 p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">
            정산 history (최근 분배 {history.length}건)
          </div>
          {history.length === 0 && (
            <p className="t-caption text-[var(--ink-tertiary)]">
              아직 GP 본인 펀드에서 분배가 기록되지 않았습니다.
            </p>
          )}
          <ul className="space-y-2">
            {history.map((h, i) => (
              <li
                key={i}
                className="flex items-center gap-3 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2.5"
              >
                <span className="mono text-[12px] text-[var(--ink-subtle)] min-w-[80px]">
                  {h.period}
                </span>
                <Pill tone={h.tone}>{h.kind}</Pill>
                <span className="text-[13px] text-[var(--ink-muted)] truncate flex-1">
                  {h.note}
                </span>
                <span className="mono text-[14px] font-medium text-[var(--ink)]">
                  {h.amount}
                </span>
              </li>
            ))}
          </ul>
        </Card>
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
  tone?: 'neutral' | 'success' | 'gp';
}) {
  const color = tone === 'success' ? 'var(--success)' : tone === 'gp' ? 'var(--gp-trust)' : 'var(--ink)';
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

function TaxAsset({
  title,
  caption,
  cta,
  tone,
}: {
  title: string;
  caption: string;
  cta: string;
  tone: 'lavender' | 'amber' | 'success';
}) {
  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
      <Pill tone={tone} dot>
        자동 생성
      </Pill>
      <div className="text-[13px] font-medium mt-3">{title}</div>
      <div className="t-caption text-[var(--ink-subtle)] mt-1 leading-relaxed">{caption}</div>
      <Button variant="secondary" size="sm" className="mt-3">
        {cta}
      </Button>
    </div>
  );
}

