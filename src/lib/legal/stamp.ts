// P1-2 — 조합인감 업로드 + R2 fetch 헬퍼.
import { storage, buildObjectKey, humanFileSize } from '@/lib/storage';
import { prisma } from '@/lib/prisma';
import { LegalDocCategory } from '@prisma/client';
import { shortHash, LEGAL_AUDIT_ACTIONS } from './hash';
import { upsertLegalDocument } from './upsert-doc';
import { renderStampRegistry } from './render-pdf';

export const STAMP_MAX_BYTES = 2 * 1024 * 1024; // 2MB
export const STAMP_ACCEPT_MIMES = ['image/png', 'image/jpeg'];

export interface UploadStampArgs {
  fundId: string;
  gpId: string;
  file: File;
  stampShape: 'square' | 'circle';
}

export type UploadStampResult =
  | { ok: true; stampR2Key: string; stampRegistryDocId: string }
  | { ok: false; error: string };

export async function uploadFundStamp(args: UploadStampArgs): Promise<UploadStampResult> {
  const { file } = args;
  if (file.size === 0) return { ok: false, error: '빈 파일은 업로드할 수 없습니다.' };
  if (file.size > STAMP_MAX_BYTES) {
    return { ok: false, error: `인감 이미지는 ${humanFileSize(STAMP_MAX_BYTES)} 이하만 가능.` };
  }
  if (file.type && !STAMP_ACCEPT_MIMES.includes(file.type)) {
    return { ok: false, error: `허용 MIME: ${STAMP_ACCEPT_MIMES.join(', ')}` };
  }
  if (!storage.isConfigured) {
    return { ok: false, error: 'R2 스토리지가 설정되지 않았습니다.' };
  }

  const fund = await prisma.fund.findUnique({
    where: { id: args.fundId },
    select: { id: true, gpId: true, name: true, gp: { select: { name: true } } },
  });
  if (!fund) return { ok: false, error: '펀드를 찾을 수 없습니다.' };
  if (fund.gpId !== args.gpId) return { ok: false, error: '권한 없음 — 운영 GP만 등록 가능.' };

  const objectKey = buildObjectKey('legal/stamp', args.fundId, file.name);
  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    await storage.put({
      key: objectKey,
      body: buffer,
      contentLength: buffer.length,
      contentType: file.type || 'image/png',
    });
  } catch (e) {
    return { ok: false, error: `R2 업로드 실패: ${e instanceof Error ? e.message : String(e)}` };
  }

  // 조합인감등록부 PDF 자동 생성.
  let stampRegistryR2Key: string | null = null;
  try {
    const pdf = await renderStampRegistry({
      fundName: fund.name,
      gpName: fund.gp.name,
      stampPng: buffer,
      stampShape: args.stampShape,
      registeredAt: new Date(),
    });
    stampRegistryR2Key = buildObjectKey('legal/stamp_registry', args.fundId, 'stamp-registry.pdf');
    await storage.put({
      key: stampRegistryR2Key,
      body: pdf,
      contentLength: pdf.length,
      contentType: 'application/pdf',
    });
  } catch (e) {
    return { ok: false, error: `조합인감등록부 PDF 생성 실패: ${e instanceof Error ? e.message : String(e)}` };
  }

  await prisma.fund.update({
    where: { id: args.fundId },
    data: { stampImageR2Key: objectKey },
  });

  const h = shortHash(`stamp:${objectKey}:${args.stampShape}`);
  const { legalDocId } = await upsertLegalDocument({
    category: LegalDocCategory.STAMP_REGISTRY,
    fundId: args.fundId,
    fundName: fund.name,
    name: `${fund.name} 조합인감등록부`,
    version: 'v1.0-stamp',
    hash: h,
    fileSize: humanFileSize(0),
    bodyR2Key: stampRegistryR2Key,
    contentType: 'application/pdf',
    actor: `gp:${args.gpId}`,
    createdAction: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_UPLOADED,
    replacedAction: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_REPLACED,
  });

  return { ok: true, stampR2Key: objectKey, stampRegistryDocId: legalDocId };
}

/** Fund.stampImageR2Key → Buffer. R2 미설정 또는 키 없으면 null. */
export async function fetchStampBuffer(stampR2Key: string | null): Promise<Buffer | null> {
  if (!stampR2Key) return null;
  if (!storage.isConfigured || !storage.get) return null;
  const r = await storage.get(stampR2Key);
  return r?.body ?? null;
}
