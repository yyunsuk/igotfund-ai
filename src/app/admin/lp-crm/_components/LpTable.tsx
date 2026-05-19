'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { fmtShortWon } from '@/lib/formatters';
import { SEGMENT_LABEL, SEGMENT_TONE, type LpRow } from '../_lib/data';
import { SuasionModal } from './SuasionModal';
import { cn } from '@/lib/utils';

export function LpTable({ rows }: { rows: LpRow[] }) {
  const sp = useSearchParams();
  const pathname = usePathname();
  const activeId = sp.get('lp');
  const [suasionOpen, setSuasionOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  function rowHref(id: string) {
    const params = new URLSearchParams(sp.toString());
    if (params.get('lp') === id) params.delete('lp');
    else params.set('lp', id);
    return `${pathname}?${params.toString()}`;
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function selectAll() {
    setSelectedIds(new Set(rows.map((r) => r.id)));
  }
  function clearSelected() {
    setSelectedIds(new Set());
  }

  const selectedRows = rows.filter((r) => selectedIds.has(r.id));

  return (
    <>
      {/* bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="mb-3 flex items-center gap-3 rounded-lg border border-[var(--gp-trust)] bg-[rgba(139,92,246,0.08)] p-3">
          <span className="text-[12px] text-[var(--ink-muted)]">
            <span className="mono text-[var(--gp-trust)] font-semibold">{selectedIds.size}</span>명
            선택됨
          </span>
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={clearSelected}>
            해제
          </Button>
          <Button variant="primary" size="sm" onClick={() => setSuasionOpen(true)}>
            ✎ 청약권유 작성 → LLM 검수
          </Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)]">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[var(--hairline)] bg-[var(--canvas)]">
              <th className="w-9 py-2.5 px-3">
                <input
                  type="checkbox"
                  checked={selectedIds.size > 0 && selectedIds.size === rows.length}
                  onChange={(e) => (e.target.checked ? selectAll() : clearSelected())}
                  className="h-3.5 w-3.5 rounded border-[var(--hairline-strong)] cursor-pointer"
                />
              </th>
              <th className="py-2.5 px-3 text-left t-eyebrow text-[var(--ink-tertiary)]">LP</th>
              <th className="py-2.5 px-3 text-left t-eyebrow text-[var(--ink-tertiary)]">분류</th>
              <th className="py-2.5 px-3 text-left t-eyebrow text-[var(--ink-tertiary)]">자격</th>
              <th className="py-2.5 px-3 text-right t-eyebrow text-[var(--ink-tertiary)]">한계세율</th>
              <th className="py-2.5 px-3 text-right t-eyebrow text-[var(--ink-tertiary)]">our 약정</th>
              <th className="py-2.5 px-3 text-right t-eyebrow text-[var(--ink-tertiary)]">총 약정액</th>
              <th className="py-2.5 px-3 text-right t-eyebrow text-[var(--ink-tertiary)]">NPS</th>
              <th className="py-2.5 px-3 text-right t-eyebrow text-[var(--ink-tertiary)]">최근</th>
              <th className="py-2.5 px-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-[var(--ink-subtle)]">
                  조건에 맞는 LP가 없습니다.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const active = r.id === activeId;
                return (
                  <tr
                    key={r.id}
                    className={cn(
                      'border-t border-[var(--hairline)] transition-colors',
                      active
                        ? 'bg-[var(--surface-2)]'
                        : 'hover:bg-[var(--surface-2)]/60',
                    )}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(r.id)}
                        onChange={() => toggleSelected(r.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-3.5 w-3.5 rounded border-[var(--hairline-strong)] cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <Link href={rowHref(r.id)} className="flex items-center gap-2.5 group">
                        <Avatar
                          initials={r.initial}
                          size={28}
                          background={active ? 'var(--gp-trust)' : undefined}
                          color={active ? '#fff' : undefined}
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[var(--ink)] group-hover:text-[var(--primary)] transition-colors">
                            {r.name}
                          </div>
                          <div className="t-caption text-[var(--ink-tertiary)] mono">{r.email}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <Pill tone={SEGMENT_TONE[r.segment]}>{SEGMENT_LABEL[r.segment]}</Pill>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        {r.kycPassed ? (
                          <span className="text-[10px] text-[var(--success)]">✓ KYC</span>
                        ) : (
                          <span className="text-[10px] text-[var(--ink-tertiary)]">— KYC</span>
                        )}
                        {r.qualified ? (
                          <span className="text-[10px] text-[var(--gp-trust)]">· 적격</span>
                        ) : (
                          <span className="text-[10px] text-[var(--warning)]">· 미적격</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right mono text-[var(--ink-muted)]">
                      {r.taxRate != null ? `${r.taxRate.toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right mono text-[var(--ink)]">
                      {r.ourFundCount}
                    </td>
                    <td className="px-3 py-2.5 text-right mono text-[var(--ink)]">
                      {r.totalCommitted > BigInt(0) ? fmtShortWon(r.totalCommitted) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="mono text-[12px]" style={{ color: 'var(--try-amber)' }}>
                        {'★'.repeat(r.npsMock)}
                        <span className="text-[var(--ink-tertiary)]">{'★'.repeat(5 - r.npsMock)}</span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right t-caption text-[var(--ink-tertiary)] mono">
                      {r.lastEngagementDays != null ? `${r.lastEngagementDays}d` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        href={rowHref(r.id)}
                        className="text-[11px] text-[var(--ink-subtle)] hover:text-[var(--primary)]"
                      >
                        {active ? '닫기' : '상세 →'}
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <SuasionModal
        open={suasionOpen}
        onOpenChange={setSuasionOpen}
        recipients={selectedRows.map((r) => ({ id: r.id, name: r.name, email: r.email }))}
      />
    </>
  );
}
