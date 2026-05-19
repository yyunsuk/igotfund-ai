// Match% ring — radial progress + numeric label.
// Server-safe.

interface MatchRingProps {
  pct: number;
}

export function MatchRing({ pct }: MatchRingProps) {
  const safe = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 18;
  const c = 2 * Math.PI * r;
  const dash = (safe / 100) * c;
  const color = safe >= 80 ? '#5e6ad2' : safe >= 70 ? '#8b5cf6' : '#7a7fad';

  return (
    <div className="relative h-[50px] w-[50px] shrink-0">
      <svg
        width="50"
        height="50"
        viewBox="0 0 50 50"
        style={{ transform: 'rotate(-90deg)' }}
      >
        <circle
          cx="25"
          cy="25"
          r={r}
          fill="none"
          stroke="var(--surface-3)"
          strokeWidth="3.5"
        />
        <circle
          cx="25"
          cy="25"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center leading-none"
        aria-label={`매칭 ${safe}퍼센트`}
      >
        <div className="mono text-[14px] font-semibold text-[var(--ink)]">{safe}</div>
        <div className="mt-px text-[8px] text-[var(--ink-tertiary)]">MATCH</div>
      </div>
    </div>
  );
}
