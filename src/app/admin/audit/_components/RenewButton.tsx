'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { requestKacRenewal } from '../_lib/actions';

export function RenewButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);

  function onClick() {
    setMsg(null);
    setReceipt(null);
    start(async () => {
      const res = await requestKacRenewal();
      setMsg(res.message);
      setReceipt(res.receiptNo ?? null);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <Button variant="primary" size="md" onClick={onClick} disabled={pending}>
        {pending ? '신청 처리 중…' : '갱신 신청'}
      </Button>
      {msg && (
        <div className="text-[12px] text-[var(--ink-muted)] text-right max-w-[280px]">
          {msg}
          {receipt && (
            <div className="mono text-[11px] mt-0.5 text-[var(--ink-tertiary)]">
              접수 번호 {receipt}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
