'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { acknowledgeEvent } from '../_lib/actions';

export function AcknowledgeButton({
  eventId,
  initialAcknowledged,
}: {
  eventId: string;
  initialAcknowledged: boolean;
}) {
  const [pending, start] = useTransition();
  const [ack, setAck] = useState(initialAcknowledged);
  const [err, setErr] = useState<string | null>(null);

  if (ack) {
    return (
      <span className="text-[12px] text-[var(--success)] mono">✓ 조치 완료</span>
    );
  }

  function onClick() {
    setErr(null);
    start(async () => {
      const res = await acknowledgeEvent(eventId);
      if (res.ok) {
        setAck(true);
      } else {
        setErr(res.message);
      }
    });
  }

  return (
    <div className="flex items-center gap-2 justify-end">
      {err && (
        <span className="text-[11px] text-[var(--danger)] max-w-[180px] truncate">{err}</span>
      )}
      <Button variant="ghost" size="sm" onClick={onClick} disabled={pending}>
        {pending ? '처리 중…' : '조치 완료'}
      </Button>
    </div>
  );
}
