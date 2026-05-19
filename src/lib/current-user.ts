// Session resolver — impersonate cookie 우선.
// ADMIN 사용자가 다른 user 신분으로 페이지를 보려면 `igotfund_impersonate` cookie 에 target userId 를 세팅한다.
// 모든 callsite(getCurrentUser / getCurrentXxxId)가 이 cookie 를 자동으로 인식해 effective user 를 반환.
//
// 주의: `next/headers` 는 client 번들에 traverse 되면 빌드 실패. 함수 내부에서 dynamic import 로 회피.
import { cache } from 'react';
import { UserRole } from '@prisma/client';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const IMPERSONATE_COOKIE = 'igotfund_impersonate';

/** Cookie lookup — dynamic import 로 client 번들 traverse 회피. */
async function readImpersonateCookie(): Promise<string | null> {
  try {
    const { cookies } = await import('next/headers');
    const store = await cookies();
    return store.get(IMPERSONATE_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

/** 원 본인 session (impersonate 무시). impersonate 시작/종료 액션에서 사용. */
export const getActualSession = cache(() => auth());

/**
 * Effective session — impersonate cookie 가 있고 actual user 가 ADMIN 이면 cookie 의 target user 정보로 덮어쓴다.
 * 다른 모든 callsite는 이 결과를 사용.
 */
export const getSession = cache(async () => {
  const actual = await getActualSession();
  if (!actual?.user?.id) return actual;
  if (actual.user.role !== UserRole.ADMIN) return actual;

  const targetId = await readImpersonateCookie();
  if (!targetId || targetId === actual.user.id) return actual;

  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, role: true, name: true, email: true },
  });
  if (!target) return actual;

  return {
    ...actual,
    user: {
      ...actual.user,
      id: target.id,
      role: target.role,
      name: target.name,
      email: target.email,
      actualUserId: actual.user.id,
      actualRole: actual.user.role,
      isImpersonating: true,
    },
  } as typeof actual;
});

async function currentByRole(role: UserRole): Promise<string | null> {
  const session = await getSession();
  if (!session?.user?.id) return null;
  if (session.user.role !== role) return null;
  return session.user.id;
}

export const getCurrentLpId = cache(() => currentByRole(UserRole.LP));
export const getCurrentGpId = cache(() => currentByRole(UserRole.GP));
export const getCurrentFounderId = cache(() => currentByRole(UserRole.FOUNDER));

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  return session?.user ?? null;
});

/** Impersonate 상태 확인 — banner 등에서 사용. */
export const getImpersonationState = cache(async () => {
  const actual = await getActualSession();
  if (!actual?.user?.id || actual.user.role !== UserRole.ADMIN) {
    return { isImpersonating: false as const };
  }
  const targetId = await readImpersonateCookie();
  if (!targetId || targetId === actual.user.id) {
    return { isImpersonating: false as const };
  }
  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!target) return { isImpersonating: false as const };
  return {
    isImpersonating: true as const,
    target,
    actual: {
      id: actual.user.id,
      name: actual.user.name,
      email: actual.user.email,
    },
  };
});
