/**
 * Commitments drivers — 출자 약정 상태 전이 + 49인 게이트.
 *
 * server action은 Next의 redirect를 호출하므로 probe에서는 Prisma로 동등 작업을
 * 수행하고 결과를 검증한다. status 머신: DRAFT → SIGNED → FUNDED (또는 CANCELLED).
 */
import { CommitmentStatus, FundStatus } from '@prisma/client';
import type { Driver } from '../../core/types';
import { resolveString, bigIntToNum } from '../../core/expr';
import { isOver49Limit, FORTY_NINE_HARD_LIMIT } from '../../../../src/lib/forty-nine/check';
import { prisma } from './lib';

export const createDraft: Driver<{
  fundSlug: string;
  lpEmail: string;
  amountKrw: number;
}> = async (ctx, p) => {
  const fundSlug = resolveString(ctx, p.fundSlug);
  const lpEmail = resolveString(ctx, p.lpEmail);
  const db = prisma();
  const fund = await db.fund.findUnique({
    where: { slug: fundSlug },
    select: { id: true, status: true, minCheck: true, maxCheck: true, gpId: true },
  });
  const lp = await db.user.findUnique({ where: { email: lpEmail }, select: { id: true } });
  if (!fund || !lp) throw new Error(`fund or lp not found: ${fundSlug} / ${lpEmail}`);

  const amount = BigInt(p.amountKrw);
  // 위자드와 동일한 게이트 검사
  const reasons: string[] = [];
  if (fund.status !== FundStatus.RAISING) reasons.push('not-raising');
  if (amount < fund.minCheck) reasons.push('below-min');
  if (fund.maxCheck && amount > fund.maxCheck) reasons.push('above-max');
  if (reasons.length > 0) {
    return { ok: false, reasons, commitmentId: null };
  }

  const c = await db.commitment.create({
    data: { fundId: fund.id, lpId: lp.id, amount, status: CommitmentStatus.DRAFT },
    select: { id: true, status: true },
  });
  ctx.log.info('createDraft', { id: c.id, lpId: lp.id, fundId: fund.id });
  return { ok: true, reasons: [], commitmentId: c.id, status: c.status };
};

/**
 * DRAFT → SIGNED. server action `markCommitmentSigned` 와 같은 unique where 조건
 * (id + lpId + status DRAFT)을 적용해 동시성·인가 동시 검증.
 */
export const markSigned: Driver<{ commitmentId: string; lpEmail: string }> = async (ctx, p) => {
  const commitmentId = resolveString(ctx, p.commitmentId);
  const lpEmail = resolveString(ctx, p.lpEmail);
  const db = prisma();
  const lp = await db.user.findUnique({ where: { email: lpEmail }, select: { id: true } });
  if (!lp) throw new Error(`lp not found: ${lpEmail}`);
  try {
    const u = await db.commitment.update({
      where: { id: commitmentId, lpId: lp.id, status: CommitmentStatus.DRAFT },
      data: { status: CommitmentStatus.SIGNED, signedAt: new Date() },
      select: { status: true, signedAt: true },
    });
    ctx.log.info('markSigned', { id: commitmentId, status: u.status });
    return { ok: true, status: u.status, signedAtPresent: u.signedAt !== null };
  } catch {
    return { ok: false, status: null, signedAtPresent: false };
  }
};

/**
 * SIGNED → FUNDED. fund.raisedAmount 가 amount 만큼 증가하는지도 함께 검증.
 */
export const markFunded: Driver<{ commitmentId: string; lpEmail: string }> = async (ctx, p) => {
  const commitmentId = resolveString(ctx, p.commitmentId);
  const lpEmail = resolveString(ctx, p.lpEmail);
  const db = prisma();
  const lp = await db.user.findUnique({ where: { email: lpEmail }, select: { id: true } });
  if (!lp) throw new Error(`lp not found: ${lpEmail}`);

  const result = await db.$transaction(async (tx) => {
    const u = await tx.commitment.update({
      where: { id: commitmentId, lpId: lp.id, status: CommitmentStatus.SIGNED },
      data: { status: CommitmentStatus.FUNDED, fundedAt: new Date() },
      select: { fundId: true, amount: true, status: true, fundedAt: true },
    });
    const updatedFund = await tx.fund.update({
      where: { id: u.fundId },
      data: { raisedAmount: { increment: u.amount } },
      select: { raisedAmount: true },
    });
    return { u, raisedAmount: bigIntToNum(updatedFund.raisedAmount) ?? 0 };
  });
  ctx.log.info('markFunded', { id: commitmentId, status: result.u.status });
  return {
    ok: true,
    status: result.u.status,
    fundedAtPresent: result.u.fundedAt !== null,
    raisedAmount: result.raisedAmount,
  };
};

export const check49Limit: Driver<{ gpEmail: string; prospectiveLpEmail: string }> = async (ctx, p) => {
  const gpEmail = resolveString(ctx, p.gpEmail);
  const lpEmail = resolveString(ctx, p.prospectiveLpEmail);
  const db = prisma();
  const [gp, lp] = await Promise.all([
    db.user.findUnique({ where: { email: gpEmail }, select: { id: true } }),
    db.user.findUnique({ where: { email: lpEmail }, select: { id: true } }),
  ]);
  if (!gp || !lp) throw new Error('gp or lp not found');
  const over = await isOver49Limit(gp.id, lp.id);
  return { over, hardLimit: FORTY_NINE_HARD_LIMIT };
};

export const drivers = {
  'create-draft': createDraft,
  'mark-signed': markSigned,
  'mark-funded': markFunded,
  'check-49-limit': check49Limit,
};
