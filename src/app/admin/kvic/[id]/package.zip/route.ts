// P1-3 — KVIC e-제출 14종 zip 다운로드.
// /admin/kvic/[id]/package.zip
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { buildVicsPackage } from '@/lib/legal/build-vics-package';
import { LEGAL_AUDIT_ACTIONS, shortHash } from '@/lib/legal/hash';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gpId = await getCurrentGpId();
  if (!gpId) return new NextResponse('Unauthorized', { status: 401 });

  const { id } = await params;
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id },
    select: { gpId: true, fundId: true, fund: { select: { slug: true } } },
  });
  if (!sub) return new NextResponse('Not Found', { status: 404 });
  if (sub.gpId !== gpId) return new NextResponse('Forbidden', { status: 403 });

  const r = await buildVicsPackage(id);
  if (!r.ok || !r.zipBuffer) {
    return NextResponse.json(
      {
        error: 'incomplete-package',
        missing: r.missing ?? [],
        included: r.included ?? [],
        message: '필수 서류가 누락되었습니다. 누락 항목을 업로드/생성한 뒤 재시도하세요.',
      },
      { status: 400 },
    );
  }

  // P1-3 — VICS 패키지 빌드 audit log. 가장 최근 LegalDocument를 prevHash로 사용.
  try {
    const latest = await prisma.legalDocument.findFirst({
      where: { fundId: sub.fundId },
      orderBy: { uploadedAt: 'desc' },
      select: { id: true, hash: true },
    });
    if (latest) {
      const h = shortHash(`vics_zip:${id}:${r.zipBuffer.length}:${Date.now()}`);
      await prisma.legalAuditLog.create({
        data: {
          docId: latest.id,
          actor: `gp:${gpId}`,
          action: LEGAL_AUDIT_ACTIONS.VICS_PACKAGE_BUILT,
          hash: h,
          prevHash: latest.hash,
        },
      });
    }
  } catch {
    /* audit log 실패는 다운로드 차단하지 않음 */
  }

  const filename = `kvic-${sub.fund.slug}-${new Date().toISOString().slice(0, 10)}.zip`;
  return new NextResponse(new Uint8Array(r.zipBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(r.zipBuffer.length),
    },
  });
}
