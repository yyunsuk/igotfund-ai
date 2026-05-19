'use server';

// PRD v3 V3-9 — Secondary 실거래 흐름.
// OPEN → MATCHING(매수 의향) → APPROVED(GP 승인) → SETTLED(양도 체결)
// 양도 체결 시: 기존 commitment 취소 + 새 commitment(buyer) 생성 + 0.5%×2 수수료 기록.
import { revalidatePath } from 'next/cache';
import {
  Prisma,
  SecondaryListingStatus,
  CommitmentStatus,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  getCurrentLpId,
  getCurrentGpId,
} from '@/lib/current-user';
import { isOver49Limit, FORTY_NINE_HARD_LIMIT } from '@/lib/forty-nine/check';
import { TRANSFER_FEE_BPS } from './constants';

const LOCKUP_MS = 365 * 3 * 86_400_000;

export type ActionResult = { ok: true } | { ok: false; error: string };

// --- 매도자(LP) ----------------------------------------------------

export async function createListing(formData: FormData): Promise<ActionResult> {
  const lpId = await getCurrentLpId();
  if (!lpId) return { ok: false, error: 'LP 인증 필요.' };

  const commitmentId = String(formData.get('commitmentId') ?? '');
  const askStr = String(formData.get('askPrice') ?? '');
  const reason = String(formData.get('reason') ?? '').trim() || null;
  const askNum = Number(askStr.replace(/[^0-9]/g, ''));
  if (!commitmentId || !Number.isFinite(askNum) || askNum <= 0) {
    return { ok: false, error: '약정·희망가 입력을 확인하세요.' };
  }

  const commit = await prisma.commitment.findUnique({
    where: { id: commitmentId },
    select: {
      lpId: true,
      amount: true,
      fundedAt: true,
      status: true,
      fund: { select: { id: true } },
    },
  });
  if (!commit || commit.lpId !== lpId)
    return { ok: false, error: '본인 약정이 아닙니다.' };
  if (commit.status !== CommitmentStatus.FUNDED)
    return { ok: false, error: 'FUNDED 약정만 양도 가능합니다.' };
  if (!commit.fundedAt)
    return { ok: false, error: '입금일이 기록되지 않았습니다.' };

  // V3-9: 3년 lock 만료 검증.
  const lockExpire = commit.fundedAt.getTime() + LOCKUP_MS;
  if (Date.now() < lockExpire) {
    const daysLeft = Math.ceil((lockExpire - Date.now()) / 86_400_000);
    return { ok: false, error: `3년 lock 만료 ${daysLeft}일 남음 — 양도 불가.` };
  }

  // NAV at listing — 단순 추정 (V3-8 metrics 와 동일 로직)
  const yrs = Math.max(0, (Date.now() - commit.fundedAt.getTime()) / 31_557_600_000);
  const navAtListing = BigInt(
    Math.round(Number(commit.amount) * Math.min(2.0, 1 + 0.1 * yrs)),
  );

  try {
    await prisma.secondaryListing.create({
      data: {
        sellerId: lpId,
        commitmentId,
        askPrice: BigInt(askNum),
        navAtListing,
        reason,
        status: SecondaryListingStatus.OPEN,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { ok: false, error: '이미 등록된 매물입니다.' };
    }
    throw err;
  }
  revalidatePath('/investor/secondary');
  revalidatePath('/admin/secondary');
  return { ok: true };
}

export async function cancelListing(formData: FormData): Promise<ActionResult> {
  const lpId = await getCurrentLpId();
  if (!lpId) return { ok: false, error: 'LP 인증 필요.' };
  const id = String(formData.get('id') ?? '');
  if (!id) return { ok: false, error: '매물 id가 누락됐습니다.' };

  const listing = await prisma.secondaryListing.findUnique({
    where: { id },
    select: { sellerId: true, status: true },
  });
  if (!listing || listing.sellerId !== lpId) return { ok: false, error: '권한 없음.' };
  if (
    listing.status === SecondaryListingStatus.SETTLED ||
    listing.status === SecondaryListingStatus.APPROVED
  ) {
    return { ok: false, error: '체결·승인된 매물은 취소할 수 없습니다.' };
  }

  await prisma.secondaryListing.update({
    where: { id },
    data: { status: SecondaryListingStatus.CANCELLED },
  });
  revalidatePath('/investor/secondary');
  return { ok: true };
}

// --- 매수자(LP) ----------------------------------------------------

export async function proposeBuy(formData: FormData): Promise<ActionResult> {
  const buyerId = await getCurrentLpId();
  if (!buyerId) return { ok: false, error: 'LP 인증 필요.' };
  const id = String(formData.get('id') ?? '');
  if (!id) return { ok: false, error: '매물 id가 누락됐습니다.' };

  const listing = await prisma.secondaryListing.findUnique({
    where: { id },
    select: {
      sellerId: true,
      status: true,
      askPrice: true,
      commitmentId: true,
    },
  });
  if (!listing) return { ok: false, error: '매물을 찾을 수 없습니다.' };
  if (listing.sellerId === buyerId) return { ok: false, error: '본인 매물은 매수할 수 없습니다.' };
  if (listing.status !== SecondaryListingStatus.OPEN) {
    return { ok: false, error: '현재 상태에서는 매수 의향을 보낼 수 없습니다.' };
  }

  // V3-9: 매수자 K-AC 자격 검증.
  const buyer = await prisma.user.findUnique({
    where: { id: buyerId },
    select: { lpQualified: true },
  });
  if (!buyer?.lpQualified) {
    return { ok: false, error: 'K-AC 인증 LP만 양수 가능합니다.' };
  }

  await prisma.secondaryListing.update({
    where: { id },
    data: {
      buyerId,
      status: SecondaryListingStatus.MATCHING,
      proposedAt: new Date(),
      buyerCount: { increment: 1 },
    },
  });
  revalidatePath('/investor/secondary');
  revalidatePath('/admin/secondary');
  return { ok: true };
}

// --- GP(admin) ----------------------------------------------------

export async function approveTransfer(formData: FormData): Promise<ActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };
  const id = String(formData.get('id') ?? '');
  if (!id) return { ok: false, error: '매물 id가 누락됐습니다.' };

  const listing = await prisma.secondaryListing.findUnique({
    where: { id },
    select: {
      status: true,
      sellerId: true,
      buyerId: true,
      askPrice: true,
      commitmentId: true,
    },
  });
  if (!listing) return { ok: false, error: '매물을 찾을 수 없습니다.' };
  if (listing.status !== SecondaryListingStatus.MATCHING) {
    return { ok: false, error: '매칭 상태가 아닙니다.' };
  }
  if (!listing.buyerId) return { ok: false, error: '매수자가 없습니다.' };

  const commit = await prisma.commitment.findUnique({
    where: { id: listing.commitmentId },
    select: { fundId: true, fund: { select: { gpId: true } } },
  });
  if (!commit) return { ok: false, error: '원 약정을 찾을 수 없습니다.' };
  if (commit.fund.gpId !== gpId) return { ok: false, error: '본인 펀드만 승인 가능합니다.' };

  // V3-9: 49인 한도 재검증 (매수자가 신규 LP라면 카운트 증가).
  if (await isOver49Limit(gpId, listing.buyerId)) {
    return {
      ok: false,
      error: `자본시장법 ${FORTY_NINE_HARD_LIMIT}인 한도 초과 — 매수자 추가 시 위반.`,
    };
  }

  await prisma.secondaryListing.update({
    where: { id },
    data: {
      status: SecondaryListingStatus.APPROVED,
      approvedAt: new Date(),
      approvedBy: gpId,
    },
  });
  revalidatePath('/investor/secondary');
  revalidatePath('/admin/secondary');
  return { ok: true };
}

