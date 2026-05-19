/**
 * Probe — shared cross-plugin helpers SSoT.
 *
 * Plugin lib.ts 들이 동일하게 쓰는 capture resolution + cookie 부트스트랩 로직 통합.
 * knowledge-base + fan-management 양쪽이 import. 새 plugin 도 본 helper 재사용.
 */

import type { ScenarioContext } from '../types';

/** Workspace 스코프 쿠키 이름 (src/shared/lib/workspace-cookies.ts 의 SSoT 미러). */
export const ACTIVE_WORKSPACE_COOKIE_NAME = 'activeWorkspaceSlug';

/** `$captures.foo.bar` 참조 또는 literal 을 number 로 해석. 못 풀면 undefined. */
export function resolveCaptureNumber(
  ctx: { captures: Record<string, unknown> },
  literal?: number,
  ref?: string,
): number | undefined {
  if (typeof literal === 'number') return literal;
  if (!ref) return undefined;
  if (!ref.startsWith('$captures.')) {
    const n = Number(ref);
    return Number.isFinite(n) ? n : undefined;
  }
  const value = readCapturePath(ctx.captures, ref.slice('$captures.'.length));
  return typeof value === 'number' ? value : Number(value);
}

/** `$captures.foo.bar` 참조를 string 으로 해석. literal 은 그대로. */
export function resolveCaptureString(
  ctx: { captures: Record<string, unknown> },
  ref: string | undefined,
): string | undefined {
  if (!ref) return undefined;
  if (!ref.startsWith('$captures.')) return ref;
  const value = readCapturePath(ctx.captures, ref.slice('$captures.'.length));
  return typeof value === 'string' ? value : value != null ? String(value) : undefined;
}

/** `$captures.foo.bar` 참조를 unknown 으로 해석 (호출자가 타입 확인). */
export function resolveCaptureValue(
  ctx: { captures: Record<string, unknown> },
  ref: string,
): unknown {
  if (!ref.startsWith('$captures.')) return ref;
  return readCapturePath(ctx.captures, ref.slice('$captures.'.length));
}

/** `$captures.foo.bar` 참조를 array 로. 비-array 면 빈 array. */
export function resolveCaptureArray<T = unknown>(
  ctx: { captures: Record<string, unknown> },
  ref: string | undefined,
): T[] {
  if (!ref) return [];
  if (!ref.startsWith('$captures.')) return [];
  const value = readCapturePath(ctx.captures, ref.slice('$captures.'.length));
  return Array.isArray(value) ? (value as T[]) : [];
}

export function readCapturePath(captures: Record<string, unknown>, path: string): unknown {
  let cursor: unknown = captures;
  for (const key of path.split('.')) {
    if (cursor == null) return undefined;
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return cursor;
}

/**
 * NextAuth 자격증명 cookie 부트스트랩. 한 번 채우면 ctx.config 에 캐시.
 * 모든 plugin 의 driver / seeder 진입부에서 호출.
 */
export async function ensureCreatorCookie(ctx: ScenarioContext): Promise<void> {
  if (ctx.config.creatorCookie && ctx.config.tenantId > 0) return;
  const prisma = ctx.services.get('prisma') as {
    user: { findFirst: (a: unknown) => Promise<unknown> };
  };
  const user = (await prisma.user.findFirst({
    where: { email: ctx.config.creatorEmail },
    select: { id: true, tenantId: true, role: true },
  })) as null | { id: string; tenantId: number | null; role: string };
  if (!user || !user.tenantId) {
    throw new Error(`Creator not found or no tenant: ${ctx.config.creatorEmail}`);
  }
  const { buildCookieHeader } = await import('../../../lib/auth');
  const cookie = await buildCookieHeader('creator', {
    creator: { id: user.id, role: user.role, tenantId: user.tenantId },
  });
  ctx.config.creatorCookie = cookie;
  ctx.config.tenantId = user.tenantId;
}
