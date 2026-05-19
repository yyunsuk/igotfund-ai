import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { Avatar } from '@/components/ui/avatar';
import { fmtShortWon, fmtDateKo, getInitial } from '@/lib/formatters';
import { SCENARIO_FULL, SCENARIO_AVATAR_COLOR, AVATAR_COLOR_FALLBACK } from '@/lib/labels';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';

export const dynamic = 'force-dynamic';

interface PriorInvestment {
  id: string;
  companyName: string;
  year: string;
  domain: string;
  outcome: string;
  outcomeKind: 'EXIT' | 'ACTIVE' | 'WROTE_OFF';
  multiplier?: number;
}

const PRIOR_INVESTMENTS: PriorInvestment[] = [
  {
    id: 'p-1',
    companyName: 'Memo.run',
    year: '2024',
    domain: 'Agent · Productivity',
    outcome: '매각 협상 중 (예상 ×4.5)',
    outcomeKind: 'ACTIVE',
    multiplier: 4.5,
  },
  {
    id: 'p-2',
    companyName: 'LegalGPT',
    year: '2023',
    domain: 'Vertical AI · Legal',
    outcome: '부분 매각 + 운영 중',
    outcomeKind: 'ACTIVE',
    multiplier: 2.1,
  },
  {
    id: 'p-3',
    companyName: 'Slate Studio',
    year: '2022',
    domain: 'Creator SaaS',
    outcome: 'M&A exit ×2.4',
    outcomeKind: 'EXIT',
    multiplier: 2.4,
  },
  {
    id: 'p-4',
    companyName: 'Pulse Health',
    year: '2021',
    domain: 'Vertical · Healthcare',
    outcome: 'Series B 통과',
    outcomeKind: 'ACTIVE',
    multiplier: 1.8,
  },
  {
    id: 'p-5',
    companyName: 'Onload',
    year: '2021',
    domain: 'Logistics SaaS',
    outcome: 'wind-down (-50%)',
    outcomeKind: 'WROTE_OFF',
  },
  {
    id: 'p-6',
    companyName: 'Paper.ai',
    year: '2020',
    domain: 'Document AI',
    outcome: 'M&A exit ×3.2',
    outcomeKind: 'EXIT',
    multiplier: 3.2,
  },
];

const OUTCOME_TONE: Record<PriorInvestment['outcomeKind'], 'success' | 'lavender' | 'neutral'> = {
  EXIT: 'success',
  ACTIVE: 'lavender',
  WROTE_OFF: 'neutral',
};

