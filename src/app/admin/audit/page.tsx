// P · /admin/audit — K-AC 자격 만료 + 교육 이수
import { TopBar } from '@/components/shell/top-bar';
import { ComplianceBanner } from '@/components/shell/compliance-banner';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { ProgressBar } from '@/components/ui/progress-bar';
import { fmtDateKo } from '@/lib/formatters';
import { getGpWorkspace } from '../_lib/gp-data';
import {
  buildRenewalTimeline,
  daysUntil,
  getEducationHistory,
  getUpcomingEducation,
  kacExpireDate,
  kacRenewalTone,
} from './_lib/data';
import { RenewButton } from './_components/RenewButton';

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  COMPLETED: '이수',
  IN_PROGRESS: '진행 중',
  CANCELLED: '취소',
};

export default async function AuditPage() {
  const gp = await getGpWorkspace();

  if (!gp) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '자격·교육']} />
        <div className="flex-1 p-12 text-center text-[var(--ink-subtle)]">GP 정보 없음</div>
      </>
    );
  }

  const expireAt = kacExpireDate(gp.gpKacAt);
  const daysLeft = expireAt ? daysUntil(expireAt) : null;
  const tone = kacRenewalTone(daysLeft);

  const banner =
    tone === 'safe'
      ? `K-AC 자격 유효 · 만료까지 D-${daysLeft}`
      : tone === 'warn'
        ? `K-AC 갱신 권장 — 만료까지 D-${daysLeft}`
        : daysLeft != null && daysLeft >= 0
          ? `K-AC 갱신 임박 — 만료까지 D-${daysLeft}`
          : 'K-AC 자격 만료 — 즉시 재인증 필요';

  const history = getEducationHistory();
  const upcoming = getUpcomingEducation();
  const timeline = buildRenewalTimeline(gp.gpKacAt);

  const totalHours = history
    .filter((e) => e.status === 'COMPLETED')
    .reduce((acc, e) => acc + e.hours, 0);

  // 갱신 진행도 (기간 경과 / 총 유효기간)
  let renewalPct = 0;
  if (gp.gpKacAt && expireAt) {
    const total = expireAt.getTime() - gp.gpKacAt.getTime();
    const elapsed = Date.now() - gp.gpKacAt.getTime();
    renewalPct = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  }

  const upcomingSeatsPct = Math.round(
    ((upcoming.totalSeats - upcoming.remainingSeats) / upcoming.totalSeats) * 100,
  );

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '자격·교육']} />
      <ComplianceBanner tone={tone}>{banner}</ComplianceBanner>

      <div className="flex-1 px-8 py-8 max-w-[1280px] mx-auto w-full">
        <MemoNote>P · K-AC 자격 · 교육 이수 OS</MemoNote>
        <h1 className="t-display-md mt-5">{gp.name} GP — 자격·교육</h1>
        <p className="t-subhead mt-3">
          K-AC 전문개인투자자 자격 갱신 · 보수교육 history · 다음 의무 교육 알림
        </p>

        {/* K-AC hero */}
        <section className="mt-8">
          <Card className="p-7 relative overflow-hidden">
            <div
              aria-hidden
              className="absolute inset-0 pointer-events-none opacity-30"
              style={{
                background:
                  'radial-gradient(420px 220px at 92% 10%, rgba(139,92,246,0.18), transparent 70%)',
              }}
            />
            <div className="relative flex flex-wrap items-start gap-6">
              <div className="flex-1 min-w-[260px]">
                <div className="flex items-center gap-2">
                  <div className="t-eyebrow text-[var(--ink-tertiary)]">K-AC 전문개인투자자</div>
                  {gp.gpKacVerified ? (
                    <Pill tone="gp" dot>
                      인증 완료
                    </Pill>
                  ) : (
                    <Pill tone="danger" dot>
                      미인증
                    </Pill>
                  )}
                  <Pill
                    tone={tone === 'safe' ? 'success' : tone === 'warn' ? 'warn' : 'danger'}
                    dot
                  >
                    {daysLeft != null
                      ? daysLeft >= 0
                        ? `D-${daysLeft}`
                        : `D+${-daysLeft}`
                      : '미인증'}
                  </Pill>
                </div>
                <h2 className="t-card-title mt-3 text-[var(--ink)]">
                  {tone === 'safe'
                    ? '자격 유효 — 갱신 시기까지 충분히 여유'
                    : tone === 'warn'
                      ? '갱신 권장 — 90일 이내 만료'
                      : '갱신 임박 — 30일 이내 처리 필요'}
                </h2>
                <p className="t-body mt-2 text-[var(--ink-muted)] max-w-[520px]">
                  한국벤처투자협회 K-AC 자격은 2년 주기 갱신 의무. 만료 90일 전부터 갱신
                  신청이 가능하며, 보수교육 16시간 이상 이수 시 자동 갱신 가능.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-5">
                  <Field
                    label="인증일"
                    value={gp.gpKacAt ? fmtDateKo(gp.gpKacAt) : '—'}
                  />
                  <Field
                    label="만료 예정"
                    value={expireAt ? fmtDateKo(expireAt) : '—'}
                  />
                  <Field
                    label="잔여"
                    value={
                      daysLeft != null
                        ? daysLeft >= 0
                          ? `D-${daysLeft}일`
                          : `D+${-daysLeft}일`
                        : '—'
                    }
                  />
                </div>

                <div className="mt-5">
                  <ProgressBar
                    value={renewalPct}
                    size="md"
                    tone={tone === 'danger' ? 'risk' : 'primary-amber'}
                    glow
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--ink-tertiary)]">
                    <span className="mono">유효기간 경과 {renewalPct}%</span>
                    <span className="mono">2년 / {KAC_VALID_YEARS_LABEL}</span>
                  </div>
                </div>
              </div>

              <div className="shrink-0">
                <RenewButton />
                <div className="mt-3 text-[11px] text-[var(--ink-tertiary)] text-right">
                  ※ 만료 90일 전부터 신청 가능
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* 자격 갱신 timeline */}
        <section className="mt-8">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">자격 갱신 타임라인</div>
          <Card className="p-6">
            <ol className="relative space-y-5 pl-5">
              <span
                aria-hidden
                className="absolute left-[7px] top-2 bottom-2 w-px bg-[var(--hairline)]"
              />
              {timeline.map((step) => {
                const dotColor =
                  step.state === 'done'
                    ? 'var(--success)'
                    : step.state === 'current'
                      ? 'var(--try-amber)'
                      : 'var(--ink-tertiary)';
                const labelColor =
                  step.state === 'done'
                    ? 'text-[var(--ink-muted)]'
                    : step.state === 'current'
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--ink-subtle)]';
                return (
                  <li key={step.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute -left-5 top-1.5 h-3 w-3 rounded-full ring-2 ring-[var(--surface-1)]"
                      style={{ background: dotColor }}
                    />
                    <div className="flex items-center gap-2">
                      <div className={`text-[13px] font-medium ${labelColor}`}>
                        {step.label}
                      </div>
                      {step.state === 'current' && (
                        <Pill tone="amber" dot>
                          현재
                        </Pill>
                      )}
                      {step.state === 'done' && (
                        <Pill tone="success">✓</Pill>
                      )}
                      <div className="flex-1" />
                      <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                        {step.date ? fmtDateKo(step.date) : '—'}
                      </span>
                    </div>
                    <div className="t-caption text-[var(--ink-tertiary)] mt-0.5">
                      {step.caption}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </section>

        {/* 다음 의무 교육 + 누적 이수 시간 */}
        <section className="mt-8 grid lg:grid-cols-[1fr_360px] gap-5">
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <div className="t-eyebrow text-[var(--ink-tertiary)]">다음 의무 교육</div>
              <Pill tone="lavender" dot>
                신청 가능
              </Pill>
            </div>
            <h3 className="t-card-title mt-2">{upcoming.title}</h3>
            <div className="mt-3 grid grid-cols-3 gap-4">
              <Field label="일자" value={fmtDateKo(upcoming.scheduledAt)} />
              <Field label="주관" value={upcoming.organizer} />
              <Field label="시간" value={`${upcoming.hours}h`} />
            </div>
            <div className="mt-5">
              <div className="flex items-center justify-between text-[12px] mb-1.5">
                <span className="text-[var(--ink-muted)]">잔여 좌석</span>
                <span className="mono text-[var(--ink)]">
                  {upcoming.remainingSeats} / {upcoming.totalSeats}
                </span>
              </div>
              <ProgressBar value={upcomingSeatsPct} tone="primary-trust" />
            </div>
            <div className="mt-5 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3 text-[12px] text-[var(--ink-muted)]">
              ◇ 8시간 이수 시 K-AC 갱신 보수교육 시간으로 자동 인정.
            </div>
          </Card>

          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">누적 이수 시간</div>
            <div className="mt-3 mono text-[48px] font-semibold leading-none text-[var(--gp-trust)]">
              {totalHours}
              <span className="text-[18px] text-[var(--ink-subtle)] ml-1 font-normal">h</span>
            </div>
            <div className="mt-2 t-caption text-[var(--ink-subtle)]">
              최근 2년 보수교육 합산 · 갱신 요건 16h
            </div>
            <div className="mt-4">
              <ProgressBar
                value={Math.min(100, Math.round((totalHours / 16) * 100))}
                tone="amber-primary"
              />
              <div className="mt-1.5 text-[11px] text-[var(--ink-tertiary)] mono">
                갱신 요건 충족도 {Math.min(100, Math.round((totalHours / 16) * 100))}%
              </div>
            </div>
          </Card>
        </section>

        {/* 교육 이수 history table */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">교육 이수 히스토리</div>
              <h2 className="t-card-title mt-1.5">최근 보수교육 {history.length}건</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="neutral">총 {totalHours}h</Pill>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--hairline)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    일자
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    주관
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    과목
                  </th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    시간
                  </th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    상태
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                  >
                    <td className="py-3 px-5 mono text-[12px] text-[var(--ink-muted)]">
                      {fmtDateKo(row.date)}
                    </td>
                    <td className="py-3 px-3 text-[var(--ink-muted)]">{row.organizer}</td>
                    <td className="py-3 px-3 text-[var(--ink)]">{row.subject}</td>
                    <td className="py-3 px-3 text-right mono text-[var(--ink)]">{row.hours}h</td>
                    <td className="py-3 px-5 text-right">
                      <Pill
                        tone={
                          row.status === 'COMPLETED'
                            ? 'success'
                            : row.status === 'IN_PROGRESS'
                              ? 'warn'
                              : 'neutral'
                        }
                        dot
                      >
                        {row.status === 'COMPLETED' && '✓ '}
                        {STATUS_LABEL[row.status]}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      </div>
    </>
  );
}

const KAC_VALID_YEARS_LABEL = '24개월';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="t-caption text-[var(--ink-subtle)]">{label}</div>
      <div className="mono text-[14px] mt-1 text-[var(--ink)]">{value}</div>
    </div>
  );
}
