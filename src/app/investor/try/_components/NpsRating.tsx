'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

const STORAGE_PREFIX = 'igotfund.try.nps.';

export function NpsRating({
  dealSlug,
  companyName,
  accent,
}: {
  dealSlug: string;
  companyName: string;
  accent: string;
}) {
  const storageKey = STORAGE_PREFIX + dealSlug;
  const [rating, setRating] = useState<number>(0);
  const [hover, setHover] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { rating: number; comment: string };
        setRating(parsed.rating);
        setComment(parsed.comment ?? '');
        setSubmitted(true);
      }
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  function handleSubmit() {
    if (rating === 0) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ rating, comment, savedAt: new Date().toISOString() }),
      );
    } catch {
      /* ignore */
    }
    setSubmitted(true);
  }

  function handleReset() {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    setRating(0);
    setComment('');
    setSubmitted(false);
  }

  const display = hover || rating;

  if (submitted) {
    return (
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="t-eyebrow text-[var(--ink-tertiary)]">제출됨</span>
          <span className="mono text-[12px]" style={{ color: accent }}>
            {'★'.repeat(rating)}
            <span className="text-[var(--ink-tertiary)]">{'★'.repeat(5 - rating)}</span>
          </span>
          <div className="flex-1" />
          <button
            onClick={handleReset}
            className="text-[11px] text-[var(--ink-subtle)] hover:text-[var(--ink)] underline-offset-2 hover:underline"
          >
            다시 평가
          </button>
        </div>
        {comment && (
          <p className="text-[12px] text-[var(--ink-muted)] leading-snug">{comment}</p>
        )}
        <p className="mt-2 t-caption text-[var(--ink-tertiary)]">
          ✓ {companyName} NPS가 펀드 GP에 전달됩니다.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
      <div className="flex items-center gap-2 mb-2">
        <span className="t-eyebrow text-[var(--ink-tertiary)]">{companyName} 평가</span>
        <div className="flex-1" />
      </div>
      <div className="mb-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n <= display;
          return (
            <button
              key={n}
              type="button"
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
              className="text-[24px] leading-none transition-transform hover:scale-110"
              style={{ color: active ? accent : 'var(--ink-tertiary)' }}
              aria-label={`${n}점`}
            >
              {active ? '★' : '☆'}
            </button>
          );
        })}
        <span className="ml-2 text-[12px] text-[var(--ink-subtle)]">
          {rating === 0 ? '별을 클릭해 평가' : `${rating}점`}
        </span>
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        placeholder="짧은 코멘트 (선택, GP·창업가에게 익명 전달)"
        className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-2.5 py-1.5 text-[12px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--primary)] focus:outline-none resize-none"
      />
      <div className="mt-2 flex items-center justify-end gap-2">
        <span className="text-[10px] text-[var(--ink-tertiary)] mr-auto">
          로컬 저장 (mock — 다음 phase에 Server Action 연동)
        </span>
        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          disabled={rating === 0}
        >
          NPS 제출
        </Button>
      </div>
    </div>
  );
}
