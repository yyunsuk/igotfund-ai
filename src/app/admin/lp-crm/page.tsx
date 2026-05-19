// A4 · LP CRM — 분류 + drawer + 청약권유 LLM 검수
import { TopBar } from '@/components/shell/top-bar';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { fmtShortWon } from '@/lib/formatters';
import { getLpCrmData, getLpDetail, type LpSegment } from './_lib/data';
import { SegmentTabs } from './_components/SegmentTabs';
import { LpTable } from './_components/LpTable';
import { LpDetailDrawer } from './_components/LpDetailDrawer';

export const dynamic = 'force-dynamic';

const VALID_SEGMENTS: LpSegment[] = ['repeat', 'new', 'interested', 'dormant'];

export default async function LpCrmPage({
  searchParams,
}: {
  searchParams: Promise<{ seg?: string; lp?: string }>;
}) {
  const sp = await searchParams;
  const seg = VALID_SEGMENTS.includes(sp.seg as LpSegment) ? (sp.seg as LpSegment) : undefined;

  const [data, lpDetail] = await Promise.all([
    getLpCrmData({ segment: seg }),
    sp.lp ? getLpDetail(sp.lp) : Promise.resolve(null),
  ]);

  if (!data) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', 'LP CRM']} />
        <div className="flex-1 p-12 text-center">GP 정보 없음</div>
      </>
    );
  }

  const drawerOpen = !!lpDetail;

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'LP CRM']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1440px] mx-auto w-full">
        <MemoNote>A4 — LP 풀 CRM (NEW v0.2)</MemoNote>

        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={18} />
          <span className="t-eyebrow text-[var(--gp-trust)]">반복 LP가 GP의 핵심 자산</span>
        </div>
        <h1 className="t-display-lg mt-3">
          LP 풀, GP의 진짜 트랙레코드
        </h1>
        <p className="t-subhead mt-5 max-w-[720px]">
          {data.gp.name} GP · 총 LP <span className="mono text-[var(--ink)]">{data.meta.totalLps}</span>명 ·
          누적 약정 <span className="mono text-[var(--ink)]">{fmtShortWon(data.meta.totalCommittedAum)}</span> ·
          평균 NPS <span className="mono text-[var(--try-amber)]">{data.meta.avgNps.toFixed(1)}</span>/5 ·
          응답률 <span className="mono text-[var(--success)]">{data.meta.responseRate}%</span>
        </p>

        {/* KPI strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiTile label="총 LP" value={String(data.meta.totalLps)} />
          <KpiTile label="누적 AUM" value={fmtShortWon(data.meta.totalCommittedAum)} />
          <KpiTile label="응답률" value={`${data.meta.responseRate}%`} accent="success" />
          <KpiTile label="평균 NPS" value={data.meta.avgNps.toFixed(1)} accent="amber" />
        </div>

        {/* segment tabs */}
        <div className="mt-8">
          <SegmentTabs counts={data.segmentCounts} totalCount={data.meta.totalLps} />
        </div>

        {/* table + drawer */}
        <div
          className={
            drawerOpen
              ? 'mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]'
              : 'mt-6'
          }
        >
          <LpTable rows={data.filteredLps} />
          {lpDetail && <LpDetailDrawer lp={lpDetail} />}
        </div>

        {/* legal footer */}
        <div className="mt-8 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4 text-[12px] text-[var(--ink-tertiary)] leading-relaxed">
          ⚠ 청약권유 발송 시 자본시장법상 금지 표현 (원금 보장, 수익 보장, 확정수익 등)을
          LLM이 자동 검수합니다. critical 표현이 1건이라도 있으면 발송이 차단됩니다.
        </div>
      </div>
    </>
  );
}

function KpiTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: 'success' | 'amber';
}) {
  const color =
    accent === 'success'
      ? 'var(--success)'
      : accent === 'amber'
        ? 'var(--try-amber)'
        : 'var(--ink)';
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[24px] font-semibold mt-1.5" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

