import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { fmtShortWon } from '@/lib/formatters';
import { CASE_LABEL, parseDealCase } from '@/lib/labels';
import { getGpMatches, type ScoredGp } from './_lib/match';

export const dynamic = 'force-dynamic';

export default async function GpMatchPage({
  searchParams,
}: {
  searchParams: Promise<{ case?: string; domain?: string; fund?: string }>;
}) {
  const sp = await searchParams;
  const reqCase = parseDealCase(sp.case);
  const reqDomain = sp.domain || null;
  const reqFund = sp.fund ? Number(sp.fund) : null;

  const data = await getGpMatches({
    case: reqCase,
    domain: reqDomain,
    neededFundingKrw: reqFund && Number.isFinite(reqFund) ? reqFund : null,
  });

  const usingDiagnose = !!reqCase || !!reqDomain || !!reqFund;

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', 'GP 매칭']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>F5 — GP 자동 매칭 (score 기반)</MemoNote>

        <div className="mt-6 flex items-center gap-2.5 flex-wrap">
          <LavenderFlame size={18} />
          <span className="t-eyebrow text-[var(--try-amber)]">단일 창구 GP — LP 49명 응대 X</span>
          {usingDiagnose && (
            <Pill tone="amber">
              진단 결과 적용
            </Pill>
          )}
        </div>
        <h1 className="t-display-lg mt-3">GP 매칭</h1>
        <p className="t-subhead mt-5 max-w-[720px]">
          도메인 · 체크사이즈 · 시나리오 · NPS · K-AC를 종합한 score로 정렬. 추천 상위 5명 중
          lead GP 1명 + co-GP 0~2명 선택. LP는 보이지 않으며 GP가 backstage 처리.
        </p>

        {/* 진단 적용 정보 */}
        {usingDiagnose && (
          <Card className="mt-6 p-4 bg-[var(--canvas)]">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="t-eyebrow text-[var(--ink-tertiary)]">진단 결과</span>
              {reqCase && (
                <Pill tone="amber">{CASE_LABEL[reqCase]}</Pill>
              )}
              {reqDomain && <Pill tone="lavender">{reqDomain}</Pill>}
              {reqFund && (
                <Pill tone="gp">필요 자금 {fmtShortWon(reqFund)}</Pill>
              )}
              <div className="flex-1" />
              <Link
                href="/founder/diagnose"
                className="text-[12px] text-[var(--ink-subtle)] hover:text-[var(--ink)] underline-offset-2 hover:underline"
              >
                ← 진단 다시
              </Link>
            </div>
          </Card>
        )}

        {!usingDiagnose && (
          <Card className="mt-6 p-4 border-[var(--try-amber)]/40 bg-[rgba(251,191,36,0.04)]">
            <div className="flex items-center gap-3">
              <span className="text-[18px]">◈</span>
              <div className="flex-1">
                <div className="text-[13px] font-medium text-[var(--ink)]">
                  진단을 먼저 해보면 더 정확한 매칭이 됩니다
                </div>
                <p className="t-caption text-[var(--ink-muted)] mt-0.5">
                  5질문 30초 — Case A/B/C/Mature 자동 분류 + 적합한 GP 시나리오 추천
                </p>
              </div>
              <Button asChild variant="primary" size="sm">
                <Link href="/founder/diagnose">진단 시작 →</Link>
              </Button>
            </div>
          </Card>
        )}

        {/* 매칭됨 */}
        {data.matchedGps.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center gap-2 mb-3">
              <Pill tone="amber" dot>
                관심 표명
              </Pill>
              <span className="t-eyebrow text-[var(--ink-tertiary)]">
                이미 매칭된 GP ({data.matchedGps.length})
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.matchedGps.map((g) => (
                <GpCard key={g.id} g={g} matched />
              ))}
            </div>
          </section>
        )}

        {/* 자동 추천 */}
        <section className="mt-10">
          <div className="flex items-center gap-2 mb-3">
            <Pill tone="gp" dot>
              자동 추천
            </Pill>
            <span className="t-eyebrow text-[var(--ink-tertiary)]">
              매칭 score 상위 {data.recommendedGps.length}명 / 전체 {data.totalGps}명
            </span>
          </div>
          {data.recommendedGps.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="t-subhead text-[var(--ink-subtle)]">추천 가능한 GP가 없습니다.</p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.recommendedGps.map((g) => (
                <GpCard key={g.id} g={g} />
              ))}
            </div>
          )}
        </section>

        {/* 단일 창구 안내 */}
        <section className="mt-10">
          <Card className="p-6 bg-[var(--canvas)] border-dashed">
            <div className="flex items-start gap-3">
              <Pill tone="warn">단일 창구 GP 시스템 (R3)</Pill>
              <div>
                <h3 className="t-card-title">LP는 보이지 않습니다</h3>
                <p className="t-body text-[var(--ink-muted)] mt-2 leading-relaxed">
                  매칭된 lead GP가 자기 펀드 LP에게 deal 제안. 창업가는 LP 풀의 존재만 알면
                  됩니다. LP 49명 응대는 GP가 backstage 처리. 분기 IR도 raw data만 제출하면
                  GP가 작성·배포.
                </p>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </>
  );
}

