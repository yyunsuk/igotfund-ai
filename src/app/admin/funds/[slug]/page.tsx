// /admin/funds/[slug] — 펀드 운영 상세 (GP view)
//  - 펀드 메타
//  - LP 명단 테이블 (이름·약정·상태·NPS)
//  - 매물 stage 분포
//  - 분배 history

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { ComplianceBanner } from '@/components/shell/compliance-banner';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { COMMIT_STATUS_LABEL, COMMIT_STATUS_TONE, TRACK_LABEL } from '@/lib/labels';
import {
  getGpWorkspace,
  getFundBySlugForGp,
  getLatestComplianceEvent,
  complianceTone,
  fundStatusMeta,
  daysUntil,
  fundedCount,
  progressPct,
  stageDistribution,
  stageDot,
} from '../../_lib/gp-data';
import { nextActionForCommitment, projectRbiSchedule, RBI_STATUS_PRESENTATION } from './_lib/data';
import { LpActionButton } from './_components/lp-action-button';

export const dynamic = 'force-dynamic';

export default async function GPFundDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [gp, compliance] = await Promise.all([
    getGpWorkspace(),
    getLatestComplianceEvent(),
  ]);
  if (!gp) notFound();

  const fund = await getFundBySlugForGp(slug, gp.id);
  if (!fund) notFound();
  const tone = complianceTone(compliance?.severity);
  const status = fundStatusMeta(fund.status);
  const dDay = daysUntil(fund.targetCloseAt);
  const pct = progressPct(fund.raisedAmount, fund.targetSize);
  const taken = fundedCount(fund.commitments);
  const distribution = stageDistribution(fund.deals);

  const rbi = projectRbiSchedule(fund);

  // 분배 history flat
  const distributions = fund.commitments
    .flatMap((c) =>
      c.distributions.map((d) => ({
        id: `${c.id}-${d.paidAt.toISOString()}`,
        lpName: c.lp.name,
        amount: d.amount,
        kind: d.kind,
        paidAt: d.paidAt,
      })),
    )
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());

  return (
    <>
      <ComplianceBanner tone={tone}>
        {tone === 'safe' ? '🟢 ' : tone === 'warn' ? '🟡 ' : '🔴 '}
        {tone === 'safe'
          ? `SAFE · ${fund.name} 49인 카운터 안전 (${taken}/${fund.maxLps})`
          : compliance?.message ?? ''}
      </ComplianceBanner>

      <TopBar
        workspace="gp"
        breadcrumbs={['GP', '내 펀드', fund.name]}
        right={
          <div className="flex items-center gap-2">
            <Link href="/admin/funds">
              <Button variant="ghost" size="sm">
                ← 목록
              </Button>
            </Link>
            <Button variant="secondary" size="sm">
              IR 작성
            </Button>
          </div>
        }
      />

      <div className="px-8 pt-6 pb-12 max-w-[1440px] w-full">
        {/* Hero — meta */}
        <div
          className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-1)] p-7 mb-6"
          style={{
            backgroundImage:
              'radial-gradient(70% 100% at 10% 0%, rgba(139, 92, 246, 0.10) 0%, rgba(139,92,246,0) 60%)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Pill tone={status.tone} dot>
              {status.label}
            </Pill>
            <Pill tone="neutral">{fund.domain}</Pill>
            <Pill tone="lavender">{TRACK_LABEL[fund.track]}</Pill>
            {fund.status === 'RAISING' && dDay > 0 && (
              <Pill tone="warn">D-{dDay} · 잔여 {fund.maxLps - taken}석</Pill>
            )}
            <div className="flex-1" />
            <span className="mono text-[11px] text-[var(--ink-tertiary)]">
              /admin/funds/{fund.slug}
            </span>
          </div>
          <h1 className="t-display-md mb-1.5 text-[var(--ink)]">{fund.name}</h1>
          <p className="max-w-[760px] text-[14px] text-[var(--ink-muted)] leading-[1.6]">
            {fund.thesis}
          </p>

          {/* progress */}
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Metric label="결성액" mono>
              <span className="text-[var(--ink)] font-semibold">{fmtShortWon(fund.raisedAmount)}</span>
              <span className="text-[var(--ink-subtle)]"> / {fmtShortWon(fund.targetSize)}</span>
            </Metric>
            <Metric label="LP" mono>
              <span className="text-[var(--ink)] font-semibold">{taken}</span>
              <span className="text-[var(--ink-subtle)]"> / {fund.maxLps}명</span>
            </Metric>
            <Metric label="존속기간" mono>
              <span className="text-[var(--ink)]">{fund.durationMonths / 12}년</span>
            </Metric>
            <Metric label="진척" mono>
              <span className="text-[var(--primary)] font-semibold">{pct}%</span>
            </Metric>
          </div>

          <div className="mt-4 relative h-2 overflow-hidden rounded-full bg-[var(--surface-3)]">
            <div
              className="absolute left-0 top-0 h-full rounded-full"
              style={{
                width: `${pct}%`,
                background: 'linear-gradient(90deg, var(--primary) 0%, var(--gp-trust) 100%)',
              }}
            />
          </div>
        </div>

        {/* Body grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* LP 명단 — 2col */}
          <section className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 lg:col-span-2">
            <div className="mb-3.5 flex items-end gap-3">
              <div>
                <div className="t-eyebrow">◔ LP 명단</div>
                <div className="t-card-title mt-1 text-[var(--ink)]">
                  {fund.commitments.length}건 약정
                </div>
              </div>
              <div className="flex-1" />
              <Button variant="secondary" size="sm">
                CSV 내보내기
              </Button>
            </div>

            <div className="overflow-x-auto -mx-5">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--hairline)] text-[10px] uppercase tracking-[0.4px] text-[var(--ink-subtle)]">
                    <th className="text-left font-medium px-5 py-2">LP</th>
                    <th className="text-right font-medium px-2 py-2">약정</th>
                    <th className="text-left font-medium px-2 py-2">상태</th>
                    <th className="text-right font-medium px-2 py-2">예상 환급</th>
                    <th className="text-center font-medium px-2 py-2">KYC</th>
                    <th className="text-right font-medium px-5 py-2">다음 액션</th>
                  </tr>
                </thead>
                <tbody>
                  {fund.commitments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[var(--ink-tertiary)]">
                        약정 LP가 없습니다.
                      </td>
                    </tr>
                  ) : (
                    fund.commitments.map((c) => {
                      const action = nextActionForCommitment(c.status);
                      return (
                        <tr
                          key={c.id}
                          className="border-b border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                        >
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-3)] text-[11px] text-[var(--ink-muted)]">
                                {c.lp.name.slice(0, 1)}
                              </span>
                              <span className="font-medium text-[var(--ink)]">{c.lp.name}</span>
                              {c.lp.lpQualified && (
                                <span className="text-[10px] text-[var(--success)]">적격</span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-right mono text-[var(--ink)]">
                            {fmtShortWon(c.amount)}
                          </td>
                          <td className="px-2 py-2.5">
                            <Pill tone={COMMIT_STATUS_TONE[c.status] ?? 'neutral'} dot>
                              {COMMIT_STATUS_LABEL[c.status] ?? c.status}
                            </Pill>
                          </td>
                          <td className="px-2 py-2.5 text-right mono text-[var(--ink-subtle)]">
                            {c.expectedTaxRefund ? fmtShortWon(c.expectedTaxRefund) : '—'}
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            {c.lp.lpKycPassed ? (
                              <span className="text-[11px] text-[var(--success)]">✓</span>
                            ) : (
                              <span className="text-[11px] text-[var(--warning)]">대기</span>
                            )}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <LpActionButton commitmentId={c.id} action={action} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Stage 분포 */}
          <section className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
            <div className="mb-3.5">
              <div className="t-eyebrow">▢ 매물 stage 분포</div>
              <div className="t-card-title mt-1 text-[var(--ink)]">{fund.deals.length}건</div>
            </div>

            {fund.deals.length === 0 ? (
              <div className="py-8 text-center text-[12px] text-[var(--ink-tertiary)]">
                연결된 매물이 없습니다.
              </div>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const max = Math.max(1, ...distribution.map((x) => x.count));
                  return distribution.map((d) => {
                    const w = d.count > 0 ? (d.count / max) * 100 : 4;
                    return (
                      <div key={d.stage}>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ background: d.color }}
                            />
                            <span className="text-[var(--ink-muted)]">{d.label}</span>
                          </span>
                          <span className="mono text-[var(--ink-muted)]">{d.count}</span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-[var(--surface-3)]">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${w}%`, background: d.color }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}

            <hr className="hr my-4" />

            <div>
              <div className="t-eyebrow mb-2.5">연결 매물</div>
              <ul className="space-y-1.5">
                {fund.deals.map((fd) => {
                  const sd = stageDot(fd.stage);
                  return (
                    <li
                      key={fd.id}
                      className="flex items-center gap-2 rounded-md bg-[var(--canvas)] px-2.5 py-2 border border-[var(--hairline)]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: sd.color }} />
                      <span className="text-[12px] font-medium text-[var(--ink)] truncate">
                        {fd.deal.companyName}
                      </span>
                      <span className="ml-auto text-[10px] text-[var(--ink-subtle)] mono">
                        {sd.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {/* RBI 분배 schedule */}
          <section className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 lg:col-span-3">
            <div className="mb-3.5 flex items-end gap-3">
              <div>
                <div className="t-eyebrow">◈ RBI 분배 schedule</div>
                <div className="t-card-title mt-1 text-[var(--ink)]">
                  다음 분배 <span className="text-[var(--try-amber)] mono">D-{rbi.nextDdays}</span>
                </div>
              </div>
              <div className="flex-1" />
              <div className="text-right text-[11px] text-[var(--ink-subtle)]">
                YTD 지급 <span className="mono text-[var(--ink-muted)]">{fmtShortWon(rbi.ytdPaid)}</span>{' '}
                · 향후 4분기 <span className="mono text-[var(--ink-muted)]">{fmtShortWon(rbi.totalProjected)}</span>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {rbi.quarters.map((q) => {
                const tone = RBI_STATUS_PRESENTATION[q.status];
                return (
                  <div
                    key={q.label}
                    className="rounded-lg border p-3"
                    style={{ background: tone.bg, borderColor: tone.border }}
                  >
                    <div className="t-eyebrow text-[10px] text-[var(--ink-tertiary)]">{q.label}</div>
                    <div className="mono text-[18px] font-semibold mt-1 text-[var(--ink)]">
                      {fmtShortWon(q.amount)}
                    </div>
                    <div className="text-[11px] mt-1.5" style={{ color: tone.border }}>
                      {tone.label}
                      {q.paidAt && <span className="text-[var(--ink-tertiary)] ml-1.5">· {fmtDateKo(q.paidAt)}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="t-caption text-[var(--ink-tertiary)] mt-3 leading-relaxed">
              raisedAmount × RBI 7%/년 ÷ 4분기 기반 산출. 실 분배는 매물 매출에 따라 변동.
            </p>
          </section>

          {/* 분배 history — full width */}
          <section className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 lg:col-span-3">
            <div className="mb-3.5 flex items-end gap-3">
              <div>
                <div className="t-eyebrow">⌁ 분배 history</div>
                <div className="t-card-title mt-1 text-[var(--ink)]">
                  {distributions.length}건 누적
                </div>
              </div>
              <div className="flex-1" />
              <span className="text-[11px] text-[var(--ink-subtle)] mono">
                RBI · 배당 · EXIT
              </span>
            </div>

            {distributions.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-[var(--ink-tertiary)]">
                아직 분배가 없습니다. RBI / EXIT 발생 시 자동 기록됩니다.
              </div>
            ) : (
              <div className="overflow-x-auto -mx-5">
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--hairline)] text-[10px] uppercase tracking-[0.4px] text-[var(--ink-subtle)]">
                      <th className="text-left font-medium px-5 py-2">지급일</th>
                      <th className="text-left font-medium px-2 py-2">LP</th>
                      <th className="text-left font-medium px-2 py-2">유형</th>
                      <th className="text-right font-medium px-5 py-2">금액</th>
                    </tr>
                  </thead>
                  <tbody>
                    {distributions.map((d) => (
                      <tr key={d.id} className="border-b border-[var(--hairline)]">
                        <td className="px-5 py-2.5 mono text-[var(--ink-muted)]">
                          {fmtDateKo(d.paidAt)}
                        </td>
                        <td className="px-2 py-2.5 text-[var(--ink)]">{d.lpName}</td>
                        <td className="px-2 py-2.5">
                          <span className="mono text-[11px] text-[var(--gp-trust)]">{d.kind}</span>
                        </td>
                        <td className="px-5 py-2.5 text-right mono font-medium text-[var(--ink)]">
                          {fmtShortWon(d.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Metric({
  label,
  children,
  mono,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="t-eyebrow text-[10px] mb-1">{label}</div>
      <div className={mono ? 'mono text-[18px]' : 'text-[18px]'}>{children}</div>
    </div>
  );
}
