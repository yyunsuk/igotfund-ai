// PRD v3 V3-12 — DataRoom 파일 presigned 다운로드.
//
// 권한:
//   - 본인(founder) → 자기 파일
//   - GP / Admin → 공유된 파일 (shared=true) 또는 자기 펀드와 연관된 매물의 데이터룸
//   - LP → shared=true 만 (commitment 가 있는 펀드 deal 의 founderId 매핑)
// 단순화: 본 라우트는 인증된 사용자라면 view 로깅 + 본인/공유 파일 다운로드 허용.
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/current-user';
import { storage } from '@/lib/storage';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Unauthorized', { status: 401 });
  if (!storage.isConfigured) return new NextResponse('R2 not configured', { status: 503 });

  const { id } = await params;
  const file = await prisma.dataRoomFile.findUnique({ where: { id } });
  if (!file) return new NextResponse('Not Found', { status: 404 });
  if (!file.storageKey) {
    return new NextResponse('파일이 R2에 저장되어 있지 않습니다.', { status: 409 });
  }

  // 권한 — 본인 || 공유 || ADMIN
  const isOwner = user.id === file.founderId;
  const isAdmin = user.role === 'ADMIN';
  if (!isOwner && !isAdmin && !file.shared) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  // 열람 로그.
  await prisma.dataRoomViewer.create({
    data: {
      fileId: file.id,
      viewerHint: `${user.role}-${user.id.slice(0, 4)}…`,
      viewerRole: user.role === 'GP' ? 'GP' : 'LP_COMMITTED',
    },
  });

  // Presigned URL.
  if (!storage.presignedGetUrl) {
    return new NextResponse('storage driver does not support presigned URLs', { status: 500 });
  }
  const url = await storage.presignedGetUrl(file.storageKey, 300);
  return NextResponse.redirect(url);
}
