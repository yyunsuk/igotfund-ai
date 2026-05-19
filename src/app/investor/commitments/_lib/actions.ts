'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';
import { isOver49Limit, notifyIfThresholdHit } from '@/lib/forty-nine/check';

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function notFoundResult(reason: string): ActionResult {
  return { ok: false, error: reason };
}

export async function markCommitmentSigned(commitmentId: string): Promise<ActionResult> {
  const lpId = await getCurrentLpId();
  if (!lpId) return { ok: false, error: 'LP 인증이 필요합니다.' };
  try {
    const updated = await prisma.commitment.update({
      where: { id: commitmentId, lpId, status: 'DRAFT' },
      data: { status: 'SIGNED', signedAt: new Date() },
      select: { fund: { select: { gpId: true } } },
    });
    await notifyIfThresholdHit(updated.fund.gpId);
    revalidatePath('/investor/commitments');
    return { ok: true };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return notFoundResult('DRAFT 상태가 아니거나 권한이 없습니다.');
    }
    throw err;
  }
}

export async function markCommitmentFunded(commitmentId: string): Promise<ActionResult> {
  const lpId = await getCurrentLpId();
  if (!lpId) return { ok: false, error: 'LP 인증이 필요합니다.' };
  try {
    const gpId = await prisma.$transaction(async (tx) => {
      const updated = await tx.commitment.update({
        where: { id: commitmentId, lpId, status: 'SIGNED' },
        data: { status: 'FUNDED', fundedAt: new Date() },
        select: { fundId: true, amount: true, fund: { select: { gpId: true } } },
      });
      await tx.fund.update({
        where: { id: updated.fundId },
        data: { raisedAmount: { increment: updated.amount } },
      });
      return updated.fund.gpId;
    });
    await notifyIfThresholdHit(gpId);
    revalidatePath('/investor/commitments');
    return { ok: true };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return notFoundResult('SIGNED 상태가 아니거나 권한이 없습니다.');
    }
    throw err;
  }
}

export async function cancelCommitment(commitmentId: string): Promise<ActionResult> {
  const lpId = await getCurrentLpId();
  if (!lpId) return { ok: false, error: 'LP 인증이 필요합니다.' };
  try {
    await prisma.commitment.update({
      where: { id: commitmentId, lpId, status: 'DRAFT' },
      data: { status: 'CANCELLED' },
    });
    revalidatePath('/investor/commitments');
    return { ok: true };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return notFoundResult('DRAFT 상태가 아니거나 권한이 없습니다.');
    }
    throw err;
  }
}

export async function signFromForm(formData: FormData): Promise<void> {
  const id = String(formData.get('commitmentId') ?? '');
  if (id) await markCommitmentSigned(id);
}

export async function fundFromForm(formData: FormData): Promise<void> {
  const id = String(formData.get('commitmentId') ?? '');
  if (id) await markCommitmentFunded(id);
}

export async function cancelFromForm(formData: FormData): Promise<void> {
  const id = String(formData.get('commitmentId') ?? '');
  if (id) await cancelCommitment(id);
}

export async function createDraftCommitment(formData: FormData): Promise<void> {
  const lpId = await getCurrentLpId();
  if (!lpId) {
    redirect('/investor/commitments?err=lp');
  }
  const fundSlug = String(formData.get('fundSlug') ?? '');
  const amountStr = String(formData.get('amount') ?? '');
  const amountNum = Number(amountStr.replace(/[^0-9]/g, ''));
  if (!fundSlug || !Number.isFinite(amountNum) || amountNum <= 0) {
    redirect('/investor/commitments?err=invalid');
  }
  const fund = await prisma.fund.findUnique({
    where: { slug: fundSlug },
    select: { id: true, minCheck: true, maxCheck: true, status: true, slug: true, gpId: true },
  });
  if (!fund) redirect('/investor/commitments?err=fund');
  // P1-1 — RAISING + PLAN_APPROVED 모두 LP 약정 가능 (등록 전이라도 모집은 합법).
  if (fund && fund.status !== 'RAISING' && fund.status !== 'PLAN_APPROVED') {
    redirect(`/investor/commitments?err=closed&fund=${fund.slug}`);
  }
  if (fund && (await isOver49Limit(fund.gpId, lpId))) {
    redirect(`/investor/commitments?err=limit49&fund=${fund.slug}`);
  }
  const amount = BigInt(amountNum);
  if (fund && amount < fund.minCheck) {
    redirect(`/investor/commitments?err=min&fund=${fund.slug}`);
  }
  if (fund && fund.maxCheck && amount > fund.maxCheck) {
    redirect(`/investor/commitments?err=max&fund=${fund.slug}`);
  }

  try {
    await prisma.commitment.create({
      data: {
        fundId: fund!.id,
        lpId: lpId!,
        amount,
        status: 'DRAFT',
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      redirect(`/investor/commitments?err=dup&fund=${fund!.slug}`);
    }
    throw err;
  }

  revalidatePath('/investor/commitments');
  redirect('/investor/commitments');
}
