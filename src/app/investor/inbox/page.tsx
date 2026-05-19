// FR-I-13 / FR-I-15 · LP 인박스 (GP 메시지 + 분기 IR + 분배 알림 + 체험 카드 + 시스템)
import Link from 'next/link';
import { InboxKind } from '@prisma/client';
import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtRelativeKo, fmtShortWon } from '@/lib/formatters';
import { getInbox, isInboxKind, type InboxFilter } from './_lib/data';
import { markAllRead, markRead } from './_lib/actions';

export const dynamic = 'force-dynamic';

const KIND_META: Record<
  InboxKind,
  { label: string; tone: 'gp' | 'success' | 'amber' | 'lavender' | 'neutral'; icon: string }
> = {
  GP_MSG: { label: 'GP 메시지', tone: 'gp', icon: '◈' },
  IR: { label: '분기 IR', tone: 'lavender', icon: '▦' },
  DIST: { label: '분배 알림', tone: 'success', icon: '↑' },
  TRY: { label: '체험 카드', tone: 'amber', icon: '▶' },
  SYSTEM: { label: '시스템', tone: 'neutral', icon: '◎' },
};

const FILTERS: { key: InboxFilter; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'GP_MSG', label: 'GP 메시지' },
  { key: 'IR', label: '분기 IR' },
  { key: 'DIST', label: '분배 알림' },
  { key: 'TRY', label: '체험 카드' },
  { key: 'SYSTEM', label: '시스템' },
];

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const sp = await searchParams;
  const activeFilter: InboxFilter = isInboxKind(sp.kind) ? sp.kind : 'ALL';

  const data = await getInbox(activeFilter);
  if (!data) {
    return (
      <EmptyShell
        workspace="lp"
        breadcrumbs={['investor', '인박스']}
        message="LP 계정을 확인할 수 없습니다."
      />
    );
  }
  const { items, unreadCount, unreadByKind } = data;

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '인박스']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1100px] mx-auto w-full">
        <MemoNote>FR-I-13 · FR-I-15 — LP 인박스</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">인박스</h1>
          {unreadCount > 0 && (
            <Pill tone="lavender" dot>
              미읽음 {unreadCount}건
            </Pill>
          )}
        </div>
        <p className="t-subhead mt-3">
          GP 메시지·분기 IR·분배 알림·체험 카드 한 곳에서.
        </p>

        {/* 필터 + 모두 읽음 */}
        <div className="mt-8 flex items-center gap-2 flex-wrap">
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.key;
            const u = f.key === 'ALL' ? unreadCount : (unreadByKind[f.key] ?? 0);
            return (
              <Link
                key={f.key}
                href={f.key === 'ALL' ? '/investor/inbox' : `/investor/inbox?kind=${f.key}`}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.1)] text-[var(--primary)]'
                    : 'border-[var(--hairline)] bg-[var(--surface-1)] text-[var(--ink-muted)] hover:bg-[var(--surface-2)]'
                }`}
              >
                {f.label}
                {u > 0 && (
                  <span className="mono text-[10px] tabular-nums opacity-80">{u}</span>
                )}
              </Link>
            );
          })}
          <div className="flex-1" />
          <form action={markAllRead}>
            <Button type="submit" variant="ghost" size="sm" disabled={unreadCount === 0}>
              모두 읽음
            </Button>
          </form>
        </div>

        {/* 인박스 리스트 */}
        <div className="mt-5 space-y-2">
          {items.map((item) => {
            const meta = KIND_META[item.kind];
            return (
              <Card
                key={item.id}
                className={`p-4 transition-colors ${
                  item.unread ? 'border-l-2 border-l-[var(--primary)]' : 'opacity-90'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="mono text-[14px] mt-0.5 shrink-0"
                    style={{
                      color: `var(--${
                        meta.tone === 'gp'
                          ? 'gp-trust'
                          : meta.tone === 'amber'
                            ? 'try-amber'
                            : meta.tone
                      })`,
                    }}
                  >
                    {meta.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <Pill tone={meta.tone}>{meta.label}</Pill>
                      {item.fundName && (
                        <span className="t-caption text-[var(--ink-tertiary)]">
                          · {item.fundName}
                        </span>
                      )}
                      {item.pinned && <Pill tone="warn">고정</Pill>}
                      <div className="flex-1" />
                      <span className="t-caption mono text-[var(--ink-tertiary)]">
                        {fmtRelativeKo(item.receivedAt)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-3 flex-wrap">
                      <h3
                        className={`text-[14px] leading-snug ${
                          item.unread
                            ? 'font-semibold text-[var(--ink)]'
                            : 'font-medium text-[var(--ink-muted)]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      {item.amount && (
                        <span className="mono text-[14px] font-semibold text-[var(--success)]">
                          +{fmtShortWon(item.amount)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[13px] text-[var(--ink-muted)] leading-relaxed">
                      {item.preview}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      {item.ctaLabel && item.ctaHref && (
                        <Button asChild variant="secondary" size="sm">
                          <Link href={item.ctaHref}>{item.ctaLabel} →</Link>
                        </Button>
                      )}
                      {item.unread && (
                        <form action={markRead}>
                          <input type="hidden" name="id" value={item.id} />
                          <Button type="submit" variant="ghost" size="sm">
                            읽음 표시
                          </Button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          {items.length === 0 && (
            <Card className="p-10 text-center text-[13px] text-[var(--ink-subtle)]">
              해당 필터에 메시지가 없습니다.
            </Card>
          )}
        </div>

        <p className="mt-8 t-caption text-[var(--ink-tertiary)] text-center">
          분기 IR은 GP가 직접 작성·검토 후 발송 (LP-facing 1-pager). 분배·환급 알림은 자동.
        </p>
      </div>
    </>
  );
}
