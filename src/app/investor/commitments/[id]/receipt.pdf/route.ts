// P1-2 후속 — LP 본인 출자증표 PDF 다운로드.
// /investor/commitments/[id]/receipt.pdf
// LP 본인(commitment.lpId === currentLpId) 또는 운용 GP(fund.gpId === currentGpId)만 접근.
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/current-user';
import { storage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Unauthorized', { status: 401 });

  const { id } = await params;
  const commitment = await prisma.commitment.findUnique({
    where: { id },
    select: {
      id: true,
      lpId: true,
      fund: { select: { id: true, gpId: true, name: true, slug: true } },
    },
  });
  if (!commitment) return new NextResponse('Not Found', { status: 404 });

  // 권한: LP 본인 또는 운용 GP.
  const isOwner = commitment.lpId === user.id;
  const isGp = commitment.fund.gpId === user.id;
  if (!isOwner && !isGp) return new NextResponse('Forbidden', { status: 403 });

  const doc = await prisma.legalDocument.findFirst({
    where: {
      fundId: commitment.fund.id,
      commitmentId: commitment.id,
      category: 'CAPITAL_RECEIPT',
    },
    orderBy: { uploadedAt: 'desc' },
    select: { bodyR2Key: true, body: true, contentType: true, name: true },
  });
  if (!doc) {
    return new NextResponse(
      '출자증표가 아직 발급되지 않았습니다. LP 출자 완료(FUNDED) 시 자동 발급됩니다.',
      { status: 404 },
    );
  }

  let pdfBytes: Buffer | null = null;

  // 1) R2 PDF 시도
  if (doc.bodyR2Key && storage.isConfigured && storage.get) {
    const r = await storage.get(doc.bodyR2Key);
    if (r) pdfBytes = r.body;
  }

  // 2) base64 fallback
  if (!pdfBytes && doc.body && doc.contentType === 'application/pdf') {
    try {
      pdfBytes = Buffer.from(doc.body, 'base64');
    } catch {
      /* skip */
    }
  }

  if (!pdfBytes) {
    return new NextResponse('출자증표 본문을 불러올 수 없습니다 (R2/body 모두 비어있음).', {
      status: 500,
    });
  }

  const filename = `${doc.name.replace(/[^\w가-힣\-]+/g, '_')}.pdf`;
  return new NextResponse(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(pdfBytes.length),
    },
  });
}
