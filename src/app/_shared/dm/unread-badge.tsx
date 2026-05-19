export function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="px-1.5 py-0.5 rounded-full bg-[var(--danger)] text-white text-[10px] mono font-semibold">
      {count}
    </span>
  );
}
