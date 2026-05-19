import { KAcStatus } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { fmtDateKo } from '@/lib/formatters';

export interface KAcExisting {
  status: KAcStatus;
  submittedAt: Date | null;
  rejectionReason: string | null;
}

export function KAcStatusPanel({
  existing,
  justSubmitted,
}: {
  existing: KAcExisting;
  justSubmitted: boolean;
}) {
  switch (existing.status) {
    case KAcStatus.PENDING:
      if (justSubmitted) {
        return (
          <Card className="mt-8 p-8 border-[rgba(81,194,143,0.4)] bg-[rgba(81,194,143,0.05)]">
            <div className="t-eyebrow text-[var(--success)]">SUBMITTED</div>
            <h2 className="mt-2 t-card-title">신청서가 접수되었습니다</h2>
            <p className="mt-3 text-[13px] text-[var(--ink-muted)] leading-relaxed">
              admin/GP에게 검토 inbox가 발송되었습니다. 평균 14영업일 이내 협회 심사가 완료됩니다.
              {existing.submittedAt && (
                <>
                  <br />
                  <span className="mono text-[12px] text-[var(--ink-subtle)]">
                    접수 시각 · {fmtDateKo(existing.submittedAt)}
                  </span>
                </>
              )}
            </p>
            <a
              href="/investor"
              className="mt-4 inline-block text-[13px] text-[var(--primary)] hover:underline"
            >
              ← LP 홈으로
            </a>
          </Card>
        );
      }
      return (
        <Card className="mt-8 p-6 border-[rgba(122,127,173,0.4)]">
          <Pill tone="lavender" dot>심사 진행 중</Pill>
          <p className="mt-3 text-[13px] text-[var(--ink-muted)]">
            이전에 제출한 신청서가 심사 중입니다. 결과는 14영업일 내 확인 가능.
          </p>
          {existing.submittedAt && (
            <p className="mt-2 mono text-[12px] text-[var(--ink-subtle)]">
              접수 · {fmtDateKo(existing.submittedAt)}
            </p>
          )}
        </Card>
      );
    case KAcStatus.APPROVED:
      return (
        <Card className="mt-8 p-8 border-[rgba(81,194,143,0.4)] bg-[rgba(81,194,143,0.05)]">
          <div className="t-eyebrow text-[var(--success)]">APPROVED</div>
          <h2 className="mt-2 t-card-title">적격 LP로 승인되었습니다</h2>
          <p className="mt-3 text-[13px] text-[var(--ink-muted)]">
            자격 갱신은 K-AC 협회 기준에 따라 매 2년 진행됩니다.
          </p>
        </Card>
      );
    case KAcStatus.REJECTED:
      return (
        <Card className="mt-6 p-4 border-[rgba(231,76,76,0.4)] bg-[rgba(231,76,76,0.05)]">
          <Pill tone="warn" dot>반려됨</Pill>
          <p className="mt-2 text-[12px] text-[var(--ink-muted)]">
            {existing.rejectionReason ?? '자격 기준 미충족. 보완 후 재신청해 주세요.'}
          </p>
        </Card>
      );
    default:
      return null;
  }
}

const STATUS_PILL_TONE: Record<KAcStatus, 'neutral' | 'lavender' | 'success' | 'warn'> = {
  DRAFT: 'neutral',
  PENDING: 'lavender',
  APPROVED: 'success',
  REJECTED: 'warn',
};
const STATUS_PILL_LABEL: Record<KAcStatus, string> = {
  DRAFT: '초안',
  PENDING: '심사 중',
  APPROVED: '승인 완료',
  REJECTED: '반려',
};

export function KAcStatusPill({ status }: { status: KAcStatus }) {
  return (
    <Pill tone={STATUS_PILL_TONE[status]} dot>
      {STATUS_PILL_LABEL[status]}
    </Pill>
  );
}
