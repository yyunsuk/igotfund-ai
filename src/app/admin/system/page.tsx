import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { KpiCard } from '@/components/ui/kpi-card';
import { fmtRelativeKo } from '@/lib/formatters';
import {
  getSystemData,
  INTEGRATION_STATUS_PILL,
  SEVERITY_PILL,
  INTEGRATION_CATEGORY_LABEL,
  INTEGRATION_CATEGORIES_ORDER,
} from './_lib/data';

export const dynamic = 'force-dynamic';

export default async function AdminSystemPage() {
  const { integrations, events, operational, degraded, kpis } = await getSystemData();
  const total = integrations.length;

  // 그룹: category
  const byCategory = integrations.reduce<Record<string, typeof integrations>>((acc, i) => {
    (acc[i.category] ??= []).push(i);
    return acc;
  }, {});

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '시스템']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>시스템 모니터링</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">플랫폼 status</h1>
          <Pill tone={degraded > 0 ? 'warn' : 'success'} dot>
            {operational} / {total} 정상
          </Pill>
        </div>
        <p className="t-subhead mt-3 max-w-[760px]">
          외부 연동 · 플랫폼 KPI · 24h 이벤트 로그.
        </p>

        {/* 플랫폼 KPI 6-card */}
        <section className="mt-8">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">PLATFORM KPI</div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {kpis.map((k) => (
              <KpiCard key={k.id} label={k.label} value={k.value} sub={k.sub} />
            ))}
          </div>
        </section>

        {/* 외부 연동 status */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">EXTERNAL INTEGRATIONS</div>
            <h2 className="t-card-title">외부 연동 status</h2>
          </div>

          <div className="space-y-6">
            {INTEGRATION_CATEGORIES_ORDER.map((cat) => {
              const items = byCategory[cat];
              if (!items || items.length === 0) return null;
              return (
                <div key={cat}>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="mono text-[12px] text-[var(--primary)]">▦</span>
                    <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                      {INTEGRATION_CATEGORY_LABEL[cat] ?? cat}
                    </h3>
                    <span className="t-caption text-[var(--ink-tertiary)]">
                      {items.length}건
                    </span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {items.map((i) => {
                      const status = INTEGRATION_STATUS_PILL[i.status];
                      return (
                        <Card key={i.id} className="p-5">
                          <div className="flex items-baseline gap-2">
                            <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                              {i.vendor}
                            </h4>
                            {i.note && (
                              <span className="t-caption text-[var(--ink-subtle)]">
                                · {i.note}
                              </span>
                            )}
                            <div className="flex-1" />
                            <Pill tone={status.tone} dot>
                              {status.label}
                            </Pill>
                          </div>
                          <div className="mt-4 grid grid-cols-2 gap-3">
                            <Metric label="latency" value={`${i.latencyMs}ms`} />
                            <Metric
                              label="마지막 체크"
                              value={fmtRelativeKo(i.lastCheck)}
                              mono={false}
                            />
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {integrations.length === 0 && (
              <Card className="p-8 text-center text-[13px] text-[var(--ink-subtle)]">
                등록된 외부 연동이 없습니다.
              </Card>
            )}
          </div>
        </section>

        {/* 이벤트 로그 */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">RECENT EVENTS</div>
          <h2 className="t-card-title mb-4">24h 이벤트 로그</h2>
          <Card className="p-2">
            <ul className="divide-y divide-[var(--hairline)]">
              {events.map((e) => {
                const pill = SEVERITY_PILL[e.level];
                return (
                  <li key={e.id} className="px-4 py-3 flex items-start gap-3">
                    <Pill tone={pill.tone} className="shrink-0 mt-0.5">
                      {pill.label}
                    </Pill>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-[13px] font-medium text-[var(--ink)]">
                          {e.source}
                        </span>
                        <span className="t-caption mono text-[var(--ink-tertiary)]">
                          {fmtRelativeKo(e.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-[var(--ink-muted)]">{e.message}</p>
                    </div>
                  </li>
                );
              })}
              {events.length === 0 && (
                <li className="px-4 py-8 text-center text-[13px] text-[var(--ink-subtle)]">
                  최근 이벤트가 없습니다.
                </li>
              )}
            </ul>
          </Card>
        </section>
      </div>
    </>
  );
}

function Metric({
  label,
  value,
  mono = true,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`text-[14px] font-semibold mt-0.5 text-[var(--ink)] ${mono ? 'mono' : ''}`}>
        {value}
      </div>
    </div>
  );
}
