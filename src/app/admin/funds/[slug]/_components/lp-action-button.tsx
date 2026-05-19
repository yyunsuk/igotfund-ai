'use client';

// LP 행의 "다음 액션" 버튼 — Server Action을 useTransition으로 호출.

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { requestEsign, confirmFunded } from '../_lib/actions';
import type { LpNextAction } from '../_lib/data';

export function LpActionButton({
  commitmentId,
  action,
}: {
  commitmentId: string;
  action: LpNextAction;
}) {
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  if (action.kind === 'no_action') {
    return <span className="text-[11px] text-[var(--ink-tertiary)]">—</span>;
  }
  if (action.kind === 'push_ir') {
    return (
      <Button variant="ghost" size="sm" disabled>
        IR 푸시
      </Button>
    );
  }

  const onClick = () => {
    setFeedback(null);
    start(async () => {
      const fn = action.kind === 'request_esign' ? requestEsign : confirmFunded;
      const res = await fn(commitmentId);
      setFeedback(res);
    });
  };

  return (
    <div className="flex items-center justify-end gap-2">
      {feedback && (
        <span
          className={
            feedback.ok
              ? 'text-[11px] text-[var(--success)]'
              : 'text-[11px] text-[var(--danger)]'
          }
        >
          {feedback.message}
        </span>
      )}
      <Button
        variant={action.kind === 'capital_call' ? 'primary' : 'secondary'}
        size="sm"
        disabled={pending}
        onClick={onClick}
      >
        {pending ? '처리 중…' : action.label}
      </Button>
    </div>
  );
}
