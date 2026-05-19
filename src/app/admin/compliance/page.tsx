// P5 · 컴플라이언스 대시보드
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { ComplianceBanner } from '@/components/shell/compliance-banner';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { ProgressBar } from '@/components/ui/progress-bar';
import { fmtDateKo, fmtRelativeKo, fmtShortWon } from '@/lib/formatters';
import { AnimatedNumber } from '@/components/ui/animated-number';
import type { ComplianceSeverity } from '@prisma/client';
import {
  build6MonthSeries,
  fundedCount,
  getComplianceData,
  getSuasionScanHistory,
  isAcknowledged,
  type SeverityFilter,
} from './_lib/data';
import { CommitTrendChart } from './_components/CommitTrendChart';
import { AcknowledgeButton } from './_components/AcknowledgeButton';

export const dynamic = 'force-dynamic';

const SEVERITY_TONE: Record<ComplianceSeverity, 'success' | 'warn' | 'danger'> = {
  SAFE: 'success',
  WARN: 'warn',
  DANGER: 'danger',
};

const KIND_LABEL: Record<string, string> = {
  '49_THRESHOLD': '49인 한도',
  SUSPICIOUS_LANG: '청약권유 LLM 스캔',
  SIX_MONTH_AGG: '6개월 합산',
};

const SEVERITY_FILTERS: { id: SeverityFilter; label: string; tone?: 'success' | 'warn' | 'danger' }[] = [
  { id: 'ALL', label: '전체' },
  { id: 'SAFE', label: 'SAFE', tone: 'success' },
  { id: 'WARN', label: 'WARN', tone: 'warn' },
  { id: 'DANGER', label: 'DANGER', tone: 'danger' },
];

const SUASION_TONE: Record<'PASS' | 'WARN' | 'BLOCK', 'success' | 'warn' | 'danger'> = {
  PASS: 'success',
  WARN: 'warn',
  BLOCK: 'danger',
};

const SUASION_LABEL: Record<'PASS' | 'WARN' | 'BLOCK', string> = {
  PASS: '통과',
  WARN: '경고',
  BLOCK: '차단',
};

function parseSeverity(s: string | undefined): SeverityFilter {
  if (s === 'SAFE' || s === 'WARN' || s === 'DANGER') return s;
  return 'ALL';
}

