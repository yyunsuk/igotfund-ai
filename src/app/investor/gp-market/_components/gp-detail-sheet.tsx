import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { CloseParamButton } from '@/components/ui/close-param-button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { FUND_STATUS_LABEL, FUND_STATUS_TONE } from '@/lib/labels';
import { Avatar } from '@/components/ui/avatar';
import { FavoriteButton } from './favorite-button';
import type { GpDetail } from '../_lib/types';

export function GpDetailSheet({ gp }: { gp: GpDetail }) {
  return (
    <aside className="sticky top-4 self-start max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)]">
      {/* header */}
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--hairline)] bg-[var(--surface-1)] px-5 py-3.5">
        <Pill tone="gp">{gp.scenarioLabel}</Pill>
        <span className="t-eyebrow text-[var(--ink-tertiary)]">GP 상세</span>
        <div className="flex-1" />
        <CloseParamButton paramKey="gp" />
      </div>

      <div className="p-5">
        {/* avatar + name */}
        <div className="flex items-start gap-3.5">
          <Avatar shape="block" initials={gp.initials} gradientFrom={gp.avatarColor} size={56} />
          <div className="min-w-0 flex-1">
            <h2 className="t-card-title">{gp.name} GP</h2>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <span className="text-[12px] text-[var(--ink-subtle)]">{gp.scenarioFull}</span>
              {gp.kacVerified && (
                <Pill tone="success" dot>
                  K-AC ✓
                </Pill>
              )}
            </div>
            <p className="t-caption text-[var(--ink-tertiary)] mt-1">{gp.bio}</p>
          </div>
        </div>

        {/* track stats */}
        <div className="mt-5 grid grid-cols-4 gap-2">
          <Stat label="누적 펀드" value={String(gp.fundCount)} />
          <Stat label="EXIT" value={String(gp.priorExits ?? 0)} />
          <Stat label="LP NPS" value={gp.lpNps != null ? Math.round(gp.lpNps).toString() : '—'} />
          <Stat label="응답 SLA" value={`${gp.responseSlaHours ?? 48}h`} />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat label="총 AUM" value={fmtShortWon(gp.totalAum)} small />
          <Stat label="누적 LP 약정" value={`${gp.totalLpSeats}석`} small />
        </div>

        {gp.kacAt && (
          <div className="mt-2 t-caption text-[var(--ink-tertiary)]">
            K-AC 인증일 {fmtDateKo(gp.kacAt)}
          </div>
        )}

        {/* thesis */}
        <section className="mt-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">▦ Thesis</div>
          <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5 text-[13px] leading-[1.7] text-[var(--ink-muted)] whitespace-pre-wrap">
            {gp.thesisLong}
          </div>
        </section>

        {/* raising fund CTA */}
        {gp.raisingFund && (
          <section className="mt-5">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">⛯ 결성 중 펀드</div>
            <div className="rounded-lg border border-[var(--primary)] bg-[var(--surface-2)] p-3.5">
              <div className="flex items-start gap-2 mb-2">
                <span className="t-body font-medium text-[var(--ink)] flex-1">
                  {gp.raisingFund.name}
                </span>
                <FavoriteButton
                  fundId={gp.raisingFund.id}
                  initialFavored={gp.raisingFund.isFavorite}
                />
              </div>
              <div className="mb-2 mono text-[12px] text-[var(--ink-subtle)]">
                {fmtShortWon(gp.raisingFund.raisedAmount)} / {fmtShortWon(gp.raisingFund.targetSize)}{' '}
                · {gp.raisingFund.committedLps}/{gp.raisingFund.maxLps}명 · D-{gp.raisingFund.dDay}
              </div>
              <ProgressBar
                value={gp.raisingFund.pctRaised}
                tone="primary"
                trackTone="softer"
                className="mb-3"
              />
              <div className="flex gap-2">
                <Button asChild variant="primary" size="sm" className="flex-1 justify-center">
                  <Link href={`/investor/funds/${gp.raisingFund.slug}`}>펀드 상세</Link>
                </Button>
                <Button asChild variant="secondary" size="sm" className="flex-1 justify-center">
                  <Link href={`/investor/simulator?fund=${gp.raisingFund.slug}`}>시뮬레이터</Link>
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* fund history */}
        {gp.fundHistory.length > 0 && (
          <section className="mt-5">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">⛞ 펀드 history</div>
            <div className="space-y-1.5">
              {gp.fundHistory.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center gap-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-2.5 text-[12px]"
                >
                  <span className="mono text-[11px] text-[var(--ink-tertiary)] w-10">
                    '{String(f.vintage).slice(2)}
                  </span>
                  <Pill tone={FUND_STATUS_TONE[f.status]}>{FUND_STATUS_LABEL[f.status]}</Pill>
                  <span className="flex-1 truncate text-[var(--ink-muted)]">{f.name}</span>
                  <span className="mono text-[11px] text-[var(--ink-subtle)]">
                    {fmtShortWon(f.raisedAmount)}
                  </span>
                  <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                    inv {f.invested}
                  </span>
                  <span
                    className="mono text-[11px] font-semibold"
                    style={{
                      color:
                        f.multipleX >= 1.5
                          ? 'var(--success)'
                          : f.multipleX >= 1
                            ? 'var(--ink-muted)'
                            : 'var(--warning)',
                    }}
                  >
                    {f.multipleX.toFixed(1)}x
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LP reviews */}
        {gp.reviews.length > 0 && (
          <section className="mt-5">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">✎ LP 후기</div>
            <div className="space-y-2.5">
              {gp.reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-3)] text-[10px] font-semibold text-[var(--ink-muted)]">
                      {r.lpInitial}
                    </span>
                    <span className="text-[12px] font-medium text-[var(--ink)]">{r.lpName} LP</span>
                    <span
                      className="mono text-[11px]"
                      style={{ color: r.rating >= 4 ? 'var(--try-amber)' : 'var(--ink-tertiary)' }}
                    >
                      {'★'.repeat(r.rating)}
                      <span className="text-[var(--ink-tertiary)]">{'★'.repeat(5 - r.rating)}</span>
                    </span>
                    <div className="flex-1" />
                    <span className="mono text-[10px] text-[var(--ink-tertiary)]">
                      {r.daysAgo}일 전
                    </span>
                  </div>
                  <p className="text-[12px] leading-[1.55] text-[var(--ink-muted)]">{r.text}</p>
                  <div className="mt-1 t-caption text-[var(--ink-tertiary)]">{r.fundName}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CTA — 면담 신청 */}
        <section className="mt-6 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4 text-center">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">⛬ thesis 면담</div>
          <p className="text-[12px] text-[var(--ink-subtle)] mb-3">
            {gp.name} GP와 30분 thesis 면담 (Cal.com 예약)
          </p>
          <Button variant="primary" size="sm" className="w-full justify-center">
            면담 신청 (베타 — 곧 활성화)
          </Button>
        </section>
      </div>
    </aside>
  );
}

function Stat({ label, value, small = false }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-2">
      <div className="t-eyebrow text-[10px] text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono ${small ? 'text-[12px]' : 'text-[14px]'} font-semibold mt-0.5 text-[var(--ink)]`}>
        {value}
      </div>
    </div>
  );
}
