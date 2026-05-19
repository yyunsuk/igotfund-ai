'use client';

import { ErrorShell } from '@/components/shell/error-shell';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorShell
      workspace="gp"
      breadcrumbs={['admin', '오류']}
      error={error}
      reset={reset}
    />
  );
}
