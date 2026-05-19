/**
 * Commitments seeders — GP + LP n명 + RAISING fund fixture, 그리고 통합 cleanup.
 */
import { CommitmentStatus, FundStatus, FundTrack } from '@prisma/client';
import type { Seeder } from '../../core/types';
import { userFixture } from '../../core/fixtures';
import { FORTY_NINE_HARD_LIMIT } from '../../../../src/lib/forty-nine/check';
import {
  prisma,
  PROBE_COMMIT_GP_EMAIL,
  PROBE_COMMIT_LP_EMAIL_PREFIX,
  PROBE_COMMIT_MARKER,
} from './lib';

export const commitGpFixture: Seeder = (ctx) =>
  userFixture(ctx.log, {
    email: PROBE_COMMIT_GP_EMAIL,
    name: 'Probe Commit GP',
    role: 'GP',
    logPrefix: 'commit-gp-fixture',
  });

/**
 * LP n명을 batch-create. N개 sequential findUnique → 2-query batch로 변경.
 */
export const commitLpFixtures: Seeder<{ count: number }> = async (ctx, p) => {
  const db = prisma();
  const count = p?.count ?? 3;
  const emails = Array.from(
    { length: count },
    (_, i) => `${PROBE_COMMIT_LP_EMAIL_PREFIX}${i}@igotfund.local`,
  );

  const existing = await db.user.findMany({
    where: { email: { in: emails } },
    select: { id: true, email: true },
  });
  const byEmail = new Map(existing.map((u) => [u.email, u]));
  const missing = emails
    .map((email, idx) => ({ email, idx }))
    .filter(({ email }) => !byEmail.has(email));

  if (missing.length > 0) {
    await db.user.createMany({
      data: missing.map(({ email, idx }) => ({ email, name: `Probe LP ${idx}`, role: 'LP' as const })),
    });
    const created = await db.user.findMany({
      where: { email: { in: missing.map((m) => m.email) } },
      select: { id: true, email: true },
    });
    for (const u of created) byEmail.set(u.email, u);
  }
  const lps = emails.map((e) => byEmail.get(e)!);
  ctx.log.info('commit-lp-fixtures', { count: lps.length });
  return { lps };
};

/**
 * RAISING 상태 fund 1개. 동일 slug면 재사용.
 */
export const raisingFundFixture: Seeder = async (ctx) => {
  const db = prisma();
  const name = `${PROBE_COMMIT_MARKER}-fund`;
  const slug = `${PROBE_COMMIT_MARKER}-fund-slug`;
  const gp = await db.user.findUnique({
    where: { email: PROBE_COMMIT_GP_EMAIL },
    select: { id: true },
  });
  if (!gp) throw new Error('commit-gp-fixture가 먼저 실행되어야 합니다.');

  const existing = await db.fund.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true },
  });
  if (existing) {
    ctx.log.info('raising-fund-fixture (reuse)', existing);
    return existing;
  }
  const fund = await db.fund.create({
    data: {
      name,
      slug,
      domain: 'AI Agent',
      thesis: `${PROBE_COMMIT_MARKER} thesis`,
      track: FundTrack.A_BLIND_POOL,
      status: FundStatus.RAISING,
      targetSize: 2_000_000_000n,
      raisedAmount: 0n,
      minCheck: 50_000_000n,
      maxCheck: 300_000_000n,
      targetCloseAt: new Date(Date.now() + 28 * 24 * 3600_000),
      durationMonths: 48,
      maxLps: FORTY_NINE_HARD_LIMIT,
      rbiCapMultiple: 1.5,
      gpId: gp.id,
    },
    select: { id: true, name: true, slug: true },
  });
  ctx.log.info('raising-fund-fixture (created)', fund);
  return fund;
};

/**
 * Probe Marker 들어간 commitment·fund·user를 전부 삭제.
 * commitment/distribution은 fundId/lpId relation filter로 직접 deleteMany — id 사전 fetch 불필요.
 */
export const cleanupCommitments: Seeder = async (ctx) => {
  const db = prisma();
  const [funds, lps] = await Promise.all([
    db.fund.findMany({
      where: { name: { startsWith: PROBE_COMMIT_MARKER } },
      select: { id: true },
    }),
    db.user.findMany({
      where: { email: { startsWith: PROBE_COMMIT_LP_EMAIL_PREFIX } },
      select: { id: true },
    }),
  ]);
  const fundIds = funds.map((f) => f.id);
  const lpIds = lps.map((u) => u.id);
  if (fundIds.length === 0 && lpIds.length === 0) {
    ctx.log.info('cleanup-commitments', { funds: 0, lps: 0 });
    return { deleted: 0 };
  }

  const commitmentFilter = { OR: [{ fundId: { in: fundIds } }, { lpId: { in: lpIds } }] };
  // FK chain: Distribution -> Commitment -> Fund. 같은 commitment-filter로 distribution 먼저.
  const distDel = await db.distribution.deleteMany({
    where: { commitment: commitmentFilter },
  });
  const commitDel = await db.commitment.deleteMany({ where: commitmentFilter });
  await db.fund.deleteMany({ where: { id: { in: fundIds } } });

  ctx.log.info('cleanup-commitments', {
    funds: fundIds.length,
    lps: lpIds.length,
    commits: commitDel.count,
    dists: distDel.count,
  });
  return { deleted: fundIds.length };
};

export const seeders = {
  'commit-gp-fixture': commitGpFixture,
  'commit-lp-fixtures': commitLpFixtures,
  'raising-fund-fixture': raisingFundFixture,
  'cleanup-commitments': cleanupCommitments,
};
