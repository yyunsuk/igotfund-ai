import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { KpiCard } from '@/components/ui/kpi-card';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { getSecondaryData, type LockupStatus } from './_lib/data';
import { cancelListing, createListing, requestMatch, proposeBuy } from './_lib/form-actions';

export const dynamic = 'force-dynamic';

function statusMeta(s: LockupStatus) {
  switch (s) {
    case 'LOCKED':
      return { label: 'lock-up', tone: 'neutral' as const };
    case 'NEAR_END':
      return { label: 'D-90 임박', tone: 'warn' as const };
    case 'AVAILABLE':
      return { label: '매도 가능', tone: 'success' as const };
  }
}

export default async function SecondaryPage() {
  const data = await getSecondaryData();
  if (!data) {
    return (
      <EmptyShell
        workspace="lp"
        breadcrumbs={['investor', 'Secondary']}
        message="LP 계정을 확인할 수 없습니다."
      />
    );
  }
  const { holdings, buyers, openListings, lpQualified } = data;

  let totalNav = BigInt(0);
  let availableCount = 0;
  let nearEndCount = 0;
  let activeListings = 0;
  for (const h of holdings) {
    totalNav += h.estimatedNav;
    if (h.status === 'AVAILABLE') availableCount += 1;
    if (h.status === 'NEAR_END') nearEndCount += 1;
    if (h.existingListing && h.existingListing.status !== 'CANCELLED') activeListings += 1;
  }

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', 'Secondary']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>Secondary 매도 — 3년 lock-up 만료 후 LP 양수도</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">2차거래 LP 양수도</h1>
          {activeListings > 0 ? (
            <Pill tone="lavender" dot>
              매물 {activeListings}건 진행
            </Pill>
          ) : (
            <Pill tone="success" dot>
              매수·매도 가능
            </Pill>
          )}
        </div>
        <p className="t-subhead mt-3 max-w-[760px]">
          3년 lock-up 만료 후 GP 승인 매수자에게 펀드 지분을 양도. 양도세 비과세 자동 검증.
        </p>

        {/* KPI strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="보유 펀드" value={`${holdings.length}건`} sub="FUNDED 기준" />
          <KpiCard label="추정 NAV" value={fmtShortWon(totalNav)} sub="실 매각가는 협상" />
          <KpiCard
            label="매도 가능"
            value={`${availableCount}건`}
            sub="lock-up 만료"
            tone="success"
          />
          <KpiCard label="만기 임박" value={`${nearEndCount}건`} sub="90일 내" tone="warn" />
        </div>

        {/* 보유 펀드 — lock-up status */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">MY HOLDINGS</div>
          <h2 className="t-card-title mb-4">보유 펀드 — lock-up 상태</h2>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">펀드</th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">원금</th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">추정 NAV</th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">배수</th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">lock-up</th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">매도 등록</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => {
                  const status = statusMeta(h.status);
                  return (
                    <tr
                      key={h.commitmentId}
                      className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)] align-top"
                    >
                      <td className="py-3 px-5">
                        <Link
                          href={`/investor/funds/${h.fundSlug}`}
                          className="text-[13px] font-medium text-[var(--ink)] hover:text-[var(--primary)]"
                        >
                          {h.fundName}
                        </Link>
                        <div className="t-caption text-[var(--ink-tertiary)] mt-0.5 mono">
                          입금 {fmtDateKo(h.fundedAt)}
                        </div>
                      </td>
                      <td className="py-3 px-3 mono text-right text-[var(--ink-muted)]">
                        {fmtShortWon(h.amount)}
                      </td>
                      <td className="py-3 px-3 mono text-right text-[var(--ink)] font-medium">
                        {fmtShortWon(h.estimatedNav)}
                      </td>
                      <td className="py-3 px-3 mono text-right">
                        <span
                          className={
                            h.multiplier >= 1.5
                              ? 'text-[var(--success)] font-medium'
                              : h.multiplier >= 1
                                ? 'text-[var(--ink)]'
                                : 'text-[var(--danger)]'
                          }
                        >
                          {h.multiplier.toFixed(2)}x
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <Pill tone={status.tone} dot>
                            {status.label}
                          </Pill>
                          <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                            {h.daysUntilEnd > 0 ? `D-${h.daysUntilEnd}` : `+${-h.daysUntilEnd}일`}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-5 text-right">
                        {h.existingListing ? (
                          <div className="flex flex-col items-end gap-1">
                            <Pill tone="lavender">
                              {h.existingListing.status === 'OPEN'
                                ? '매물 등록됨'
                                : h.existingListing.status === 'MATCHING'
                                  ? `매칭 ${h.existingListing.buyerCount}건`
                                  : h.existingListing.status === 'CLOSED'
                                    ? '체결 완료'
                                    : '취소됨'}
                            </Pill>
                            <span className="mono t-caption text-[var(--ink-tertiary)]">
                              {fmtShortWon(h.existingListing.askPrice)}
                            </span>
                            {h.existingListing.status !== 'CLOSED' &&
                              h.existingListing.status !== 'CANCELLED' && (
                                <form action={cancelListing}>
                                  <input type="hidden" name="id" value={h.existingListing.id} />
                                  <Button type="submit" variant="ghost" size="sm">
                                    매물 취소
                                  </Button>
                                </form>
                              )}
                          </div>
                        ) : h.status === 'AVAILABLE' ? (
                          <form action={createListing} className="inline-flex flex-col gap-1 items-end">
                            <input type="hidden" name="commitmentId" value={h.commitmentId} />
                            <input
                              type="text"
                              name="askPrice"
                              defaultValue={String(h.estimatedNav)}
                              className="w-[140px] px-2 py-1 text-[12px] mono border border-[var(--hairline)] rounded text-right"
                              aria-label="희망가"
                            />
                            <Button type="submit" variant="primary" size="sm">
                              매도 등록
                            </Button>
                          </form>
                        ) : (
                          <span className="t-caption text-[var(--ink-tertiary)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {holdings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[var(--ink-subtle)]">
                      FUNDED 약정이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </section>

        {/* 매수자 후보 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">BUYER POOL</div>
            <h2 className="t-card-title">GP 승인 매수자 후보 (anonymized)</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              {buyers.length}명 — fit-score 기준
            </span>
          </div>
          {(() => {
            const activeListings = holdings.filter(
              (h) =>
                h.existingListing &&
                h.existingListing.status !== 'CANCELLED' &&
                h.existingListing.status !== 'CLOSED',
            );
            const targetListing = activeListings[0]?.existingListing ?? null;
            const targetFundName = activeListings[0]?.fundName ?? null;
            return (
              <>
                {targetListing && (
                  <p className="mb-3 t-caption text-[var(--ink-muted)]">
                    제안 대상 매물 · <span className="text-[var(--ink)] font-medium">{targetFundName}</span>{' '}
                    <span className="mono text-[var(--ink-tertiary)]">
                      {fmtShortWon(targetListing.askPrice)}
                    </span>
                  </p>
                )}
                <div className="grid gap-3 md:grid-cols-3">
                  {buyers.map((b, idx) => (
                    <Card key={b.id} className="p-5">
                      <div className="flex items-baseline gap-2">
                        <span className="mono text-[14px] text-[var(--gp-trust)]">●</span>
                        <span className="mono text-[14px] font-semibold text-[var(--ink)]">
                          {b.alias}
                        </span>
                        {b.kac && <Pill tone="success">K-AC</Pill>}
                      </div>
                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="mono text-[28px] font-semibold text-[var(--primary)]">
                          {b.fitScore}
                        </span>
                        <span className="t-caption text-[var(--ink-subtle)]">fit-score</span>
                      </div>
                      <p className="mt-4 t-caption text-[var(--ink-tertiary)]">
                        GP가 사전 K-AC 인증한 LP. 약정 도메인·체크 사이즈는 GP가 매칭 시 disclose.
                      </p>
                      {targetListing ? (
                        <form action={requestMatch} className="mt-5">
                          <input type="hidden" name="id" value={targetListing.id} />
                          <input type="hidden" name="buyerAlias" value={b.alias} />
                          <Button
                            type="submit"
                            variant="secondary"
                            size="sm"
                            className="w-full justify-center"
                          >
                            이 LP에게 제안 보내기
                          </Button>
                        </form>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full justify-center mt-5"
                          disabled
                        >
                          매물 등록 필요
                        </Button>
                      )}
                      {idx === 0 && targetListing && (
                        <p className="mt-2 t-caption text-[var(--primary)] text-center">
                          최우선 추천
                        </p>
                      )}
                    </Card>
                  ))}
                  {buyers.length === 0 && (
                    <Card className="md:col-span-3 p-8 text-center text-[13px] text-[var(--ink-subtle)]">
                      현재 매수자 후보가 없습니다.
                    </Card>
                  )}
                </div>
              </>
            );
          })()}
        </section>

        {/* V3-9 — 매수 가능 매물 (다른 LP 등록분) */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">OPEN MARKET</div>
            <h2 className="t-card-title">매수 가능 매물</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              {openListings.length}건 · K-AC 인증 LP만 매수 가능 · 수수료 0.5% (매도·매수 각각)
            </span>
          </div>
          {openListings.length === 0 ? (
            <Card className="p-8 text-center text-[13px] text-[var(--ink-subtle)]">
              현재 양수 가능 매물이 없습니다.
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="bg-[var(--canvas)]">
                    <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">매도자 · 펀드</th>
                    <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">호가</th>
                    <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">NAV (등록 시점)</th>
                    <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">상태</th>
                    <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">매수 의향</th>
                  </tr>
                </thead>
                <tbody>
                  {openListings.map((l) => {
                    const askVsNav =
                      l.navAtListing && l.navAtListing > 0n
                        ? Number(l.askPrice) / Number(l.navAtListing)
                        : null;
                    return (
                      <tr key={l.id} className="border-t border-[var(--hairline)]">
                        <td className="py-3 px-5">
                          <span className="mono text-[12px] text-[var(--gp-trust)]">{l.sellerAlias}</span>
                          <div className="text-[13px] font-medium mt-0.5">{l.fundName}</div>
                          {l.reason && (
                            <div className="t-caption text-[var(--ink-tertiary)] mt-0.5 line-clamp-1">
                              사유: {l.reason}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 mono text-right font-medium">
                          {fmtShortWon(l.askPrice)}
                        </td>
                        <td className="py-3 px-3 mono text-right text-[var(--ink-muted)]">
                          {l.navAtListing ? fmtShortWon(l.navAtListing) : '—'}
                          {askVsNav !== null && (
                            <div className="t-caption" style={{ color: askVsNav <= 1 ? 'var(--success)' : 'var(--warning)' }}>
                              NAV 대비 {askVsNav.toFixed(2)}x
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <Pill tone={l.status === 'OPEN' ? 'lavender' : 'gp'} dot>
                            {l.status === 'OPEN' ? '매물' : '매수 의향 접수'}
                          </Pill>
                        </td>
                        <td className="py-3 px-5 text-right">
                          {l.buyerIsMe ? (
                            <Pill tone="success">내 매수 의향 접수됨</Pill>
                          ) : !lpQualified ? (
                            <span className="t-caption text-[var(--ink-tertiary)]">K-AC 필요</span>
                          ) : l.status === 'OPEN' ? (
                            <form action={proposeBuy} className="inline-block">
                              <input type="hidden" name="id" value={l.id} />
                              <Button type="submit" variant="primary" size="sm">
                                매수 의향 보내기
                              </Button>
                            </form>
                          ) : (
                            <span className="t-caption text-[var(--ink-tertiary)]">매수자 있음</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </section>

        {/* 양도세 비과세 검증 */}
        <Card className="mt-10 p-6 border-[rgba(81,194,143,0.4)] bg-[rgba(81,194,143,0.04)]">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-lg bg-[var(--success-soft)] flex items-center justify-center mono text-[var(--success)] text-[18px] font-semibold shrink-0">
              ✓
            </div>
            <div className="flex-1">
              <div className="t-eyebrow text-[var(--success)]">TAX PRE-CHECK</div>
              <h3 className="t-card-title mt-1">양도세 비과세 자동 검증</h3>
              <p className="mt-2 text-[13px] text-[var(--ink-muted)] leading-relaxed">
                조특법 16조 적용 펀드 + 3년 이상 보유 + 매수자 K-AC 인증 시 양도소득세 비과세. 매도 등록 시 자동 체크리스트 실행.
              </p>
              <ul className="mt-4 space-y-1.5 text-[12px] text-[var(--ink-muted)]">
                <li className="flex items-center gap-2">
                  <span className="mono text-[var(--success)]">✓</span> 조특법 16조 펀드 적용 확인
                </li>
                <li className="flex items-center gap-2">
                  <span className="mono text-[var(--success)]">✓</span> 3년 보유 요건 확인
                </li>
                <li className="flex items-center gap-2">
                  <span className="mono text-[var(--success)]">✓</span> 매수자 K-AC 자격 사전 검증
                </li>
                <li className="flex items-center gap-2">
                  <span className="mono text-[var(--ink-tertiary)]">○</span> 양도가액 신고 자동 발송 (매도 확정 시)
                </li>
              </ul>
            </div>
          </div>
        </Card>

        <p className="mt-8 t-caption text-[var(--ink-tertiary)] text-center leading-relaxed">
          ※ Secondary 매도는 GP 승인 + 49인 한도 재계산 + 매수자 K-AC 인증 통과 시에만 체결됩니다.
        </p>
      </div>
    </>
  );
}