function GpCard({ g, matched = false }: { g: ScoredGp; matched?: boolean }) {
  const scoreColor =
    g.matchScore >= 80
      ? 'var(--success)'
      : g.matchScore >= 60
        ? 'var(--gp-trust)'
        : g.matchScore >= 40
          ? 'var(--primary)'
          : 'var(--ink-tertiary)';

  return (
    <Card className={`p-5 ${matched ? 'border-[var(--try-amber)]/50' : ''}`}>
      <div className="flex items-start gap-3 mb-3">
        <Avatar
          initials={g.initial}
          size={48}
          gradientFrom={g.scenario === 'S6_FOUNDER_GP' ? 'var(--try-amber)' : 'var(--gp-trust)'}
          gradientTo="var(--primary)"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
            <h3 className="t-card-title text-[15px]">{g.name} GP</h3>
            <Pill tone="gp">{g.scenarioLabel}</Pill>
            {g.kacVerified && (
              <Pill tone="success" dot>
                K-AC ✓
              </Pill>
            )}
          </div>
          <p className="t-caption text-[var(--ink-subtle)]">
            펀드 {g.fundCount}개 · LP {g.totalLpSeats}명
            {g.lpNps != null && ` · NPS ${Math.round(g.lpNps)}`}
          </p>
        </div>
        <div className="text-right">
          <div className="t-eyebrow text-[10px] text-[var(--ink-tertiary)]">match</div>
          <div className="mono text-[24px] font-bold leading-none" style={{ color: scoreColor }}>
            {g.matchScore}
          </div>
        </div>
      </div>

      {/* thesis */}
      <p className="text-[12.5px] text-[var(--ink-muted)] line-clamp-2 leading-relaxed">{g.thesis}</p>

      {/* match reasons (top 3) */}
      <ul className="mt-3 space-y-1 text-[11.5px]">
        {g.matchReasons.slice(0, 3).map((r, i) => (
          <li key={i} className="flex items-baseline gap-1.5">
            <span style={{ color: r.kind === 'plus' ? 'var(--success)' : 'var(--warning)' }}>
              {r.kind === 'plus' ? '+' : '−'}
            </span>
            <span className="text-[var(--ink-muted)]">{r.text}</span>
          </li>
        ))}
      </ul>

      {/* raising fund mini */}
      {g.raisingFund && (
        <div className="mt-3 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[11.5px]">
          <div className="flex items-center gap-1.5">
            <Pill tone="lavender" dot>
              결성 중
            </Pill>
            <span className="text-[var(--ink-muted)] truncate flex-1">{g.raisingFund.name}</span>
            <span className="mono text-[var(--ink-subtle)]">
              {fmtShortWon(g.raisingFund.minCheck)}+
            </span>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="mt-4 flex gap-2">
        {matched ? (
          <Button variant="primary" size="sm" className="flex-1 justify-center">
            Zoom 미팅 →
          </Button>
        ) : (
          <Button variant="secondary" size="sm" className="flex-1 justify-center">
            thesis 면담
          </Button>
        )}
        <Button variant="ghost" size="sm">
          상세
        </Button>
      </div>
    </Card>
  );
}