export default async function GpProfilePage() {
  const gpId = await getCurrentGpId();
  const gp = gpId ? await prisma.user.findUnique({
    where: { id: gpId },
    include: {
      managedFunds: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          raisedAmount: true,
          targetSize: true,
          targetCloseAt: true,
          minCheck: true,
        },
        orderBy: { targetCloseAt: 'desc' },
      },
    },
  }) : null;

  if (!gp) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '트랙·프로필']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">
          GP 데이터를 찾을 수 없습니다.
        </div>
      </>
    );
  }

  const exits = PRIOR_INVESTMENTS.filter((p) => p.outcomeKind === 'EXIT');
  const avgMultiplier = exits.length
    ? (exits.reduce((acc, p) => acc + (p.multiplier ?? 0), 0) / exits.length).toFixed(1)
    : '—';
  const totalRaised = gp.managedFunds.reduce((acc, f) => acc + f.raisedAmount, BigInt(0));
  const scenarioColor = gp.gpScenario
    ? (SCENARIO_AVATAR_COLOR[gp.gpScenario] ?? AVATAR_COLOR_FALLBACK)
    : AVATAR_COLOR_FALLBACK;

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '트랙·프로필']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1100px] mx-auto w-full">
        <MemoNote>LP-facing GP 페이지</MemoNote>

        {/* hero */}
        <Card className="mt-6 p-8">
          <div className="flex items-start gap-6 flex-wrap">
            <Avatar
              initials={getInitial(gp.name)}
              size={88}
              shape="block"
              gradientFrom={scenarioColor}
              gradientTo={`${scenarioColor}aa`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-3 flex-wrap">
                <h1 className="t-display-md">{gp.name}</h1>
                {gp.gpKacVerified && (
                  <Pill tone="success" dot>
                    K-AC 전문개인투자자 인증
                  </Pill>
                )}
                {gp.gpScenario && (
                  <Pill tone="gp">
                    {SCENARIO_FULL[gp.gpScenario]}
                  </Pill>
                )}
              </div>
              <p className="t-subhead mt-3">
                전직 {gp.gpYearsExp ?? '—'}년 · 과거 exit {gp.gpPriorExits ?? '—'}건 · LP NPS {gp.gpLpNps?.toFixed(1) ?? '—'} · 응답 SLA {gp.gpResponseSlaHours ?? 48}h
              </p>
            </div>
            <Button variant="secondary" size="md">
              ✎ 프로필 편집
            </Button>
          </div>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label="현재 운용" value={fmtShortWon(totalRaised)} sub={`${gp.managedFunds.length}개 펀드`} />
            <Stat label="평균 exit 배수" value={`${avgMultiplier}x`} sub="과거 exit 기준" tone="success" />
            <Stat label="과거 투자" value={`${PRIOR_INVESTMENTS.length}건`} sub="공개 가능분" />
            <Stat
              label="LP NPS"
              value={gp.gpLpNps?.toFixed(1) ?? '—'}
              sub="0~5 척도"
              tone="lavender"
            />
          </div>
        </Card>

        {/* GP thesis */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">GP THESIS</div>
          <h2 className="t-card-title mb-4">투자 thesis</h2>
          <Card className="p-6">
            <p className="text-[14px] text-[var(--ink-muted)] leading-[1.7] whitespace-pre-line">
              {gp.gpThesis ??
                'AI agent + vertical SaaS 도메인에 집중. 매출 ₩5천만 ~ ₩5억 구간의 1~2인 솔로 창업자에게 ₩3천만 ~ ₩2억 체크 작성. 3년 운용 후 RBI 회수 + 청산우선 1x non-participating 구조로 LP 원금 보호.'}
            </p>
          </Card>
        </section>

        {/* 운용 펀드 */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">CURRENT FUNDS</div>
          <h2 className="t-card-title mb-4">현재 운용 중인 펀드</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {gp.managedFunds.slice(0, 4).map((f) => {
              const pct = f.targetSize
                ? Math.min(100, Math.round((Number(f.raisedAmount) / Number(f.targetSize)) * 100))
                : 0;
              return (
                <Card key={f.id} className="p-5">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-[14px] font-semibold text-[var(--ink)]">{f.name}</h3>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="mono text-[18px] font-semibold text-[var(--ink)]">
                      {fmtShortWon(f.raisedAmount)}
                    </span>
                    <span className="t-caption text-[var(--ink-subtle)]">
                      / {fmtShortWon(f.targetSize)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-3 t-caption text-[var(--ink-tertiary)] flex items-center gap-3">
                    <span>최소 {fmtShortWon(f.minCheck)}</span>
                    <span>·</span>
                    <span>마감 {fmtDateKo(f.targetCloseAt)}</span>
                  </div>
                </Card>
              );
            })}
            {gp.managedFunds.length === 0 && (
              <Card className="p-5 text-[13px] text-[var(--ink-subtle)] md:col-span-2">
                운용 중인 펀드 없음.
              </Card>
            )}
          </div>
        </section>

        {/* 과거 투자 history */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">TRACK RECORD</div>
            <h2 className="t-card-title">과거 투자 history</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              GP 본인이 disclose 선택한 항목만 공개
            </span>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">회사</th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[80px]">연도</th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">도메인</th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">결과</th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)] w-[100px]">배수</th>
                </tr>
              </thead>
              <tbody>
                {PRIOR_INVESTMENTS.map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                  >
                    <td className="py-3 px-5 text-[var(--ink)] font-medium">{p.companyName}</td>
                    <td className="py-3 px-3 mono text-[12px] text-[var(--ink-muted)]">{p.year}</td>
                    <td className="py-3 px-3 text-[var(--ink-muted)]">{p.domain}</td>
                    <td className="py-3 px-3">
                      <Pill tone={OUTCOME_TONE[p.outcomeKind]} dot>
                        {p.outcome}
                      </Pill>
                    </td>
                    <td className="py-3 px-5 text-right mono">
                      {p.multiplier ? (
                        <span
                          className={
                            p.outcomeKind === 'EXIT'
                              ? 'text-[var(--success)] font-medium'
                              : p.outcomeKind === 'WROTE_OFF'
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--ink)]'
                          }
                        >
                          {p.multiplier.toFixed(1)}x
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>

        {/* 선호·SLA */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">PREFERENCES & SLA</div>
          <h2 className="t-card-title mb-4">투자 선호 + GP 약속</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Card className="p-5">
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">체크사이즈·존속기간</div>
              <ul className="space-y-2 text-[13px] text-[var(--ink-muted)]">
                <li className="flex justify-between">
                  <span>선호 체크</span>
                  <span className="mono text-[var(--ink)]">₩3천만 ~ ₩2억</span>
                </li>
                <li className="flex justify-between">
                  <span>펀드 존속</span>
                  <span className="mono text-[var(--ink)]">3 ~ 5년</span>
                </li>
                <li className="flex justify-between">
                  <span>도메인</span>
                  <span className="text-[var(--ink)]">Agent / Vertical AI / SaaS</span>
                </li>
                <li className="flex justify-between">
                  <span>매물 단계</span>
                  <span className="text-[var(--ink)]">Pre-seed / Seed / Pre-A</span>
                </li>
              </ul>
            </Card>
            <Card className="p-5">
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">GP 약속 (SLA)</div>
              <ul className="space-y-2 text-[13px] text-[var(--ink-muted)]">
                <li className="flex justify-between">
                  <span>LP 응답 SLA</span>
                  <span className="mono text-[var(--success)]">{gp.gpResponseSlaHours ?? 48}h 이내</span>
                </li>
                <li className="flex justify-between">
                  <span>분기 IR 발송</span>
                  <span className="text-[var(--ink)]">분기 +30일 내 자동</span>
                </li>
                <li className="flex justify-between">
                  <span>분배 정시률</span>
                  <span className="mono text-[var(--success)]">99%</span>
                </li>
                <li className="flex justify-between">
                  <span>K-AC 인증 갱신</span>
                  <span className="mono text-[var(--ink)]">
                    {gp.gpKacAt ? fmtDateKo(gp.gpKacAt) : '—'}
                  </span>
                </li>
              </ul>
            </Card>
          </div>
        </section>

        <p className="mt-8 t-caption text-[var(--ink-tertiary)] text-center leading-relaxed">
          ※ 본 페이지는 LP 마켓플레이스 (/investor/gp-market)에 그대로 노출. K-AC 인증 만료 시 신규 청약권유 차단.
        </p>
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone?: 'success' | 'lavender';
}) {
  const valueColor =
    tone === 'success'
      ? 'text-[var(--success)]'
      : tone === 'lavender'
        ? 'text-[var(--primary)]'
        : 'text-[var(--ink)]';
  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[20px] font-semibold mt-1 ${valueColor}`}>{value}</div>
      <div className="t-caption text-[var(--ink-subtle)] mt-0.5">{sub}</div>
    </div>
  );
}
