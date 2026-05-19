'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { LegalDocStatus } from '@prisma/client';
import { getSession } from '@/lib/current-user';
import { UserRole } from '@prisma/client';
import { esign, nextHash } from '@/lib/esign';

export async function requestSignature(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session?.user?.id) redirect('/auth/sign-in?callbackUrl=/admin/legal');
  if (session.user.role !== UserRole.GP && session.user.role !== UserRole.ADMIN) {
    redirect('/admin/legal?err=permission');
  }

  const docId = String(formData.get('docId') ?? '');
  if (!docId) redirect('/admin/legal');

  const [doc, lastAudit] = await Promise.all([
    prisma.legalDocument.findUnique({
      where: { id: docId },
      select: {
        id: true,
        name: true,
        status: true,
        totalRequired: true,
        signedCount: true,
        hash: true,
      },
    }),
    prisma.legalAuditLog.findFirst({
      where: { docId },
      orderBy: { at: 'desc' },
      select: { hash: true },
    }),
  ]);
  if (!doc) redirect('/admin/legal?err=notfound');
  if (doc.status === LegalDocStatus.COMPLETED) redirect('/admin/legal');
  const prevHash = lastAudit?.hash ?? doc.hash ?? 'genesis';

  // Stub: 즉시 완료 처리. real driver는 PENDING 상태로 받아서 webhook 후 완료.
  const result = await esign.request({
    documentId: doc.id,
    documentName: doc.name,
    signers: [{ id: session.user.id, name: session.user.name ?? '', email: session.user.email ?? '' }],
  });

  const signedAt = result.signedAt ?? new Date();
  const newSigned = Math.min(doc.signedCount + 1, doc.totalRequired || doc.signedCount + 1);
  const nowComplete =
    doc.totalRequired > 0 ? newSigned >= doc.totalRequired : true;
  const newStatus = nowComplete ? LegalDocStatus.COMPLETED : LegalDocStatus.SIGNING;
  const newHash = nextHash(prevHash, `${doc.id}:${newSigned}:${signedAt.toISOString()}`);

  await prisma.$transaction([
    prisma.legalDocument.update({
      where: { id: docId },
      data: {
        signedCount: newSigned,
        status: newStatus,
        signedAt: nowComplete ? signedAt : null,
        hash: newHash,
      },
    }),
    prisma.legalAuditLog.create({
      data: {
        docId,
        actor: session.user.name ?? session.user.email ?? 'unknown',
        action: esign.autoCompletes ? '서명 stub 즉시 완료' : '서명 요청 발송',
        at: signedAt,
        hash: newHash,
        prevHash,
      },
    }),
  ]);

  revalidatePath('/admin/legal');
}

export async function verifyChain(formData: FormData): Promise<void> {
  // dev placeholder — 항상 ok. 실 구현은 audit log 순차 hash 재계산.
  const docId = String(formData.get('docId') ?? '');
  if (!docId) return;
  // 미래에 NotificationCenter or InboxMessage로 결과 전달.
  revalidatePath('/admin/legal');
}
