import { clsx } from 'clsx';

interface AvatarProps {
  initials: string;
  size?: number;
  shape?: 'block' | 'round';
  gradientFrom?: string;
  gradientTo?: string;
  background?: string;
  color?: string;
  className?: string;
}

export function Avatar({
  initials,
  size = 40,
  shape = 'round',
  gradientFrom,
  gradientTo,
  background,
  color,
  className,
}: AvatarProps) {
  const isBlock = shape === 'block';
  const isGradient = Boolean(gradientFrom);
  const bg = isGradient
    ? `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo ?? `${gradientFrom}99`} 100%)`
    : (background ?? 'var(--surface-3)');
  const fg = color ?? (isGradient ? '#fff' : 'var(--ink-muted)');
  return (
    <span
      className={clsx(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden',
        className,
      )}
      style={{
        width: size,
        height: size,
        borderRadius: isBlock ? 16 : 9999,
        background: bg,
        color: fg,
        fontSize: isBlock ? size * 0.42 : size * 0.36,
        fontWeight: isBlock ? 700 : 600,
        letterSpacing: isBlock ? '-0.04em' : undefined,
        boxShadow: isBlock
          ? 'inset 0 0 0 1px rgba(255,255,255,0.1), 0 8px 24px rgba(0,0,0,0.3)'
          : undefined,
      }}
    >
      {isBlock && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'repeating-linear-gradient(135deg, transparent 0 8px, rgba(255,255,255,0.05) 8px 9px)',
          }}
        />
      )}
      <span className="relative">{initials}</span>
    </span>
  );
}
