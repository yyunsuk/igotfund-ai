import { cn } from '@/lib/utils';

export function MemoNote({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-md border px-2.5 py-1',
        'border-[rgba(94,106,210,0.3)] bg-[rgba(94,106,210,0.1)]',
        'mono text-[11px] font-medium tracking-[0.2px] text-[var(--primary)]',
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
      {children}
    </div>
  );
}
