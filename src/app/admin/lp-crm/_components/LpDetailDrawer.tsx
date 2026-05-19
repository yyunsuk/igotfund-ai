import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { CloseParamButton } from '@/components/ui/close-param-button';
import { Avatar } from '@/components/ui/avatar';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import {
  SEGMENT_LABEL,
  SEGMENT_TONE,
  type LpDetail,
} from '../_lib/data';
import { CommitmentStatus } from '@prisma/client';

const STATUS_LABEL: Record<CommitmentStatus, string> = {
  DRAFT: '초안',
  SIGNED: '서명 완료',
  FUNDED: '입금 완료',
  CANCELLED: '취소',
};
const STATUS_TONE: Record<CommitmentStatus, 'neutral' | 'lavender' | 'success' | 'danger'> = {
  DRAFT: 'neutral',
  SIGNED: 'lavender',
  FUNDED: 'success',
  CANCELLED: 'danger',
};

export function LpDetailDrawer({ lp }: { lp: LpDetail }) {
  return (
    <aside className="sticky top-4 self-start max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)]">
      {/* header */}
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--hairline)] bg-[var(--surface-1)] px-5 py-3.5">
        <Pill tone={SEGMENT_TONE[lp.segment]}>{SEGMENT_LABEL[lp.segment]}</Pill>
        <span className="t-eyebrow text-[var(--ink-tertiary)]">LP 상세</span>
        <div className="flex-1" />
        <CloseParamButton paramKey="lp" />
      </div>

      <div className="p-5">
        {/* avatar */}
        <div className="flex items-start gap-3.5">
          <Avatar initials={lp.initial} size={48} />
          <div className="min-w-0 flex-1">
            <h2 className="t-card-title">{lp.name}</h2>
            <p className="t-caption text-[var(--ink-tertiary)] mono">{lp.email}</p>
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              {lp.kycPassed && (
                <Pill tone="success" dot>
                  KYC ✓
                </Pill>
              )}
              {lp.qualified ? (
                <Pill tone="gp" dot>
                  적격 LP
                </Pill>
              ) : (
                <Pill tone="warn">미적격</Pill>
              )}
            </div>
          </div>
        </div>

        {/* stats */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat label="our 약정 수" value={String(lp.ourFundCount)} />
          <Stat label="총 약정액" value={lp.totalCommitted > BigInt(0) ? fmtShortWon(lp.totalCommitted) : '—'} />
          <Stat label="한계세율" value={lp.taxRate != null ? `${lp.taxRate.toFixed(1)}%` : '—'} />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Stat label="누적 분배" value={lp.recentDistributionsKrw > BigInt(0) ? fmtShortWon(lp.recentDistributionsKrw) : '—'} />
          <Stat
            label="NPS"
            value={
              <span className="mono" style={{ color: 'var(--try-amber)' }}>
                {'★'.repeat(lp.npsMock)}
                <span className="text-[var(--ink-tertiary)]">{'★'.repeat(5 - lp.npsMock)}</span>
              </span>
            }
          />
          <Stat label="가입" value={fmtDateKo(lp.joinedAt)} />
        </div>

        {/* recommended fund */}
        {lp.recommendedFund && (
          <section className="mt-5">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">⛯ 추천 펀드</div>
            <div className="rounded-lg border border-[var(--gp-trust)] bg-[rgba(139,92,246,0.06)] p-3.5">
              <div className="flex items-baseline gap-2 mb-2 flex-wrap">
                <span className="text-[13px] font-medium text-[var(--ink)]">{lp.recommendedFund.name}</span>
                <Pill tone="lavender">{lp.recommendedFund.domain}</Pill>
                <div className="flex-1" />
                <span className="mono text-[14px] font-bold text-[var(--gp-trust)]">
                  {lp.recommendedFund.matchScore}
                </span>
                <span className="t-caption text-[var(--ink-tertiary)]">/ 100 매칭</span>
              </div>
              <ul className="mb-3 space-y-1 text-[12px] text-[var(--ink-muted)]">
                {lp.recommendedFund.matchReasons.map((r, i) => (
                  <li key={i} className="flex items-baseline gap-1.5">
                    <span className="text-[var(--success)]">✓</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant="primary" size="sm" className="w-full justify-center">
                <Link href={`/admin/funds/${lp.recommendedFund.slug}`}>펀드 상세 → 청약권유 작성</Link>
              </Button>
            </div>
          </section>
        )}

        {/* commitments */}
        <section className="mt-5">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">⛞ 약정 history ({lp.commitments.length})</div>
          {lp.commitments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--hairline)] bg-[var(--canvas)] p-4 text-center">
              <p className="t-caption text-[var(--ink-subtle)]">아직 약정 없음</p>
              <p className="t-caption text-[var(--ink-tertiary)] mt-1">
                추천 펀드 청약권유로 첫 약정 유도 가능
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {lp.commitments.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-md border p-2.5 text-[12px] ${
                    c.isOurFund
                      ? 'border-[var(--gp-trust)]/40 bg-[rgba(139,92,246,0.06)]'
                      : 'border-[var(--hairline)] bg-[var(--canvas)]'
                  }`}
                >
                  <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                    <Pill tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Pill>
                    {c.isOurFund && (
                      <Pill tone="gp" dot>
                        our
                      </Pill>
                    )}
                    <span className="flex-1" />
                    <span className="mono text-[12px] font-semibold text-[var(--ink)]">
                      {fmtShortWon(c.amount)}
                    </span>
                  </div>
                  <Link
                    href={`/admin/funds/${c.fundSlug}`}
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
                  >
                    {c.fundName}
                  </Link>
                  <div className="mt-1 flex items-center gap-2 t-caption text-[var(--ink-tertiary)] mono">
                    <span>약정 {fmtDateKo(c.createdAt)}</span>
                    {c.signedAt && <span>· 서명 {fmtDateKo(c.signedAt)}</span>}
                    {c.fundedAt && <span>· 입금 {fmtDateKo(c.fundedAt)}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* actions */}
        <section className="mt-5 space-y-2">
          <Button variant="primary" size="sm" className="w-full justify-center">
            ✎ 청약권유 발송 (LLM 검수)
          </Button>
          <Button variant="secondary" size="sm" className="w-full justify-center">
            📅 분기 IR 자동 송부
          </Button>
        </section>
      </div>
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-2">
      <div className="t-eyebrow text-[10px] text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[12px] font-semibold mt-0.5 text-[var(--ink)]">{value}</div>
    </div>
  );
}
