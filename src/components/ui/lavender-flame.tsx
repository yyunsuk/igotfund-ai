interface LavenderFlameProps {
  size?: number;
  animated?: boolean;
}

export function LavenderFlame({ size = 18, animated = true }: LavenderFlameProps) {
  return (
    <span
      aria-hidden
      className={animated ? 'animate-flame inline-flex items-center justify-center' : 'inline-flex'}
      style={{
        width: size,
        height: size,
        color: 'var(--primary)',
        filter: 'drop-shadow(0 0 6px rgba(94, 106, 210, 0.5))',
      }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3.5c.4 3 2.6 4.3 3.8 5.8 1.4 1.7 2.2 3.4 2.2 5.4 0 3.6-2.8 6.3-6 6.3s-6-2.7-6-6.3c0-2.6 1.6-4 2.6-5.1 1-1.1 1.5-2.2 1.5-3.6 1.1 1.2 1.5 2.3 1.5 3.6 0-2 .4-4.1.4-6.1Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}
