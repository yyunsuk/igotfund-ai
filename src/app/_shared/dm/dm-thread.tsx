// 공용 DM thread — Founder 또는 GP 시점에서 동일 컴포넌트.
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { fmtRelativeKo } from '@/lib/formatters';
import { sendDmMessage } from './actions';

export interface DmMessageView {
  id: string;
  senderId: string;
  body: string;
  createdAt: Date;
  readAt: Date | null;
}

export function DmThread({
  channelId,
  viewerId,
  counterpartName,
  counterpartLabel,
  counterpartTone,
  messages,
  returnTo,
  emptyHint,
}: {
  channelId: string;
  viewerId: string;
  counterpartName: string;
  counterpartLabel: string;
  counterpartTone: 'gp' | 'lavender' | 'warn';
  messages: DmMessageView[];
  returnTo: string;
  emptyHint: string;
}) {
  return (
    <Card className="flex flex-col h-[600px]">
      <div className="px-5 py-3 border-b border-[var(--hairline)] flex items-center gap-2">
        <Pill tone={counterpartTone}>{counterpartLabel}</Pill>
        <span className="text-[14px] font-semibold text-[var(--ink)]">{counterpartName}</span>
        <span className="t-caption text-[var(--ink-subtle)]">· LP는 본 채널에 참여할 수 없습니다</span>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-[13px] text-[var(--ink-subtle)] py-8">{emptyHint}</div>
        )}
        {messages.map((m) => {
          const mine = m.senderId === viewerId;
          return (
            <div
              key={m.id}
              className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-[13px] whitespace-pre-wrap leading-relaxed ${
                  mine
                    ? 'bg-[var(--primary)] text-white rounded-br-sm'
                    : 'bg-[var(--surface-2)] text-[var(--ink)] rounded-bl-sm'
                }`}
              >
                {m.body}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[10.5px] mono text-[var(--ink-tertiary)]">
                <span>{fmtRelativeKo(m.createdAt)}</span>
                {mine && m.readAt && <span className="text-[var(--success)]">· 읽음</span>}
              </div>
            </div>
          );
        })}
      </div>
      <form
        action={sendDmMessage}
        className="px-3 py-3 border-t border-[var(--hairline)] flex items-center gap-2"
      >
        <input type="hidden" name="channelId" value={channelId} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <TextInput
          type="text"
          name="body"
          required
          minLength={1}
          maxLength={2000}
          placeholder="메시지를 입력하세요…"
          autoComplete="off"
          variant="soft"
          className="flex-1 text-[13px]"
        />
        <Button type="submit" variant="primary" size="sm">
          보내기
        </Button>
      </form>
    </Card>
  );
}
