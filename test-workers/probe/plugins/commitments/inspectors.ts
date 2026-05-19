/**
 * Commitments inspectors — read-only DB probes.
 */
import type { Inspector } from '../../core/types';
import { resolveString, bigIntToNum } from '../../core/expr';
import { prisma } from './lib';

export const getCommitment: Inspector<{ commitmentId: string }> = async (ctx, p) => {
  const id = resolveString(ctx, p.commitmentId);
  const db = prisma();
  const c = await db.commitment.findUnique({
    where: { id },
    select: { id: true, status: true, amount: true, signedAt: true, fundedAt: true },
  });
  if (!c) return { exists: false };
  return {
    exists: true,
    status: c.status,
    amount: bigIntToNum(c.amount) ?? 0,
    signedAtPresent: c.signedAt !== null,
    fundedAtPresent: c.fundedAt !== null,
  };
};

export const getFundRaisedAmount: Inspector<{ fundSlug: string }> = async (ctx, p) => {
  const slug = resolveString(ctx, p.fundSlug);
  const db = prisma();
  const f = await db.fund.findUnique({ where: { slug }, select: { raisedAmount: true } });
  if (!f) return { exists: false, raised: 0 };
  return { exists: true, raised: bigIntToNum(f.raisedAmount) ?? 0 };
};

export const inspectors = {
  'get-commitment': getCommitment,
  'get-fund-raised-amount': getFundRaisedAmount,
};
