/**
 * K-AC seeders — LP/ADMIN fixture + cleanup.
 */
import type { Seeder } from '../../core/types';
import { userFixture } from '../../core/fixtures';
import { prisma, PROBE_LP_EMAIL, PROBE_ADMIN_EMAIL, PROBE_KAC_MARKER } from './lib';

export const lpFixture: Seeder<{ email?: string }> = (ctx, p) =>
  userFixture(ctx.log, {
    email: p?.email ?? PROBE_LP_EMAIL,
    name: 'Probe LP',
    role: 'LP',
    logPrefix: 'lp-fixture',
  });

export const adminFixture: Seeder<{ email?: string }> = (ctx, p) =>
  userFixture(ctx.log, {
    email: p?.email ?? PROBE_ADMIN_EMAIL,
    name: 'Probe Admin',
    role: 'ADMIN',
    logPrefix: 'admin-fixture',
  });

/**
 * cleanup — probe LP/ADMIN의 K-AC application과 그들이 받은 검토 inbox 메시지 삭제.
 * 다른 LP나 다른 시나리오의 row는 절대 건드리지 않도록 email로 한정.
 */
export const cleanupProbeKAc: Seeder = async (ctx) => {
  const db = prisma();
  const probes = await db.user.findMany({
    where: { email: { in: [PROBE_LP_EMAIL, PROBE_ADMIN_EMAIL] } },
    select: { id: true },
  });
  const ids = probes.map((u) => u.id);
  if (ids.length === 0) {
    ctx.log.info('cleanup-probe-kac', { kac: 0, inbox: 0 });
    return { deleted: 0 };
  }
  const [kacDel, inboxDel] = await Promise.all([
    db.kAcApplication.deleteMany({ where: { applicantId: { in: ids } } }),
    db.inboxMessage.deleteMany({
      where: {
        OR: [{ recipientId: { in: ids } }, { preview: { contains: PROBE_KAC_MARKER } }],
      },
    }),
  ]);
  ctx.log.info('cleanup-probe-kac', { kac: kacDel.count, inbox: inboxDel.count });
  return { kacDeleted: kacDel.count, inboxDeleted: inboxDel.count };
};

export const seeders = {
  'lp-fixture': lpFixture,
  'admin-fixture': adminFixture,
  'cleanup-probe-kac': cleanupProbeKAc,
};
