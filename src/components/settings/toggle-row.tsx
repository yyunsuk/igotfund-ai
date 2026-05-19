'use client';

import { useOptimistic, useTransition } from 'react';
import { toast } from 'sonner';
import { setToggle } from './toggle-actions';

export function ToggleRow({
  label,
  on,
  workspace,
  prefKey,
}: {
  label: string;
  on: boolean;
  workspace: 'gp' | 'lp' | 'founder';
  prefKey: string;
}) {
  const [optimisticOn, setOptimistic] = useOptimistic(on);
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={async (fd: FormData) => {
        startTransition(() => setOptimistic(!optimisticOn));
        try {
          await setToggle(fd);
        } catch (err) {
          toast.error(`설정 저장 실패: ${(err as Error).message}`);
          startTransition(() => setOptimistic(on));
        }
      }}
      className="px-4 py-3 flex items-center gap-4"
    >
      <input type="hidden" name="workspace" value={workspace} />
      <input type="hidden" name="key" value={prefKey} />
      <input type="hidden" name="current" value={String(optimisticOn)} />
      <label
        htmlFor={`toggle-${prefKey}`}
        className="text-[13px] text-[var(--ink-muted)] flex-1 cursor-pointer"
      >
        {label}
      </label>
      <button
        id={`toggle-${prefKey}`}
        type="submit"
        aria-pressed={optimisticOn}
        aria-label={`${label} ${optimisticOn ? '켜짐' : '꺼짐'}`}
        disabled={pending}
        className={`inline-flex items-center h-5 w-9 rounded-full transition-colors cursor-pointer ${
          optimisticOn ? 'bg-[var(--primary)]' : 'bg-[var(--surface-3)]'
        } ${pending ? 'opacity-60' : ''}`}
      >
        <span
          className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
            optimisticOn ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </button>
    </form>
  );
}
