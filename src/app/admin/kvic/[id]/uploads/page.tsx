// P1-4 — 외부 발급 서류 업로드 페이지 (KVIC 등록 신청 14종 중 7종).
// /admin/kvic/[id]/uploads
import { notFound, redirect } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import {
  EXTERNAL_DOC_SLOTS,
  isSlotApplicable,
} from '@/lib/legal/external-doc-slots';
import { storage } from '@/lib/storage';
import { UploadSlot, type ExistingDocSummary } from './_components/UploadSlot';
import { LegalDocCategory, UserEntityType } from '@prisma/client';

export const dynamic = 'force-dynamic';

export default async function KvicUploadsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gpId = await getCurrentGpId();
  if (!gpId) redirect('/auth/sign-in');

  const sub = await prisma.kvicSubmission.findUnique({
    where: { id },
    include: {
      fund: {
        select: {
          id: true,
          name: true,
          slug: true,
          targetSize: true,
          commitments: {
            select: { lp: { select: { id: true, entityType: true } } },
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

  const hasCorporateLp = sub.fund.commitments.some(
    (c) => c.lp.entityType === UserEntityType.CORPORATE,
  );
  const applicable = EXTERNAL_DOC_SLOTS.filter((s) =>
    isSlotApplicable(s, { hasCorporateLp, targetSizeKrw: sub.fund.targetSize }),
  );

  const docs = await prisma.legalDocument.findMany({
    where: {
      fundId: sub.fund.id,
      category: { in: applicable.map((s) => s.category) },
    },
    orderBy: { uploadedAt: 'desc' },
  });

  // 최신 한 건씩 (category 별).
  const byCategory = new Map<LegalDocCategory, ExistingDocSummary>();
  for (const d of docs) {
    if (byCategory.has(d.category)) continue;
    byCategory.set(d.category, {
      id: d.id,
      fileSize: d.fileSize,
      uploadedAt: d.uploadedAt.toISOString(),
      issuedAt: d.issuedAt ? d.issuedAt.toISOString() : null,
      bodyR2Key: d.bodyR2Key,
      contentType: d.contentType,
      status: d.status,
    });
  }

  const completedCount = Array.from(byCategory.values()).filter(
    (d) => d.status !== 'ARCHIVED',
  ).length;

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'KVIC', sub.fund.name, '외부 서류 업로드']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[960px] mx-auto w-full">
        <MemoNote>P1-4 — KBAN 14종 중 외부 발급 7종 업로드. 잔액증명·신용정보조회서는 7일 이내 발급분만 인정.</MemoNote>
        <h1 className="t-display-md mt-5">{sub.fund.name} — 외부 서류 업로드</h1>
        <p className="t-subhead mt-3 max-w-[760px]">
          중기부 등록 14종 중 시스템 외부에서 발급되는 7종을 GP가 직접 업로드합니다. AI 자동
          생성 6종(정관·LP약정·결성총회 의사록·의결서·동의서·소명서)과 합쳐 KVIC 등록 패키지가 완성됩니다.
        </p>

        {!storage.isConfigured && (
          <Card className="mt-5 p-4 border-[var(--danger)]">
            <Pill tone="danger" dot>
              R2 스토리지 미설정
            </Pill>
            <p className="t-caption text-[var(--ink-muted)] mt-2">
              .env에 R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ACCOUNT_ID, R2_BUCKET을 추가하면
              업로드가 활성화됩니다.
            </p>
          </Card>
        )}

        <div className="mt-6 flex items-center gap-3">
          <Pill tone={completedCount === applicable.length ? 'success' : 'warn'} dot>
            {completedCount} / {applicable.length} 업로드 완료
          </Pill>
          <a
            href={`/admin/kvic`}
            className="t-caption text-[var(--gp-trust)] hover:underline"
          >
            ← KVIC 제출 관리로
          </a>
        </div>

        <div className="mt-6 grid gap-3">
          {applicable.map((slot, i) => (
            <UploadSlot
              key={slot.category}
              submissionId={sub.id}
              slot={slot}
              existing={byCategory.get(slot.category) ?? null}
              index={i}
            />
          ))}
        </div>

        <div className="mt-8">
          <p className="t-caption text-[var(--ink-tertiary)]">
            ※ 법인 LP 사업자등록증·신탁 위탁계약서는 조건 충족 시 자동 노출됩니다.
            법인 LP 추가는 LP CRM에서, 출자총액 20억 이상은 Step3 슬라이더에서 조정합니다.
          </p>
        </div>
      </div>
    </>
  );
}