export default async function CompliancePage({
  searchParams,
}: {
  searchParams: Promise<{ severity?: string }>;
}) {
  const sp = await searchParams;
  const severityFilter = parseSeverity(sp.severity);

  const data = await getComplianceData(severityFilter);
  if (!data) {
    return (
      <EmptyShell
        workspace="gp"
        breadcrumbs={['admin', '컴플라이언스']}
        message="GP 계정을 확인할 수 없습니다."
      />
    );
  }
  const { gp, events, severityCounts } = data;

  if (!gp) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '컴플라이언스']} />
        <div className="flex-1 p-12 text-center">GP 정보 없음</div>
      </>
    );
  }

  const dangerEvent = events.find((e) => e.severity === 'DANGER');
  const worstTone: 'safe' | 'warn' | 'danger' = dangerEvent
    ? 'danger'
    : events.find((e) => e.severity === 'WARN')
      ? 'warn'
      : 'safe';

  const totalEvents = severityCounts.ALL;
  const violations = 0; // 시드 기준 위반 0건
  const blocked = severityCounts.DANGER;
  const reviewQueue = severityCounts.WARN + severityCounts.DANGER;

  // Default fund for cohort view
  const firstFund = gp.managedFunds[0] ?? null;
  const series = build6MonthSeries(firstFund);

  // 49인 카운터 — FUNDED 기준 (실제 입금 완료)
  const fundFundedCounts = gp.managedFunds.map((f) => ({
    fund: f,
    funded: fundedCount(f.commitments),
    fundedAmount: f.commitments
      .filter((c) => c.status === 'FUNDED')
      .reduce((acc, c) => acc + c.amount, BigInt(0)),
  }));

  const firstFundFunded = firstFund ? fundedCount(firstFund.commitments) : 0;
  const firstFundFundedAmount = firstFund
    ? firstFund.commitments
        .filter((c) => c.status === 'FUNDED')
        .reduce((acc, c) => acc + c.amount, BigInt(0))
    : BigInt(0);

  // K-AC expiry simulation: 2년 유효 가정
  const kacExpire = gp.gpKacAt ? new Date(gp.gpKacAt.getTime() + 2 * 365 * 86_400_000) : null;
  const kacDaysLeft = kacExpire ? Math.ceil((+kacExpire - Date.now()) / 86_400_000) : null;

  const suasionScans = getSuasionScanHistory().slice(0, 10);

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '컴플라이언스']} />
      <ComplianceBanner tone={worstTone}>
        {worstTone === 'danger' && `의심 표현 ${blocked}건 발견 — 자동 차단 처리됨`}
        {worstTone === 'warn' && '49인 한도 임박 — 모니터링 강화'}
        {worstTone === 'safe' && '모든 컴플라이언스 검사 통과 · 위반 0건'}
      </ComplianceBanner>

      <div className="flex-1 px-8 py-8 max-w-[1280px] mx-auto w-full">
        <MemoNote>P5 — 컴플라이언스 대시보드</MemoNote>
        <h1 className="t-display-md mt-5">{gp.name} GP — 컴플라이언스 OS</h1>
        <p className="t-subhead mt-3">
          49인 카운터 · 6개월 합산 · 청약권유 스캔 · K-AC 만료 자동 모니터링
        </p>

        {/* KPI strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiTile label="위반 (이번 분기)" value={violations} tone="success" />
          <KpiTile label="검토 대기" value={reviewQueue} tone="warn" />
          <KpiTile label="자동 차단" value={blocked} tone="danger" />
          <KpiTile label="총 이벤트" value={totalEvents} tone="lavender" />
        </div>

        {/* 49 hero + 6m chart */}
        <section className="mt-8 grid lg:grid-cols-[360px_1fr] gap-5">
          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">49인 카운터 (FUNDED)</div>
            <div className="mt-3 text-[14px] text-[var(--ink-muted)]">
              {firstFund?.name ?? '활성 펀드'}
            </div>
            <div className="mt-3 mono text-[68px] font-bold leading-none text-[var(--primary)]">
              <AnimatedNumber value={firstFundFunded} format="int" />
              <span className="text-[24px] text-[var(--ink-subtle)] ml-2 font-normal">/ 49</span>
            </div>
            <div className="mt-2 t-caption text-[var(--ink-subtle)]">
              잔여 {49 - firstFundFunded}석 · 입금 합산{' '}
              <span className="mono text-[var(--ink-muted)]">
                {fmtShortWon(firstFundFundedAmount)}
              </span>
            </div>
            <div className="mt-5">
              <ProgressBar
                value={Math.min(100, (firstFundFunded / 49) * 100)}
                size="md"
                tone="primary-amber"
              />
            </div>
            <div className="mt-5 space-y-2">
              {fundFundedCounts.map(({ fund, funded, fundedAmount }) => (
                <div
                  key={fund.id}
                  className="flex items-center justify-between text-[12px]"
                >
                  <span className="text-[var(--ink-muted)] truncate flex-1 mr-2">
                    {fund.name}
                  </span>
                  <span className="mono text-[var(--ink-tertiary)] mr-3">
                    {fmtShortWon(fundedAmount)}
                  </span>
                  <span className="mono text-[var(--ink)]">{funded} / 49</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-end gap-3 mb-3">
              <div>
                <div className="t-eyebrow text-[var(--ink-tertiary)]">6개월 합산</div>
                <h2 className="t-card-title mt-1">LP 누계 추이</h2>
              </div>
              <div className="flex-1" />
              <Pill tone="amber">49 limit</Pill>
            </div>
            <CommitTrendChart data={series} />
          </Card>
        </section>

        {/* auto-checks strip */}
        <section className="mt-8">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">자동 검사 상태</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <CheckTile label="49인 카운터" lastAt={new Date()} tone="success" />
            <CheckTile label="6개월 합산" lastAt={new Date()} tone="success" />
            <CheckTile
              label="청약권유 LLM"
              lastAt={new Date()}
              tone={blocked > 0 ? 'danger' : 'success'}
            />
            <CheckTile label="4-eyes 송금" lastAt={new Date()} tone="success" />
          </div>
        </section>

        {/* suspicious queue with severity filter */}
        <section className="mt-10">
          <div className="flex items-end mb-3 flex-wrap gap-2">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">SUSPICIOUS QUEUE</div>
              <h2 className="t-card-title mt-1.5">의심 큐 + LLM 스캔</h2>
            </div>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              {SEVERITY_FILTERS.map((f) => {
                const active = f.id === severityFilter;
                const count = severityCounts[f.id];
                return (
                  <Link
                    key={f.id}
                    href={f.id === 'ALL' ? '/admin/compliance' : `/admin/compliance?severity=${f.id}`}
                    scroll={false}
                    className={`px-3 py-1.5 rounded-md text-[12px] border transition-colors flex items-center gap-1.5 ${
                      active
                        ? 'bg-[var(--surface-3)] text-[var(--ink)] border-[var(--gp-trust)]'
                        : 'bg-[var(--surface-1)] text-[var(--ink-subtle)] border-[var(--hairline)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {f.tone && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          background:
                            f.tone === 'success'
                              ? 'var(--success)'
                              : f.tone === 'warn'
                                ? 'var(--warning)'
                                : 'var(--danger)',
                        }}
                      />
                    )}
                    {f.label}
                    <span className="mono text-[11px] text-[var(--ink-tertiary)]">{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--hairline)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    severity
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    종류
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    메시지
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    감지 시각
                  </th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    액션
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => {
                  const ack = isAcknowledged(e.metadata);
                  return (
                    <tr
                      key={e.id}
                      className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                    >
                      <td className="py-3 px-5">
                        <Pill tone={SEVERITY_TONE[e.severity]} dot>
                          {e.severity}
                        </Pill>
                      </td>
                      <td className="py-3 px-3 text-[var(--ink-muted)]">
                        {KIND_LABEL[e.kind] ?? e.kind}
                      </td>
                      <td
                        className={`py-3 px-3 max-w-[440px] truncate ${
                          ack ? 'text-[var(--ink-tertiary)] line-through' : 'text-[var(--ink)]'
                        }`}
                      >
                        {e.message}
                      </td>
                      <td className="py-3 px-3 mono text-[12px] text-[var(--ink-subtle)]">
                        {fmtRelativeKo(e.createdAt)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <AcknowledgeButton eventId={e.id} initialAcknowledged={ack} />
                      </td>
                    </tr>
                  );
                })}
                {events.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-[var(--ink-subtle)] text-[13px]"
                    >
                      {severityFilter === 'ALL'
                        ? '감지된 이벤트가 없습니다.'
                        : `${severityFilter} 단계 이벤트가 없습니다.`}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </section>

        {/* 청약권유 스캔 history (최근 10건) */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">청약권유 스캔 히스토리</div>
              <h2 className="t-card-title mt-1.5">최근 발송 검수 (최근 10건)</h2>
            </div>
            <div className="flex-1" />
            <Pill tone="lavender">LLM v2</Pill>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--hairline)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    결과
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    채널
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    수신자
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">
                    사유
                  </th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    스캔 시각
                  </th>
                </tr>
              </thead>
              <tbody>
                {suasionScans.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                  >
                    <td className="py-3 px-5">
                      <Pill tone={SUASION_TONE[row.outcome]} dot>
                        {SUASION_LABEL[row.outcome]}
                      </Pill>
                    </td>
                    <td className="py-3 px-3 text-[var(--ink-muted)]">{row.channel}</td>
                    <td className="py-3 px-3 text-[var(--ink)]">{row.recipientHint}</td>
                    <td className="py-3 px-3 text-[var(--ink-muted)] max-w-[360px] truncate">
                      {row.reason}
                    </td>
                    <td className="py-3 px-5 text-right mono text-[12px] text-[var(--ink-subtle)]">
                      {fmtRelativeKo(row.scannedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>

        {/* K-AC */}
        <section className="mt-10">
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="t-eyebrow text-[var(--ink-tertiary)]">K-AC 전문개인투자자</div>
              <div className="flex-1" />
              {gp.gpKacVerified ? (
                <Pill tone="success" dot>
                  인증 완료
                </Pill>
              ) : (
                <Pill tone="danger" dot>
                  미인증
                </Pill>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-4">
              <div>
                <div className="t-caption text-[var(--ink-subtle)]">인증일</div>
                <div className="mono text-[14px] mt-1">
                  {gp.gpKacAt ? fmtDateKo(gp.gpKacAt) : '—'}
                </div>
              </div>
              <div>
                <div className="t-caption text-[var(--ink-subtle)]">만료 예정</div>
                <div className="mono text-[14px] mt-1">
                  {kacExpire ? fmtDateKo(kacExpire) : '—'}
                </div>
              </div>
              <div>
                <div className="t-caption text-[var(--ink-subtle)]">갱신 D-day</div>
                <div className="mono text-[14px] mt-1">
                  {kacDaysLeft != null
                    ? kacDaysLeft > 0
                      ? `D-${kacDaysLeft}`
                      : `D+${-kacDaysLeft}`
                    : '—'}
                </div>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </>
  );
}

function KpiTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'success' | 'warn' | 'danger' | 'lavender';
}) {
  const color =
    tone === 'success'
      ? 'text-[var(--success)]'
      : tone === 'warn'
        ? 'text-[var(--warning)]'
        : tone === 'danger'
          ? 'text-[var(--danger)]'
          : 'text-[var(--primary)]';
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[28px] font-semibold mt-1.5 ${color}`}>{value}</div>
    </div>
  );
}

function CheckTile({
  label,
  lastAt,
  tone,
}: {
  label: string;
  lastAt: Date;
  tone: 'success' | 'warn' | 'danger';
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2">
        <Pill tone={tone} dot>
          {tone === 'success' ? '✓' : tone === 'warn' ? '!' : '✕'}
        </Pill>
        <span className="text-[13px] font-medium">{label}</span>
      </div>
      <div className="mt-2 t-caption text-[var(--ink-tertiary)]">
        last check {fmtRelativeKo(lastAt)} · auto-refresh 60s
      </div>
    </Card>
  );
}
