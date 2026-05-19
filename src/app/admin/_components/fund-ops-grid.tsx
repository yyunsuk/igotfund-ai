// fund-ops-grid.tsx — 좌측 8col 첫 번째 row: 내 펀드 운영 카드 grid (2-up).
// 실제 정한울 GP 소유 펀드 + (시뮬레이션) 과거 운영 펀드를 함께 보여준다.

import Link from 'next/link';
import { FundOpsCard } from './fund-ops-card';
import { Button } from '@/components/ui/button';
import type { GPFund } from '../_lib/gp-data';

export function FundOpsGrid({ funds }: { funds: GPFund[] }) {
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="mb-3.5 flex items-end gap-3">
        <div>
          <div className="t-eyebrow">◈ 내 펀드 운영</div>
          <div className="t-card-title mt-1 text-[var(--ink)]">활성 {funds.length}개</div>
        </div>
        <div className="flex-1" />
        <Link href="/admin/funds">
          <Button variant="secondary" size="sm">
            전체 펀드 →
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {funds.map((f) => (
          <FundOpsCard key={f.id} fund={f} />
        ))}
      </div>
    </div>
  );
}
