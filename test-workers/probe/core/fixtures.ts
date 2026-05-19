/**
 * Shared probe fixture builders — DB seeding patterns reused by multiple plugins.
 *
 * 모든 fixture는 idempotent (이미 존재하면 재사용). probe 시나리오의 setup/cleanup
 * 페어가 부분 실행되더라도 안전하게 다시 부를 수 있어야 한다.
 */
import type { Prisma, UserRole } from '@prisma/client';
import type { ProbeLogger } from './types';
import { prisma } from './prisma';

export interface UserFixtureOptions {
  email: string;
  name: string;
  role: UserRole;
  /** GP fixture에서 gpScenario / gpKacVerified 등을 추가하고 싶을 때. */
  extra?: Omit<Prisma.UserUncheckedCreateInput, 'email' | 'name' | 'role'>;
  /** 로깅 prefix — 'gp-fixture', 'lp-fixture', 'admin-fixture' 등. */
  logPrefix?: string;
}

export interface UserFixtureResult {
  id: string;
  email: string;
}

/**
 * email로 find-or-create. 4개 플러그인이 동일 패턴을 직접 짜고 있었음 — 한 곳으로.
 */
export async function userFixture(
  log: ProbeLogger,
  o: UserFixtureOptions,
): Promise<UserFixtureResult> {
  const db = prisma();
  const tag = o.logPrefix ?? `${o.role.toLowerCase()}-fixture`;
  const existing = await db.user.findUnique({
    where: { email: o.email },
    select: { id: true, email: true },
  });
  if (existing) {
    log.info(`${tag} (reuse)`, existing);
    return existing;
  }
  const user = await db.user.create({
    data: { email: o.email, name: o.name, role: o.role, ...o.extra },
    select: { id: true, email: true },
  });
  log.info(`${tag} (created)`, user);
  return user;
}
