'use client';

import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { DealStage } from '@prisma/client';
import { updateDealStage } from '../actions';

export function StageActions({
  dealId,
  currentStage,
}: {
  dealId: string;
  currentStage: DealStage;
}) {
  const [pending, startTransition] = useTransition();

  const move = (s: DealStage) =>
    startTransition(() => {
      updateDealStage(dealId, s);
    });

  return (
    <div className="flex items-center gap-2">
      <span className="t-eyebrow text-[var(--ink-tertiary)] mr-2">stage 변경</span>
      <Button
        variant="outline"
        size="sm"
        disabled={pending || currentStage === DealStage.PASSED}
        onClick={() => move(DealStage.PASSED)}
      >
        거절
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={pending || currentStage === DealStage.DD}
        onClick={() => move(DealStage.DD)}
      >
        DD로 이동
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={pending || currentStage === DealStage.NEGOTIATING}
        onClick={() => move(DealStage.NEGOTIATING)}
      >
        협상으로
      </Button>
      <Button
        variant="primary"
        size="sm"
        disabled={pending || currentStage === DealStage.COMMITTED}
        onClick={() => move(DealStage.COMMITTED)}
      >
        확정
      </Button>
    </div>
  );
}
