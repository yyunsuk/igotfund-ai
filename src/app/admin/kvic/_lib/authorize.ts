// KvicSubmission 권한 검증 헬퍼. GP 본인이 운용 GP인지 확인 + fund 메타 반환.
// uploads, stamp 등 KvicSubmission 하위 server action에서 공유.
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';

export type AuthorizeOk = { ok: true; gpId: string; fundId: string; fundName: string };
export type AuthorizeErr = { ok: false; error: string };

export async function authorizeKvicSubmission(
  submissionId: string,
): Promise<AuthorizeOk | AuthorizeErr> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    select: {
      gpId: true,
      fundId: true,
      fund: { select: { name: true } },
    },
  });
  if (!sub) return { ok: false, error: 'KVIC 제출이 없습니다.' };
  if (sub.gpId !== gpId) return { ok: false, error: '권한 없음 — 운영 GP만 접근 가능.' };
  return { ok: true, gpId, fundId: sub.fundId, fundName: sub.fund.name };
}
