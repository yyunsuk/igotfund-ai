'use client';

import { ErrorShell } from '@/components/shell/error-shell';

export default function FounderError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorShell
      workspace="founder"
      breadcrumbs={['founder', '오류']}
      error={error}
      reset={reset}
    />
  );
}
