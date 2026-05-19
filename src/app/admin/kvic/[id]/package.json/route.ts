// PRD v3 V3-6 — KVIC 패키지 JSON 다운로드.
// 자격 검증: GP 본인 또는 ADMIN.
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/current-user';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Unauthorized', { status: 401 });

  const { id } = await params;
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id },
    include: {
      fund: {
        select: {
          id: true,
          name: true,
          slug: true,
          domain: true,
          thesis: true,
          track: true,
          status: true,
          targetSize: true,
          minCheck: true,
          maxCheck: true,
          maxLps: true,
          durationMonths: true,
          rbiCapMultiple: true,
          targetCloseAt: true,
          createdAt: true,
          gp: { select: { id: true, name: true, email: true, gpKacVerified: true } },
          commitments: {
            select: {
              id: true,
              amount: true,
              status: true,
              signedAt: true,
              fundedAt: true,
              lp: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
    },
  });
  if (!sub) return new NextResponse('Not Found', { status: 404 });

  // 권한: 펀드 GP 본인 또는 ADMIN
  const isOwner = sub.gpId === user.id;
  const isAdmin = user.role === 'ADMIN';
  if (!isOwner && !isAdmin) return new NextResponse('Forbidden', { status: 403 });

  // bigint serialize 안전 처리
  const serialize = (val: unknown): unknown => {
    if (typeof val === 'bigint') return val.toString();
    if (val === null || val === undefined) return val;
    if (Array.isArray(val)) return val.map(serialize);
    if (typeof val === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        out[k] = serialize(v);
      }
      return out;
    }
    return val;
  };

  const pkg = {
    schema: 'kvic-submission/v1',
    submissionId: sub.id,
    status: sub.status,
    externalRef: sub.externalRef,
    timestamps: {
      generatedAt: sub.createdAt.toISOString(),
      submittedAt: sub.submittedAt?.toISOString() ?? null,
      acceptedAt: sub.acceptedAt?.toISOString() ?? null,
    },
    fund: serialize(sub.fund),
    package: sub.packageJson,
  };

  return new NextResponse(JSON.stringify(pkg, null, 2), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="kvic-${sub.fund.slug}.json"`,
    },
  });
}
