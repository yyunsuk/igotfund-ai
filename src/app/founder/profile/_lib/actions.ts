'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';
import { parseDataRoomCategory } from '@/lib/labels';
import { storage, buildObjectKey, humanFileSize } from '@/lib/storage';

const MAX_FILE_BYTES = 25 * 1024 * 1024;

// RepeatableField 가 직렬화한 JSON 배열을 파싱 — 멀티아이템 온보딩 L3.
function parseRows(value: FormDataEntryValue | null): Record<string, string>[] {
  try {
    const parsed: unknown = JSON.parse(String(value ?? '[]'));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is Record<string, string> => typeof r === 'object' && r !== null,
    );
  } catch {
    return [];
  }
}

// 회사 프로필 — 팀원·제품 멀티아이템 저장 (PRD v2 AC-MULTI-4).
export async function saveFounderProfile(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;
  const team = parseRows(formData.get('founderTeam'));
  const products = parseRows(formData.get('founderProducts'));
  await prisma.user.update({
    where: { id: founderId },
    data: {
      founderTeam: team as Prisma.InputJsonValue,
      founderProducts: products as Prisma.InputJsonValue,
    },
  });
  revalidatePath('/founder/profile');
}

export async function uploadDataRoomFile(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;
  const file = formData.get('file');
  const category = parseDataRoomCategory(String(formData.get('category') ?? ''));
  const version = String(formData.get('version') ?? 'v1.0').trim() || 'v1.0';
  const sharedRaw = formData.get('shared');

  if (!(file instanceof File)) {
    throw new Error('파일이 첨부되지 않았습니다.');
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    throw new Error(`파일 크기는 0보다 크고 ${humanFileSize(MAX_FILE_BYTES)} 이하여야 합니다.`);
  }
  if (!category) {
    throw new Error('카테고리가 올바르지 않습니다.');
  }
  if (!storage.isConfigured) {
    throw new Error(
      'R2 스토리지가 설정되지 않았습니다. .env에 R2_* 환경변수를 추가하면 파일 업로드가 활성화됩니다.',
    );
  }

  const key = buildObjectKey(`dataroom/${category.toLowerCase()}`, founderId, file.name);
  await storage.put({
    key,
    body: file.stream(),
    contentLength: file.size,
    contentType: file.type || 'application/octet-stream',
  });

  // V3-12: storageKey · mimeType · 정확한 byte size 저장 → download 라우트에서 사용.
  await prisma.dataRoomFile.create({
    data: {
      founderId,
      category,
      name: file.name,
      fileSize: humanFileSize(file.size),
      fileBytes: file.size,
      storageKey: key,
      mimeType: file.type || 'application/octet-stream',
      version,
      shared: sharedRaw === 'on',
    },
  });
  revalidatePath('/founder/profile');
  revalidatePath('/admin/dataroom');
}

// metadata-only — 외부 파일 링크 등 수동 등록.
export async function addDataRoomFile(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;
  const name = String(formData.get('name') ?? '').trim();
  const category = parseDataRoomCategory(String(formData.get('category') ?? ''));
  const fileSize = String(formData.get('fileSize') ?? '0 KB');
  const version = String(formData.get('version') ?? 'v1.0');
  const sharedRaw = formData.get('shared');
  if (!name || !category) return;

  await prisma.dataRoomFile.create({
    data: {
      founderId,
      category,
      name,
      fileSize,
      version,
      shared: sharedRaw === 'on',
    },
  });
  revalidatePath('/founder/profile');
}

export async function toggleShared(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;
  const id = String(formData.get('id') ?? '');
  if (!id) return;
  const file = await prisma.dataRoomFile.findUnique({
    where: { id },
    select: { founderId: true, shared: true },
  });
  if (!file || file.founderId !== founderId) return;
  await prisma.dataRoomFile.update({
    where: { id },
    data: { shared: !file.shared },
  });
  revalidatePath('/founder/profile');
}
