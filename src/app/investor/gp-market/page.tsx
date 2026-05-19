import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { fmtShortWon } from '@/lib/formatters';
import { CASE_LABEL, STAGE_LABEL, STAGE_TONE, parseGpScenario } from '@/lib/labels';
import { getGpMarketData } from './_lib/queries';
import { getGpDetailById } from './_lib/detail';
import type { GpCardData, GpMarketFilters } from './_lib/types';
import { Avatar } from '@/components/ui/avatar';
import { MatchRing } from './_components/match-ring';
import { FavoriteButton } from './_components/favorite-button';
import { GpFilterBar } from './_components/gp-filter-bar';
import { GpCardLink } from './_components/gp-card-link';
import { GpDetailSheet } from './_components/gp-detail-sheet';

export const dynamic = 'force-dynamic';

function GpCard({ gp, compact = false }: { gp: GpCardData; compact?: boolean }) {
  const fund = gp.raisingFund;
  return (
    <article className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-6 hover:border-[var(--hairline-strong)] transition-colors">
      {/* header row */}
      <div className="flex items-start gap-4">
        <Avatar shape="block" initials={gp.initials} gradientFrom={gp.avatarColor} size={compact ? 52 : 64} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="t-card-title">{gp.name} GP</h3>
            <Pill tone="gp">{gp.scenarioLabel}</Pill>
            {gp.kacVerified && (
              <Pill tone="success" dot>
                K-AC ✓
              </Pill>
            )}
          </div>
          <p className="text-[13px] text-[var(--ink-subtle)] mb-2">{gp.bio}</p>
          <p className="t-body text-[var(--ink-muted)] line-clamp-2">{gp.thesis}</p>
        </div>
        <div className="flex items-center gap-2">
          <MatchRing pct={gp.lpNps ?? 60} />
          {fund && <FavoriteButton fundId={fund.id} initialFavored={fund.isFavorite} />}
        </div>
      </div>

      {/* stats strip */}
      <div className="mt-5 grid grid-cols-4 gap-3 border-y border-[var(--hairline)] py-3.5">
        <Stat label="누적 펀드" value={String(gp.fundCount)} />
        <Stat label="EXIT" value={String(gp.priorExits ?? 0)} />
        <Stat label="LP NPS" value={gp.lpNps != null ? Math.round(gp.lpNps).toString() : '—'} />
        <Stat label="응답 SLA" value={`${gp.responseSlaHours ?? 48}h`} />
      </div>

      {/* active raising fund */}
      {fund ? (
        <div className="mt-5">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Pill tone="lavender" dot>
              결성 중
            </Pill>
            <span className="t-body font-medium text-[var(--ink)]">{fund.name}</span>
            {fund.urgent && (
              <Pill tone="warn" dot>
                D-{fund.dDay}
              </Pill>
            )}
            <div className="flex-1" />
            <span className="mono text-[12px] text-[var(--ink-subtle)]">
              {gp.checkRangeLabel}
            </span>
          </div>
          {/* progress */}
          <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
            <div className="flex items-baseline gap-2 mb-2 flex-wrap">
              <span className="mono text-[16px] font-semibold text-[var(--ink)]">
                {fmtShortWon(fund.raisedAmount)}
              </span>
              <span className="mono text-[12px] text-[var(--ink-subtle)]">
                / {fmtShortWon(fund.targetSize)}
              </span>
              <span className="mx-1 h-3 w-px bg-[var(--hairline)]" />
              <span className="mono text-[12px] text-[var(--ink-muted)]">
                {fund.committedLps} / {fund.maxLps}명
              </span>
              <div className="flex-1" />
              <span className="mono text-[12px] font-semibold text-[var(--primary)]">
                {fund.pctRaised}%
              </span>
            </div>
            <ProgressBar value={fund.pctRaised} size="md" tone="primary-hover" />

            {/* anonymized deal previews */}
            {!compact && fund.deals.length > 0 && (
              <div className="mt-4">
                <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">
                  thesis 검토 중 매물 · {fund.deals.length}건
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {fund.deals.slice(0, 3).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center gap-2.5 rounded-md bg-[var(--surface-2)] px-3 py-2 text-[12px]"
                    >
                      <Pill tone={STAGE_TONE[d.stage]}>{STAGE_LABEL[d.stage]}</Pill>
                      <span className="text-[var(--ink-muted)] truncate flex-1">
                        {d.blurb}
                      </span>
                      <span className="text-[var(--ink-tertiary)] mono text-[11px]">
                        {CASE_LABEL[d.caseType] ?? d.caseType}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <Button asChild variant="secondary" size="sm" className="flex-1 justify-center">
              <Link href={`/investor/funds/${fund.slug}`}>펀드 상세</Link>
            </Button>
            <Button asChild variant="primary" size="sm" className="flex-1 justify-center">
              <Link href={`/investor/simulator?fund=${fund.slug}`}>시뮬레이터</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-[var(--hairline)] bg-[var(--canvas)] p-4 text-center">
          <p className="t-caption text-[var(--ink-subtle)]">현재 결성 중인 펀드 없음</p>
          {gp.operatingFunds.length > 0 && (
            <p className="t-caption mt-1 text-[var(--ink-tertiary)]">
              운용 중 펀드 {gp.operatingFunds.length}개 · 총 AUM {fmtShortWon(gp.totalAum)}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[16px] font-semibold text-[var(--ink)] mt-1">{value}</div>
    </div>
  );
}

export default async function GpMarketPage({
  searchParams,
}: {
  searchParams: Promise<{
    scenario?: string;
    domain?: string;
    status?: string;
    fav?: string;
    gp?: string;
  }>;
}) {
  const sp = await searchParams;

  const filters: GpMarketFilters = {
    scenario: parseGpScenario(sp.scenario) ?? undefined,
    domain: sp.domain || undefined,
    status:
      sp.status === 'raising' || sp.status === 'investing' || sp.status === 'all'
        ? sp.status
        : undefined,
    fav: sp.fav === '1',
  };

  const [data, gpDetail] = await Promise.all([
    getGpMarketData(filters),
    sp.gp ? getGpDetailById(sp.gp) : Promise.resolve(null),
  ]);

  const sheetOpen = !!gpDetail;

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', 'GP 마켓플레이스']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1440px] mx-auto w-full">
        <MemoNote>P1 — GP 마켓플레이스 (LP main entry)</MemoNote>

        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={18} />
          <span className="t-eyebrow text-[var(--primary)]">매물이 아니라 GP를 평가하세요</span>
        </div>
        <h1 className="t-display-lg mt-3">
          신뢰할 GP를 찾고,<br />
          <span className="text-[var(--ink-muted)]">펀드 단위로 약정하세요.</span>
        </h1>
        <p className="t-subhead mt-5 max-w-[720px]">
          {data.currentLpName} 님 · 활성 GP <span className="mono text-[var(--ink)]">{data.meta.totalGps}</span>명
          · 결성 중 펀드 <span className="mono text-[var(--ink)]">{data.meta.raisingFunds}</span>개
          · 운용 중 <span className="mono text-[var(--ink)]">{data.meta.investingFunds}</span>개
          · 약정 LP 총 <span className="mono text-[var(--ink)]">{data.meta.activeLpSeats}</span>석
        </p>

        {/* meta strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetaTile
            label="활성 GP"
            value={String(data.meta.totalGps)}
            sub="K-AC 인증 보유"
          />
          <MetaTile
            label="결성 중 펀드"
            value={String(data.meta.raisingFunds)}
            sub="49인 한도 남음"
          />
          <MetaTile
            label="즐겨찾기"
            value={String(data.meta.favoritesCount)}
            sub="알림 등록"
          />
          <MetaTile
            label="누적 LP 약정"
            value={String(data.meta.activeLpSeats)}
            sub="전체 플랫폼"
          />
        </div>

        {/* filter bar */}
        <div className="mt-8">
          <GpFilterBar
            domains={data.allDomains}
            matchedCount={data.meta.matchedGps}
            totalCount={data.meta.totalGps}
          />
        </div>

        {/* main grid + sheet */}
        <div
          className={
            sheetOpen
              ? 'mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_440px]'
              : 'mt-6'
          }
        >
          <div className={sheetOpen ? 'grid gap-5' : 'grid gap-5 lg:grid-cols-2'}>
            {data.gpCards.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--hairline)] bg-[var(--canvas)] p-12 text-center col-span-full">
                <p className="t-subhead text-[var(--ink-subtle)]">조건에 맞는 GP가 없습니다.</p>
                <p className="t-caption text-[var(--ink-tertiary)] mt-2">
                  필터를 조정하거나 초기화해 보세요.
                </p>
              </div>
            ) : (
              data.gpCards.map((gp) => (
                <GpCardLink key={gp.id} gpId={gp.id}>
                  <GpCard gp={gp} compact={sheetOpen} />
                </GpCardLink>
              ))
            )}
          </div>

          {gpDetail && <GpDetailSheet gp={gpDetail} />}
        </div>
      </div>
    </>
  );
}

function MetaTile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[28px] font-semibold mt-1.5">{value}</div>
      <div className="t-caption text-[var(--ink-subtle)] mt-1">{sub}</div>
    </div>
  );
}