export async function rejectTransfer(formData: FormData): Promise<ActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };
  const id = String(formData.get('id') ?? '');
  const reason = String(formData.get('reason') ?? '').trim();
  if (!id) return { ok: false, error: '매물 id가 누락됐습니다.' };
  if (!reason) return { ok: false, error: '반려 사유를 입력하세요.' };

  const sub = await prisma.secondaryListing.findUnique({ where: { id } });
  if (!sub) return { ok: false, error: '매물을 찾을 수 없습니다.' };
  const commit = await prisma.commitment.findUnique({
    where: { id: sub.commitmentId },
    select: { fund: { select: { gpId: true } } },
  });
  if (!commit) return { ok: false, error: '원 약정 없음.' };
  if (commit.fund.gpId !== gpId) return { ok: false, error: '권한 없음.' };

  await prisma.secondaryListing.update({
    where: { id },
    data: {
      status: SecondaryListingStatus.CANCELLED,
      rejectReason: reason,
    },
  });
  revalidatePath('/investor/secondary');
  revalidatePath('/admin/secondary');
  return { ok: true };
}

// 양도 체결 — APPROVED 매물의 ownership을 buyer로 이전 + 수수료 기록.
export async function settleTransfer(formData: FormData): Promise<ActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };
  const id = String(formData.get('id') ?? '');
  if (!id) return { ok: false, error: '매물 id가 누락됐습니다.' };

  const listing = await prisma.secondaryListing.findUnique({
    where: { id },
    select: {
      status: true,
      sellerId: true,
      buyerId: true,
      askPrice: true,
      commitmentId: true,
    },
  });
  if (!listing) return { ok: false, error: '매물을 찾을 수 없습니다.' };
  if (listing.status !== SecondaryListingStatus.APPROVED) {
    return { ok: false, error: 'APPROVED 상태에서만 체결 가능합니다.' };
  }
  if (!listing.buyerId) return { ok: false, error: '매수자가 없습니다.' };

  const oldCommit = await prisma.commitment.findUnique({
    where: { id: listing.commitmentId },
    select: { fundId: true, amount: true, fund: { select: { gpId: true } } },
  });
  if (!oldCommit) return { ok: false, error: '원 약정 없음.' };
  if (oldCommit.fund.gpId !== gpId) return { ok: false, error: '권한 없음.' };

  // 매수자가 이미 같은 펀드에 commitment를 가지고 있으면 amount 증가, 없으면 신규 생성.
  const existingBuyerCommit = await prisma.commitment.findUnique({
    where: { fundId_lpId: { fundId: oldCommit.fundId, lpId: listing.buyerId } },
    select: { id: true, amount: true },
  });

  const sellerFee =
    (listing.askPrice * BigInt(TRANSFER_FEE_BPS)) / BigInt(10_000);
  const buyerFee = (listing.askPrice * BigInt(TRANSFER_FEE_BPS)) / BigInt(10_000);

  await prisma.$transaction(async (tx) => {
    // 1) 기존 commitment 취소
    await tx.commitment.update({
      where: { id: listing.commitmentId },
      data: { status: CommitmentStatus.CANCELLED },
    });

    let newCommitmentId: string;
    if (existingBuyerCommit) {
      // 합산
      const merged = await tx.commitment.update({
        where: { id: existingBuyerCommit.id },
        data: { amount: existingBuyerCommit.amount + oldCommit.amount },
        select: { id: true },
      });
      newCommitmentId = merged.id;
    } else {
      const created = await tx.commitment.create({
        data: {
          fundId: oldCommit.fundId,
          lpId: listing.buyerId!,
          amount: oldCommit.amount,
          status: CommitmentStatus.FUNDED,
          signedAt: new Date(),
          fundedAt: new Date(),
        },
        select: { id: true },
      });
      newCommitmentId = created.id;
    }

    // 2) Listing 종결
    await tx.secondaryListing.update({
      where: { id },
      data: {
        status: SecondaryListingStatus.SETTLED,
        settledAt: new Date(),
        newCommitmentId,
        sellerFeeKrw: sellerFee,
        buyerFeeKrw: buyerFee,
      },
    });
  });

  revalidatePath('/investor/secondary');
  revalidatePath('/admin/secondary');
  revalidatePath('/investor/portfolio');
  return { ok: true };
}

// 매물 일람 — 다른 LP가 양수 의향 보낼 수 있는 OPEN 목록.
export async function getOpenListings() {
  return prisma.secondaryListing.findMany({
    where: { status: SecondaryListingStatus.OPEN },
    orderBy: { createdAt: 'desc' },
  });
}

// 매물 일람 — MATCHING(승인 대기) 목록 (GP/Admin 화면용).
export async function getMatchingListings() {
  return prisma.secondaryListing.findMany({
    where: {
      status: { in: [SecondaryListingStatus.MATCHING, SecondaryListingStatus.APPROVED] },
    },
    orderBy: { proposedAt: 'asc' },
  });
}

// 호환용 — 구 path에서 부르던 requestMatch 는 proposeBuy로 위임.
export async function requestMatch(formData: FormData): Promise<ActionResult> {
  return proposeBuy(formData);
}
