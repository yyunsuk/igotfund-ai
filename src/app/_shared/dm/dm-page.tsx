import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtRelativeKo } from '@/lib/formatters';
import { DmThread, type DmMessageView } from './dm-thread';
import { UnreadBadge } from './unread-badge';
import type { Workspace } from '@/lib/workspace';

export interface DmChannelView {
  id: string;
  counterpartId: string;
  counterpartName: string;
  counterpartLabel: string | null;
  unreadCount: number;
  lastMessageBody: string | null;
  lastMessageAt: Date | null;
}

export interface DmPageProps {
  workspace: Workspace;
  breadcrumbs: string[];
  memoNote: string;
  heading: string;
  description: string;
  totalUnread: number;
  channels: DmChannelView[];
  selectedChannelId: string | null;
  selectedMessages: DmMessageView[];
  viewerId: string;
  counterpartLinkPrefix: string;
  counterpartQueryKey: string;
  emptyChannelsHint: string;
  emptyThreadHint: string;
  threadEmptyHint: string;
  counterpartTone: 'gp' | 'warn';
  channelToneActive: string;
  defaultLabel: string;
}

export function DmPage(props: DmPageProps) {
  const {
    workspace,
    breadcrumbs,
    memoNote,
    heading,
    description,
    totalUnread,
    channels,
    selectedChannelId,
    selectedMessages,
    viewerId,
    counterpartLinkPrefix,
    counterpartQueryKey,
    emptyChannelsHint,
    emptyThreadHint,
    threadEmptyHint,
    counterpartTone,
    channelToneActive,
    defaultLabel,
  } = props;

  const selected = channels.find((c) => c.id === selectedChannelId) ?? null;

  return (
    <>
      <TopBar workspace={workspace} breadcrumbs={breadcrumbs} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>{memoNote}</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">{heading}</h1>
          {totalUnread > 0 ? (
            <Pill tone="danger" dot>
              안 읽음 {totalUnread}건
            </Pill>
          ) : (
            <Pill tone="success" dot>
              모두 읽음
            </Pill>
          )}
        </div>
        <p className="t-subhead mt-3 max-w-[680px]">{description}</p>

        {channels.length === 0 ? (
          <Card className="mt-8 p-8 text-center text-[13px] text-[var(--ink-subtle)]">
            {emptyChannelsHint}
          </Card>
        ) : (
          <div className="mt-8 grid lg:grid-cols-[280px_1fr] gap-5">
            <aside className="space-y-2">
              {channels.map((c) => {
                const active = c.id === selectedChannelId;
                return (
                  <Link
                    key={c.id}
                    href={`${counterpartLinkPrefix}?${counterpartQueryKey}=${c.counterpartId}`}
                    className={`block rounded-lg border p-3 transition-colors ${
                      active
                        ? channelToneActive
                        : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {c.counterpartLabel && (
                        <Pill tone={counterpartTone}>{c.counterpartLabel}</Pill>
                      )}
                      <span className="text-[13px] font-medium text-[var(--ink)] truncate flex-1">
                        {c.counterpartName}
                      </span>
                      <UnreadBadge count={c.unreadCount} />
                    </div>
                    {c.lastMessageBody && (
                      <p className="mt-1.5 text-[11.5px] text-[var(--ink-subtle)] line-clamp-2 leading-snug">
                        {c.lastMessageBody}
                      </p>
                    )}
                    <div className="mt-1 t-caption mono text-[var(--ink-tertiary)]">
                      {c.lastMessageAt ? fmtRelativeKo(c.lastMessageAt) : '신규'}
                    </div>
                  </Link>
                );
              })}
            </aside>

            {selected ? (
              <DmThread
                channelId={selected.id}
                viewerId={viewerId}
                counterpartName={selected.counterpartName}
                counterpartLabel={selected.counterpartLabel ?? defaultLabel}
                counterpartTone={counterpartTone === 'gp' ? 'gp' : 'warn'}
                messages={selectedMessages}
                returnTo={`${counterpartLinkPrefix}?${counterpartQueryKey}=${selected.counterpartId}`}
                emptyHint={threadEmptyHint}
              />
            ) : (
              <Card className="p-10 text-center text-[13px] text-[var(--ink-subtle)]">
                {emptyThreadHint}
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
