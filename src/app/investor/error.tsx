'use client';

import { ErrorShell } from '@/components/shell/error-shell';

export default function InvestorError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorShell
      workspace="lp"
      breadcrumbs={['investor', '오류']}
      error={error}
      reset={reset}
    />
  );
}
