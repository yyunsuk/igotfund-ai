'use server';

// P1-4 — 외부 발급 서류 7종 업로드 server actions.
// upload, replace, delete + LegalAuditLog hash 체인 편입.

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import {
  LegalDocCategory,
  LegalDocStatus,
} from '@prisma/client';
import { storage, buildObjectKey, humanFileSize } from '@/lib/storage';
import {
  EXTERNAL_DOC_MAX_BYTES,
  EXTERNAL_DOC_SLOTS,
  slotByCategory,
  validateIssueDate,
} from '@/lib/legal/external-doc-slots';
import { LEGAL_AUDIT_ACTIONS, shortHash } from '@/lib/legal/hash';
import { upsertLegalDocument } from '@/lib/legal/upsert-doc';
import { authorizeKvicSubmission } from '../../../_lib/authorize';

const VALID_CATEGORIES = new Set<LegalDocCategory>(EXTERNAL_DOC_SLOTS.map((s) => s.category));

export type UploadResult =
  | { ok: true; legalDocId: string }
  | { ok: false; error: string };

export async function uploadExternalDocAction(formData: FormData): Promise<UploadResult> {
  const submissionId = String(formData.get('submissionId') ?? '');
  const categoryRaw = String(formData.get('category') ?? '');
  const issuedAtRaw = String(formData.get('issuedAt') ?? '').trim();
  const file = formData.get('file');

  if (!submissionId) return { ok: false, error: 'submissionId 누락.' };
  if (!VALID_CATEGORIES.has(categoryRaw as LegalDocCategory)) {
    return { ok: false, error: '허용되지 않은 카테고리입니다.' };
  }
  const category = categoryRaw as LegalDocCategory;
  const slot = slotByCategory(category);
  if (!slot) return { ok: false, error: '슬롯 정의를 찾을 수 없습니다.' };

  const auth = await authorizeKvicSubmission(submissionId);
  if (!auth.ok) return auth;

  if (!(file instanceof File)) return { ok: false, error: '파일이 첨부되지 않았습니다.' };
  if (file.size === 0) return { ok: false, error: '빈 파일은 업로드할 수 없습니다.' };
  if (file.size > EXTERNAL_DOC_MAX_BYTES) {
    return { ok: false, error: `파일 크기 ${humanFileSize(EXTERNAL_DOC_MAX_BYTES)} 이하만 가능.` };
  }
  if (slot.acceptMimes.length > 0 && file.type && !slot.acceptMimes.includes(file.type)) {
    return { ok: false, error: `허용 MIME: ${slot.acceptMimes.join(', ')} (입력 ${file.type})` };
  }

  let issuedAt: Date | null = null;
  if (slot.requiresIssueDate) {
    if (!issuedAtRaw) return { ok: false, error: '발급일을 입력하세요 (YYYY-MM-DD).' };
    const parsed = new Date(issuedAtRaw);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false, error: '발급일 형식이 잘못되었습니다 (YYYY-MM-DD).' };
    }
    const v = validateIssueDate(parsed);
    if (!v.ok) return { ok: false, error: v.reason ?? '발급일 검증 실패' };
    issuedAt = parsed;
  }

  if (!storage.isConfigured) {
    return {
      ok: false,
      error: 'R2 스토리지가 설정되지 않았습니다. .env에 R2_* 환경변수를 추가하면 업로드가 활성화됩니다.',
    };
  }

  const objectKey = buildObjectKey(`legal/${category.toLowerCase()}`, auth.fundId, file.name);
  try {
    await storage.put({
      key: objectKey,
      body: file.stream(),
      contentLength: file.size,
      contentType: file.type || 'application/octet-stream',
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `R2 업로드 실패: ${msg}` };
  }

  // 파일 byte hash 대신 식별자 hash — stream re-read 비용 회피.
  const h = shortHash(`${category}:${objectKey}:${file.size}:${file.name}`);
  const contentType = file.type || 'application/octet-stream';

  const { legalDocId } = await upsertLegalDocument({
    category,
    fundId: auth.fundId,
    fundName: auth.fundName,
    name: `${auth.fundName} ${slot.label}`,
    version: 'v1.0-upload',
    hash: h,
    fileSize: humanFileSize(file.size),
    bodyR2Key: objectKey,
    contentType,
    issuedAt,
    actor: `gp:${auth.gpId}`,
    createdAction: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_UPLOADED,
    replacedAction: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_REPLACED,
  });

  revalidatePath(`/admin/kvic/${submissionId}/uploads`);
  revalidatePath('/admin/kvic');
  revalidatePath('/admin/legal');
  return { ok: true, legalDocId };
}

export async function deleteExternalDocAction(formData: FormData): Promise<UploadResult> {
  const submissionId = String(formData.get('submissionId') ?? '');
  const docId = String(formData.get('docId') ?? '');
  if (!submissionId || !docId) return { ok: false, error: 'submissionId/docId 누락.' };

  const auth = await authorizeKvicSubmission(submissionId);
  if (!auth.ok) return auth;

  const doc = await prisma.legalDocument.findUnique({
    where: { id: docId },
    select: { fundId: true, category: true, hash: true },
  });
  if (!doc) return { ok: false, error: '문서를 찾을 수 없습니다.' };
  if (doc.fundId !== auth.fundId) return { ok: false, error: '권한 없음.' };
  if (!VALID_CATEGORIES.has(doc.category)) {
    return { ok: false, error: '외부 업로드 문서만 삭제 가능합니다.' };
  }

  await prisma.$transaction(async (tx) => {
    await tx.legalAuditLog.create({
      data: {
        docId,
        actor: `gp:${auth.gpId}`,
        action: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_DELETED,
        hash: doc.hash,
        prevHash: doc.hash,
      },
    });
    // ARCHIVED — 실 R2 객체는 retention 정책에 따라 유지 (감사 추적용).
    await tx.legalDocument.update({
      where: { id: docId },
      data: { status: LegalDocStatus.ARCHIVED },
    });
  });

  revalidatePath(`/admin/kvic/${submissionId}/uploads`);
  revalidatePath('/admin/kvic');
  revalidatePath('/admin/legal');
  return { ok: true, legalDocId: docId };
}
