'use client';

import { useState, useTransition } from 'react';
import { cn } from '@/lib/utils';
import { toggleFavoriteAction } from '../actions';

interface FavoriteButtonProps {
  fundId: string;
  initialFavored: boolean;
  size?: 'sm' | 'md';
  label?: string;
}

export function FavoriteButton({
  fundId,
  initialFavored,
  size = 'md',
  label,
}: FavoriteButtonProps) {
  const [favored, setFavored] = useState(initialFavored);
  const [pending, startTransition] = useTransition();

  const handle = () => {
    // optimistic
    const next = !favored;
    setFavored(next);
    startTransition(async () => {
      const res = await toggleFavoriteAction(fundId);
      if (!res.ok) {
        // rollback
        setFavored(!next);
      } else {
        setFavored(res.favored);
      }
    });
  };

  const dim = size === 'sm' ? 28 : 34;

  return (
    <button
      type="button"
      onClick={handle}
      disabled={pending}
      aria-pressed={favored}
      aria-label={favored ? '즐겨찾기 해제' : '즐겨찾기 추가'}
      title={favored ? '즐겨찾기 해제' : '즐겨찾기 추가'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md border text-[14px] transition-colors',
        'disabled:cursor-progress disabled:opacity-60',
        favored
          ? 'border-[rgba(94,106,210,0.4)] bg-[rgba(94,106,210,0.15)] text-[var(--primary)]'
          : 'border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--ink-subtle)] hover:text-[var(--ink)]',
      )}
      style={{
        width: label ? undefined : dim,
        height: dim,
        paddingLeft: label ? 10 : undefined,
        paddingRight: label ? 12 : undefined,
      }}
    >
      <span aria-hidden>{favored ? '★' : '☆'}</span>
      {label && (
        <span className="text-[12px] font-medium tracking-[-0.05px]">{label}</span>
      )}
    </button>
  );
}
