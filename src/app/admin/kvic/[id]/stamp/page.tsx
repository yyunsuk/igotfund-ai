// P1-2 — 조합인감 등록 + 조합원명부 자동 발급 페이지.
// /admin/kvic/[id]/stamp
import { notFound, redirect } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { StampForm } from './_components/StampForm';

export const dynamic = 'force-dynamic';

export default async function KvicStampPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gpId = await getCurrentGpId();
  if (!gpId) redirect('/auth/sign-in');

  const sub = await prisma.kvicSubmission.findUnique({
    where: { id },
    select: {
      id: true,
      gpId: true,
      fund: {
        select: {
          id: true,
          name: true,
          slug: true,
          stampImageR2Key: true,
          legalDocuments: {
            where: { category: { in: ['STAMP_REGISTRY', 'MEMBER_ROSTER', 'CAPITAL_RECEIPT'] } },
            select: { id: true, category: true, status: true, uploadedAt: true, name: true },
            orderBy: { uploadedAt: 'desc' },
          },
        },
      },
    },
  });
  if (!sub) notFound();
  if (sub.gpId !== gpId) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', 'KVIC', '권한 없음']} />
        <div className="p-8">
          <Pill tone="danger">권한 없음 — 운영 GP만 접근 가능합니다.</Pill>
        </div>
      </>
    );
  }

  const docs = sub.fund.legalDocuments.filter((d) => d.status !== 'ARCHIVED');
  const hasStamp = Boolean(sub.fund.stampImageR2Key);
  const hasRoster = docs.some((d) => d.category === 'MEMBER_ROSTER');
  const receipts = docs.filter((d) => d.category === 'CAPITAL_RECEIPT');

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'KVIC', sub.fund.name, '조합인감 + 명부']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[960px] mx-auto w-full">
        <MemoNote>
          P1-2 — 조합인감 등록 → 조합인감등록부·조합원명부 자동 PDF 합성. LP FUNDED 시 출자증표
          개별 자동 발급.
        </MemoNote>
        <h1 className="t-display-md mt-5">{sub.fund.name} — 조합인감 + PDF 발급</h1>
        <p className="t-subhead mt-3 max-w-[760px]">
          조합인감은 별도 등기 불요(KBAN 매뉴얼 p.5). 등록 인감은 조합원명부·출자증표에 자동 합성됩니다.
        </p>

        <div className="mt-6">
          <StampForm
            submissionId={sub.id}
            hasStamp={hasStamp}
            hasRoster={hasRoster}
          />
        </div>

        {receipts.length > 0 && (
          <Card className="mt-8 p-5">
            <h3 className="t-card-title">발급된 출자증표 ({receipts.length}건)</h3>
            <ul className="mt-3 space-y-1.5">
              {receipts.map((r) => (
                <li key={r.id} className="flex items-center gap-2 text-[12.5px]">
                  <Pill tone="success" dot>
                    ✓
                  </Pill>
                  <span>{r.name}</span>
                  <span className="t-caption text-[var(--ink-tertiary)] mono">
                    {new Date(r.uploadedAt).toLocaleString('ko-KR')}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className="mt-8 flex gap-3">
          <a
            href={`/admin/kvic`}
            className="t-caption text-[var(--gp-trust)] hover:underline"
          >
            ← KVIC 제출 관리로
          </a>
          <a
            href={`/admin/kvic/${id}/uploads`}
            className="t-caption text-[var(--gp-trust)] hover:underline"
          >
            외부 서류 업로드 →
          </a>
        </div>
      </div>
    </>
  );
}
