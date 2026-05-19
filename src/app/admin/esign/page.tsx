// PRD v3 V3-11 — e-서명 발송 history + 모두싸인 prod 상태 추적.
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtDateKo } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { EsignStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

const STATUS_TONE: Record<EsignStatus, 'gp' | 'warn' | 'success' | 'danger' | 'neutral'> = {
  CREATED: 'neutral',
  SENT: 'gp',
  VIEWED: 'warn',
  SIGNED: 'success',
  REJECTED: 'danger',
  EXPIRED: 'danger',
  CANCELLED: 'neutral',
};
const STATUS_LABEL: Record<EsignStatus, string> = {
  CREATED: '생성됨',
  SENT: '발송 완료',
  VIEWED: '열람',
  SIGNED: '서명 완료',
  REJECTED: '거절',
  EXPIRED: '만료',
  CANCELLED: '취소',
};

export default async function EsignAdminPage() {
  const gpId = await getCurrentGpId();
  // GP 본인 펀드의 EsignRequest 만 조회.
  const fundIds = gpId
    ? (
        await prisma.fund.findMany({
          where: { gpId },
          select: { id: true },
        })
      ).map((f) => f.id)
    : [];
  const requests = await prisma.esignRequest.findMany({
    where: {
      OR: [
        { fundId: { in: fundIds } },
        {
          commitmentId: {
            in: (
              await prisma.commitment.findMany({
                where: { fund: { gpId: gpId ?? '__none__' } },
                select: { id: true },
              })
            ).map((c) => c.id),
          },
        },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const counts = requests.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<EsignStatus, number>,
  );

  const providerLabel =
    (process.env.ESIGN_PROVIDER ?? 'stub') === 'modusign' ? 'Modusign (prod)' : 'stub (dev)';

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'e-서명 발송']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>V3-11 — 모두싸인 prod 통합 + webhook 수신</MemoNote>
        <div className="mt-5 flex items-baseline gap-3 flex-wrap">
          <h1 className="t-display-md">e-서명 발송 history</h1>
          <Pill tone={providerLabel.includes('prod') ? 'success' : 'warn'}>
            {providerLabel}
          </Pill>
        </div>
        <p className="t-subhead mt-3 max-w-[760px]">
          펀드 결성 시 GP 권한 위임 / LP 약정서 e-서명이 발송됩니다.
          webhook(<code>POST /api/webhooks/esign</code>)으로 서명 완료가 수신되면 자동으로 상태가 갱신됩니다.
        </p>

        <div className="mt-6 grid grid-cols-3 sm:grid-cols-6 gap-3">
          {(['SENT', 'VIEWED', 'SIGNED', 'REJECTED', 'EXPIRED', 'CANCELLED'] as EsignStatus[]).map(
            (s) => (
              <Card key={s} className="p-3">
                <div className="t-eyebrow text-[var(--ink-tertiary)]">{STATUS_LABEL[s]}</div>
                <div className="mono text-[22px] font-semibold mt-1">{counts[s] ?? 0}</div>
              </Card>
            ),
          )}
        </div>

        <Card className="mt-8 overflow-hidden">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2 px-4 t-eyebrow text-[var(--ink-tertiary)]">발송 시각</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">문서</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">서명자</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">본인인증</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">제공자</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">상태</th>
                <th className="text-left py-2 px-3 t-eyebrow text-[var(--ink-tertiary)]">webhook</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-t border-[var(--hairline)]">
                  <td className="py-2.5 px-4 mono text-[11.5px] text-[var(--ink-tertiary)]">
                    {fmtDateKo(r.createdAt)}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="text-[13px] font-medium">{r.docTitle}</div>
                    <div className="t-caption text-[var(--ink-tertiary)]">{r.docCategory}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    {r.signerName}
                    <div className="t-caption text-[var(--ink-tertiary)] mono">{r.signerEmail}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    {r.authMethod ? (
                      <Pill
                        tone={
                          r.authMethod === 'EMAIL'
                            ? 'warn'
                            : r.authMethod === 'PASS' ||
                                r.authMethod === 'KAKAO' ||
                                r.authMethod === 'KB_MOBILE' ||
                                r.authMethod === 'CERTIFICATE'
                              ? 'success'
                              : 'neutral'
                        }
                      >
                        {r.authMethod}
                      </Pill>
                    ) : (
                      <span className="t-caption text-[var(--ink-tertiary)]">—</span>
                    )}
                    {r.authMethod === 'EMAIL' && r.docCategory !== 'GP_AGREEMENT' && (
                      <div className="t-caption text-[var(--warning)] mt-0.5">
                        ⚠ KBAN 불인정
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 t-caption text-[var(--ink-muted)]">
                    {r.provider}
                    {r.providerDocId && (
                      <div className="mono text-[10.5px] text-[var(--ink-tertiary)] truncate max-w-[140px]">
                        {r.providerDocId}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <Pill tone={STATUS_TONE[r.status]} dot>
                      {STATUS_LABEL[r.status]}
                    </Pill>
                    {r.signedAt && (
                      <div className="t-caption text-[var(--ink-tertiary)] mt-0.5">
                        ✓ {fmtDateKo(r.signedAt)}
                      </div>
                    )}
                    {r.rejectReason && (
                      <div className="t-caption text-[var(--danger)] mt-0.5 line-clamp-2">
                        ✕ {r.rejectReason}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    {r.lastWebhookAt ? (
                      <span className="t-caption text-[var(--success)]">
                        ✓ {fmtDateKo(r.lastWebhookAt)}
                      </span>
                    ) : (
                      <span className="t-caption text-[var(--ink-tertiary)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--ink-subtle)]">
                    아직 e-서명 발송 이력이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        <Card className="mt-6 p-5 bg-[var(--canvas)] border-[var(--hairline)]">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">prod 활성화 가이드</div>
          <ol className="text-[12.5px] text-[var(--ink-muted)] space-y-1 list-decimal pl-5">
            <li>모두싸인 콘솔에서 API 키 발급 + 서명 템플릿 생성 (정관/약정서/방침서 각각).</li>
            <li>
              env 추가: <code className="mono">ESIGN_PROVIDER=modusign</code>,{' '}
              <code className="mono">MODUSIGN_API_KEY</code>,{' '}
              <code className="mono">MODUSIGN_USER_EMAIL</code>,{' '}
              <code className="mono">MODUSIGN_TEMPLATE_ID</code>.
            </li>
            <li>
              모두싸인 webhook URL 등록: <code className="mono">https://&lt;도메인&gt;/api/webhooks/esign</code> + HMAC 시크릿
              (<code className="mono">MODUSIGN_WEBHOOK_SECRET</code>).
            </li>
            <li>펀드 결성 1건 진행하여 webhook 수신 1건 확인.</li>
          </ol>
        </Card>
      </div>
    </>
  );
}
