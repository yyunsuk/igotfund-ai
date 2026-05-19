import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { fmtShortWon } from '@/lib/formatters';
import { parseDealCase } from '@/lib/labels';
import { getTryData } from './_lib/data';
import { MockDemoFrame } from './_components/MockDemoFrame';
import { NpsRating } from './_components/NpsRating';
import { TryFilterBar } from './_components/TryFilterBar';

export const dynamic = 'force-dynamic';

export default async function TryPage({
  searchParams,
}: {
  searchParams: Promise<{ fund?: string; domain?: string; case?: string }>;
}) {
  const sp = await searchParams;
  const data = await getTryData({
    fundSlug: sp.fund || undefined,
    domain: sp.domain || undefined,
    caseType: parseDealCase(sp.case) ?? undefined,
  });

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '체험 카드']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>I11 — Try Before Invest (NEW v0.2)</MemoNote>

        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={18} />
          <span className="t-eyebrow text-[var(--try-amber)]">DD 부담 90%↓ 모멘트</span>
        </div>
        <h1 className="t-display-lg mt-3">
          매물을 직접 써보세요.<br />
          <span className="text-[var(--ink-muted)]">평가 점수가 GP에 즉시 신호로.</span>
        </h1>
        <p className="t-subhead mt-5 max-w-[720px]">
          {data.currentLpName} 님이 약정한 펀드의 검토 매물 {data.meta.totalDeals}건 ·
          데모 가용 <span className="mono text-[var(--ink)]">{data.meta.activatedDemos}</span>건 ·
          평균 NPS <span className="mono text-[var(--try-amber)]">{data.meta.averageNps.toFixed(1)}/5</span>
        </p>

        {/* hero KPI strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiTile label="체험 가능" value={String(data.meta.totalDeals)} accent="amber" sub="LP가 약정한 펀드 매물" />
          <KpiTile label="데모 활성" value={String(data.meta.activatedDemos)} accent="lavender" sub="iframe / video 임베드" />
          <KpiTile label="평균 NPS" value={`${data.meta.averageNps.toFixed(1)}`} accent="success" sub="LP 만족도 → GP 평점" />
          <KpiTile label="펀드" value={String(data.funds.length)} accent="gp" sub="활성 펀드 수" />
        </div>

        {/* educational banner */}
        <Card className="mt-6 p-5 bg-gradient-to-br from-[rgba(94,106,210,0.07)] to-[rgba(251,191,36,0.04)] border border-[var(--hairline)]">
          <div className="flex items-start gap-4">
            <div
              className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-[16px]"
              style={{ background: 'rgba(251,191,36,0.18)', color: 'var(--try-amber)' }}
            >
              ◈
            </div>
            <div>
              <div className="t-card-title text-[14px] mb-1">사용 → 평가 → GP 신호</div>
              <p className="text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                펀드가 검토 중인 매물을 LP가 직접 1분 데모로 사용해보고 별점을 매기면, 그 점수는
                펀드 GP의 deal quality 시그널이 됩니다. LP는 "내가 펀드에 돈만 넣은 게 아니라 함께
                고른 매물이라는 감각"을, GP는 "내 thesis가 LP에게 통하는지" 즉시 확인.
              </p>
              <p className="mt-1.5 t-caption text-[var(--ink-tertiary)]">
                · 단일 창구 GP 원칙 (R3) 유지 — 평가만, 직접 컨택 X
              </p>
            </div>
          </div>
        </Card>

        {/* filter */}
        <div className="mt-8">
          <TryFilterBar
            funds={data.funds}
            matchedCount={data.meta.matchedDeals}
            totalCount={data.meta.totalDeals}
          />
        </div>

        {/* deal cards */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {data.deals.length === 0 ? (
            <Card className="p-12 text-center md:col-span-2">
              <p className="t-subhead text-[var(--ink-subtle)]">
                조건에 맞는 체험 매물이 없습니다.
              </p>
              <p className="t-caption text-[var(--ink-tertiary)] mt-2">
                펀드에 약정하시면 더 많은 매물을 체험할 수 있습니다.
              </p>
              <Button asChild variant="primary" size="sm" className="mt-4">
                <Link href="/investor/gp-market">GP 마켓 둘러보기 →</Link>
              </Button>
            </Card>
          ) : (
            data.deals.map((d) => (
              <article
                key={d.id}
                className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] overflow-hidden"
              >
                {/* demo embed */}
                {d.demoKind === 'iframe' && d.demoEmbedSrc.startsWith('http') ? (
                  <div className="relative aspect-video w-full bg-[var(--canvas)]">
                    <iframe
                      src={d.demoEmbedSrc}
                      sandbox="allow-scripts allow-same-origin"
                      className="absolute inset-0 h-full w-full"
                      title={`${d.companyName} 데모`}
                    />
                  </div>
                ) : d.demoKind === 'video' && d.videoUrl ? (
                  <div className="relative aspect-video w-full bg-black">
                    <video
                      src={d.videoUrl}
                      controls
                      preload="metadata"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <MockDemoFrame
                    companyName={d.companyName}
                    oneLiner={d.oneLiner}
                    domain={d.domain}
                    accent={d.accent}
                  />
                )}

                <div className="p-4">
                  <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                    <Pill tone="lavender">{d.domain}</Pill>
                    <Pill tone="neutral">{d.caseLabel}</Pill>
                    <Pill tone={d.stage === 'COMMITTED' ? 'success' : d.stage === 'NEGOTIATING' ? 'warn' : 'gp'} dot>
                      {d.stageLabel}
                    </Pill>
                    <div className="flex-1" />
                    {d.demoKind === 'mock' && (
                      <span className="text-[10px] text-[var(--ink-tertiary)]">mock demo</span>
                    )}
                  </div>

                  <h3 className="t-card-title text-[15px]">{d.companyName}</h3>
                  <p className="t-caption text-[var(--ink-muted)] mt-1 line-clamp-2">{d.oneLiner}</p>

                  {/* metrics */}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Mini label="MRR" value={d.mrrKrw ? fmtShortWon(d.mrrKrw) : '—'} />
                    <Mini
                      label="MoM"
                      value={d.mrrGrowth != null ? `+${d.mrrGrowth.toFixed(1)}%` : '—'}
                      accent={d.mrrGrowth != null && d.mrrGrowth > 0}
                    />
                    <Mini
                      label="유료"
                      value={d.paidUsers != null ? d.paidUsers.toLocaleString('ko-KR') : '—'}
                    />
                  </div>

                  {/* attribution */}
                  <div className="mt-3 flex items-center gap-2 t-caption text-[var(--ink-tertiary)] border-t border-[var(--hairline)] pt-3">
                    <span>via</span>
                    <Link
                      href={`/investor/funds/${d.fundSlug}`}
                      className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
                    >
                      {d.fundName}
                    </Link>
                    <span>·</span>
                    <span>{d.gpName} GP</span>
                    {d.gpScenarioLabel && <Pill tone="gp">{d.gpScenarioLabel}</Pill>}
                  </div>

                  {/* NPS */}
                  <div className="mt-3">
                    <NpsRating dealSlug={d.slug} companyName={d.companyName} accent={d.accent} />
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function KpiTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: 'amber' | 'lavender' | 'success' | 'gp';
}) {
  const colorMap = {
    amber: 'var(--try-amber)',
    lavender: 'var(--primary)',
    success: 'var(--success)',
    gp: 'var(--gp-trust)',
  };
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[28px] font-semibold mt-1.5" style={{ color: colorMap[accent] }}>
        {value}
      </div>
      <div className="t-caption text-[var(--ink-subtle)] mt-1">{sub}</div>
    </div>
  );
}

function Mini({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-2">
      <div className="t-eyebrow text-[10px] text-[var(--ink-tertiary)]">{label}</div>
      <div
        className="mono text-[12px] font-medium mt-0.5"
        style={{ color: accent ? 'var(--success)' : 'var(--ink)' }}
      >
        {value}
      </div>
    </div>
  );
}
