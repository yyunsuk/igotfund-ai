// /admin/funds — 내 펀드 리스트.
// 정한울 GP가 운영하는 모든 펀드를 카드 + '+ 새 펀드 결성' 큰 lavender 버튼.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { ComplianceBanner } from '@/components/shell/compliance-banner';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';
import {
  getGpWorkspace,
  getLatestComplianceEvent,
  complianceTone,
  fundStatusMeta,
  daysUntil,
  fundedCount,
  progressPct,
  stageDistribution,
} from '../_lib/gp-data';

export const dynamic = 'force-dynamic';

export default async function GPFundsListPage() {
  const gp = await getGpWorkspace();
  if (!gp) notFound();

  const compliance = await getLatestComplianceEvent();
  const tone = complianceTone(compliance?.severity);
  const funds = gp.managedFunds;

  return (
    <>
      <ComplianceBanner tone={tone}>
        {tone === 'safe' ? '🟢 ' : tone === 'warn' ? '🟡 ' : '🔴 '}
        {tone === 'safe'
          ? `SAFE · 내 펀드 ${funds.length}개 · 49인 카운터 모두 안전`
          : compliance?.message ?? ''}
      </ComplianceBanner>

      <TopBar
        workspace="gp"
        breadcrumbs={['GP', '내 펀드']}
        right={
          <Link href="/admin/fund-wizard">
            <Button variant="primary" size="sm">
              + 새 펀드 결성
            </Button>
          </Link>
        }
      />

      <div className="px-8 pt-6 pb-12 max-w-[1440px] w-full">
        <h1 className="t-display-md text-[var(--ink)]">내 펀드</h1>
        <p className="mt-1.5 text-[14px] text-[var(--ink-subtle)] mb-6">
          {gp.name} GP가 운영 중인 펀드 {funds.length}개. 카드 클릭 시 운영 상세로 이동.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {funds.map((fund) => {
            const status = fundStatusMeta(fund.status);
            const pct = progressPct(fund.raisedAmount, fund.targetSize);
            const taken = fundedCount(fund.commitments);
            const dDay = daysUntil(fund.targetCloseAt);
            const distribution = stageDistribution(fund.deals);
            return (
              <Link
                key={fund.id}
                href={`/admin/funds/${fund.slug}`}
                className="group rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 transition-colors hover:bg-[var(--surface-2)] hover:border-[var(--hairline-strong)]"
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Pill tone={status.tone} dot>
                    {status.label}
                  </Pill>
                  <span className="text-[10px] uppercase tracking-[0.4px] text-[var(--ink-tertiary)]">
                    {fund.domain}
                  </span>
                  <div className="flex-1" />
                  {fund.status === 'RAISING' && dDay > 0 && (
                    <span className="mono text-[11px] text-[var(--warning)]">D-{dDay}</span>
                  )}
                </div>

                <div className="t-card-title text-[var(--ink)]">{fund.name}</div>
                <div className="mt-1 text-[12px] text-[var(--ink-subtle)] line-clamp-2 leading-[1.5]">
                  {fund.thesis}
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline gap-2 mb-1.5">
                    <span className="mono text-[20px] font-semibold text-[var(--ink)]">
                      {fmtShortWon(fund.raisedAmount)}
                    </span>
                    <span className="mono text-[11px] text-[var(--ink-subtle)]">
                      / {fmtShortWon(fund.targetSize)}
                    </span>
                    <div className="flex-1" />
                    <span className="mono text-[12px] text-[var(--primary)] font-semibold">
                      {pct}%
                    </span>
                  </div>
                  <div className="relative h-1.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
                    <div
                      className="absolute left-0 top-0 h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background:
                          'linear-gradient(90deg, var(--primary) 0%, var(--gp-trust) 100%)',
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-[var(--ink-tertiary)]">
                    <span>LP {taken}/{fund.maxLps}명</span>
                    <span className="mono">{fund.durationMonths / 12}년 존속</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[var(--hairline)] pt-3">
                  <span className="t-eyebrow text-[10px]">매물 {fund.deals.length}</span>
                  <div className="flex-1 flex items-center gap-2">
                    {distribution.map((d) => (
                      <div key={d.stage} className="flex items-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            background: d.count > 0 ? d.color : 'var(--surface-3)',
                            outline:
                              d.count > 0
                                ? `1px solid ${d.color}`
                                : '1px solid var(--hairline)',
                            outlineOffset: -1,
                          }}
                          title={`${d.label} ${d.count}건`}
                        />
                        <span
                          className="mono text-[10px]"
                          style={{
                            color: d.count > 0 ? 'var(--ink-muted)' : 'var(--ink-tertiary)',
                          }}
                        >
                          {d.count}
                        </span>
                      </div>
                    ))}
                  </div>
                  <span className="text-[10px] text-[var(--primary)] opacity-0 transition-opacity group-hover:opacity-100">
                    상세 →
                  </span>
                </div>
              </Link>
            );
          })}

          {/* + 새 펀드 결성 큰 lavender 버튼 카드 */}
          <Link
            href="/admin/fund-wizard"
            className="group flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center transition-colors hover:bg-[rgba(139,92,246,0.06)]"
            style={{
              minHeight: 260,
              borderColor: 'rgba(139, 92, 246, 0.35)',
              background: 'rgba(139, 92, 246, 0.04)',
            }}
          >
            <div
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-[24px]"
              style={{
                background: 'linear-gradient(135deg, var(--gp-trust) 0%, var(--primary) 100%)',
                color: '#fff',
              }}
            >
              +
            </div>
            <div className="t-card-title text-[var(--gp-trust)]">새 펀드 결성</div>
            <div className="max-w-[220px] text-[12px] text-[var(--ink-subtle)] leading-[1.5]">
              2주 위저드 — 정관·약정·KVIC 자동 생성. Blind Pool / Per-Deal / Hybrid 선택.
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--gp-trust)] group-hover:translate-x-0.5 transition-transform">
              결성 위저드 시작 →
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
