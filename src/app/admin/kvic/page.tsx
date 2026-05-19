// PRD v3 V3-6 — KVIC e-제출 패키지 관리.
// 결성 위저드 완료 시 생성된 KvicSubmission 목록 + 패키지 다운로드 + 상태 전이.
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { KvicStage, KvicStatus } from '@prisma/client';
import { fmtDateKo } from '@/lib/formatters';
import { KvicRow } from './_components/KvicRow';

// P1-1 — 11-state stage 라벨
const STAGE_LABEL: Record<KvicStage, string> = {
  PLAN_PREPARING: '① 결성계획 작성',
  PLAN_SUBMITTED: '② 결성계획 제출',
  PLAN_APPROVED: '③ 결성계획 승인',
  TAX_NO_ISSUED: '④ 고유번호증 수령',
  BANK_ACCOUNT: '⑤ 조합 계좌 개설',
  RAISING: '⑥ LP 모집',
  FUNDED: '⑦ LP 출자 완료',
  FORMATION_MEETING: '⑧ 결성총회',
  REGISTRATION_SUBMITTED: '⑨ 등록 신청',
  REGISTERED: '⑩ 등록 승인 (조합 성립)',
  REJECTED: '⨯ 반려',
};

export const dynamic = 'force-dynamic';

const STATUS_TONE: Record<KvicStatus, 'gp' | 'warn' | 'success' | 'danger'> = {
  UNSUBMITTED: 'warn',
  SUBMITTED: 'gp',
  ACCEPTED: 'success',
  REJECTED: 'danger',
};
const STATUS_LABEL: Record<KvicStatus, string> = {
  UNSUBMITTED: '미제출',
  SUBMITTED: '제출 완료',
  ACCEPTED: '수리',
  REJECTED: '반려',
};

export default async function KvicAdminPage() {
  const gpId = await getCurrentGpId();
  const subs = gpId
    ? await prisma.kvicSubmission.findMany({
        where: { gpId },
        orderBy: { createdAt: 'desc' },
        include: {
          fund: {
            select: { id: true, slug: true, name: true, domain: true, targetSize: true, status: true },
          },
        },
      })
    : [];

  const counts = subs.reduce(
    (acc, s) => {
      acc[s.status] = (acc[s.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<KvicStatus, number>,
  );

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'KVIC e-제출']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>V3-6 — KVIC 결성 신고 패키지 + 상태 추적</MemoNote>
        <h1 className="t-display-md mt-5">KVIC e-제출 관리</h1>
        <p className="t-subhead mt-3 max-w-[760px]">
          펀드 결성 위저드(9-step)를 완주하면 자동으로 결성 신고 패키지(JSON)가 생성됩니다.
          관리자가 KVIC e-제출 후 접수 번호를 입력하면 <strong>제출 완료</strong>로,
          수리되면 <strong>수리</strong> 상태로 전이합니다. 수리 시 펀드 status가
          <code>CLOSED</code> (결성 완료)로 전환됩니다.
        </p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['UNSUBMITTED', 'SUBMITTED', 'ACCEPTED', 'REJECTED'] as KvicStatus[]).map((s) => (
            <Card key={s} className="p-4">
              <div className="t-eyebrow text-[var(--ink-tertiary)]">{STATUS_LABEL[s]}</div>
              <div className="mono text-[28px] font-semibold mt-1.5">{counts[s] ?? 0}</div>
            </Card>
          ))}
        </div>

        <div className="mt-8 space-y-3">
          {subs.length === 0 && (
            <Card className="p-8 text-center">
              <Pill tone="warn">KVIC 제출 없음</Pill>
              <p className="t-subhead mt-3 text-[var(--ink-muted)]">
                결성 위저드를 완주하면 여기에 패키지가 표시됩니다.
              </p>
            </Card>
          )}
          {subs.map((sub) => (
            <Card key={sub.id} className="p-5">
              <div className="flex items-start gap-4 flex-wrap">
                <div className="flex-1 min-w-[280px]">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Pill tone={STATUS_TONE[sub.status]} dot>
                      {STATUS_LABEL[sub.status]}
                    </Pill>
                    {/* P1-1 — 11-state stage */}
                    <Pill tone="neutral">{STAGE_LABEL[sub.stage]}</Pill>
                    <span className="mono text-[11px] text-[var(--ink-tertiary)]">
                      {sub.id.slice(-8)}
                    </span>
                    {sub.externalRef && (
                      <span className="mono text-[11px] text-[var(--gp-trust)]">
                        KVIC #{sub.externalRef}
                      </span>
                    )}
                  </div>
                  <h3 className="t-card-title">{sub.fund.name}</h3>
                  <div className="t-caption text-[var(--ink-tertiary)] mt-1">
                    {sub.fund.domain} · 생성 {fmtDateKo(sub.createdAt)}
                    {sub.submittedAt && ` · 제출 ${fmtDateKo(sub.submittedAt)}`}
                    {sub.acceptedAt && ` · 수리 ${fmtDateKo(sub.acceptedAt)}`}
                  </div>
                  {sub.rejectReason && (
                    <div className="mt-2 t-caption text-[var(--danger)]">
                      ✕ 반려: {sub.rejectReason}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <KvicRow
                  id={sub.id}
                  status={sub.status}
                  stage={sub.stage}
                  fundSlug={sub.fund.slug}
                  fundId={sub.fund.id}
                />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
