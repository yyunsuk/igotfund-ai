/**
 * fund-formation seeders — GP fixture + cleanup of probe-marked rows.
 */
import type { Seeder } from '../../core/types';
import { userFixture } from '../../core/fixtures';
import { prisma, PROBE_MARKER } from './lib';

export const gpFixture: Seeder<{ email?: string }> = (ctx, p) =>
  userFixture(ctx.log, {
    email: p?.email ?? 'probe-gp@igotfund.local',
    name: 'Probe GP',
    role: 'GP',
    extra: { gpKacVerified: true, gpScenario: 'S6_FOUNDER_GP' },
    logPrefix: 'gp-fixture',
  });

/**
 * Cleanup all probe-marked rows. Safe to run before/after — it only touches
 * names starting with PROBE_MARKER.
 */
export const cleanupProbeFunds: Seeder = async (ctx) => {
  const db = prisma();
  const funds = await db.fund.findMany({
    where: { name: { startsWith: PROBE_MARKER } },
    select: { id: true, name: true },
  });
  const ids = funds.map((f) => f.id);
  if (ids.length === 0) {
    ctx.log.info('cleanup-probe-funds', { funds: 0 });
    return { deleted: 0 };
  }
  // FK chain: KvicSubmission -> Fund(cascade), LegalAuditLog -> LegalDocument(cascade).
  // LegalDocument has no FK to Fund (fundName string only), so delete those by fundName.
  const names = funds.map((f) => f.name);
  const docs = await db.legalDocument.findMany({
    where: { fundName: { in: names } },
    select: { id: true },
  });
  if (docs.length > 0) {
    await db.legalAuditLog.deleteMany({ where: { docId: { in: docs.map((d) => d.id) } } });
    await db.legalDocument.deleteMany({ where: { id: { in: docs.map((d) => d.id) } } });
  }
  await db.kvicSubmission.deleteMany({ where: { fundId: { in: ids } } });
  await db.fund.deleteMany({ where: { id: { in: ids } } });
  ctx.log.info('cleanup-probe-funds', { funds: ids.length, docs: docs.length });
  return { deleted: ids.length };
};

export const seeders = {
  'gp-fixture': gpFixture,
  'cleanup-probe-funds': cleanupProbeFunds,
};
