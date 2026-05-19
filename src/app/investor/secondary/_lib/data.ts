// investor/secondary — 보유 commitment의 lock-up 상태 + SecondaryListing.
import { prisma } from '@/lib/prisma';
import { CommitmentStatus, SecondaryListingStatus, UserRole } from '@prisma/client';
import { getCurrentLpId } from '@/lib/current-user';

const LOCKUP_DAYS = 365 * 3;

export type LockupStatus = 'LOCKED' | 'NEAR_END' | 'AVAILABLE';

export interface HoldingRow {
  commitmentId: string;
  fundName: string;
  fundSlug: string;
  amount: bigint;
  fundedAt: Date;
  lockupEndsAt: Date;
  estimatedNav: bigint;
  multiplier: number;
  status: LockupStatus;
  daysUntilEnd: number;
  existingListing: {
    id: string;
    status: SecondaryListingStatus;
    askPrice: bigint;
    buyerCount: number;
  } | null;
}

export interface BuyerCandidate {
  id: string;
  alias: string;
  kac: boolean;
  fitScore: number;
}

function anonymize(id: string): string {
  // deterministic 4자 hash
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return `LP-${Math.abs(h).toString(36).slice(0, 4).toUpperCase()}`;
}

function classifyLockup(daysUntil: number): LockupStatus {
  if (daysUntil <= 0) return 'AVAILABLE';
  if (daysUntil <= 90) return 'NEAR_END';
  return 'LOCKED';
}

function pseudoMultiplier(commitmentId: string): number {
  // commitmentId 기반 deterministic 1.05~2.50x (NAV stub — 새로고침마다 안정).
  // 실제 NAV는 GP가 분기마다 평가공시.
  let h = 0;
  for (let i = 0; i < commitmentId.length; i++) {
    h = (h * 131 + commitmentId.charCodeAt(i)) | 0;
  }
  const ratio = (Math.abs(h) % 146) / 100; // 0.00 ~ 1.45
  return Number((1.05 + ratio).toFixed(2));
}

export interface OpenListingRow {
  id: string;
  sellerAlias: string;
  fundName: string;
  fundSlug: string;
  askPrice: bigint;
  navAtListing: bigint | null;
  reason: string | null;
  proposedAt: Date | null;
  buyerIsMe: boolean;
  status: SecondaryListingStatus;
}

export async function getSecondaryData() {
  const lpId = await getCurrentLpId();
  if (!lpId) return null;
  const lp = await prisma.user.findUnique({
    where: { id: lpId },
    select: {
      id: true,
      lpQualified: true,
      commitments: {
        where: { status: CommitmentStatus.FUNDED },
        select: {
          id: true,
          amount: true,
          fundedAt: true,
          fund: { select: { name: true, slug: true } },
        },
      },
    },
  });
  if (!lp) return null;

  const today = new Date();
  const myListings = await prisma.secondaryListing.findMany({
    where: { sellerId: lp.id },
  });

  // V3-9: 다른 LP가 등록한 OPEN/MATCHING 매물 — 양수 가능 후보.
  const otherOpenListings = await prisma.secondaryListing.findMany({
    where: {
      sellerId: { not: lp.id },
      status: { in: [SecondaryListingStatus.OPEN, SecondaryListingStatus.MATCHING] },
    },
    select: {
      id: true,
      sellerId: true,
      askPrice: true,
      navAtListing: true,
      reason: true,
      proposedAt: true,
      status: true,
      buyerId: true,
      commitmentId: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  // commitment 별 fund 정보 조회
  const commitIds = otherOpenListings.map((l) => l.commitmentId);
  const commits = commitIds.length
    ? await prisma.commitment.findMany({
        where: { id: { in: commitIds } },
        select: { id: true, fund: { select: { name: true, slug: true } } },
      })
    : [];
  const commitMap = new Map(commits.map((c) => [c.id, c.fund]));

  const openListings: OpenListingRow[] = otherOpenListings.map((l) => ({
    id: l.id,
    sellerAlias: anonymize(l.sellerId),
    fundName: commitMap.get(l.commitmentId)?.name ?? '(unknown)',
    fundSlug: commitMap.get(l.commitmentId)?.slug ?? '',
    askPrice: l.askPrice,
    navAtListing: l.navAtListing,
    reason: l.reason,
    proposedAt: l.proposedAt,
    buyerIsMe: l.buyerId === lp.id,
    status: l.status,
  }));

  const holdings: HoldingRow[] = lp.commitments
    .filter((c) => c.fundedAt !== null)
    .map((c) => {
      const fundedAt = c.fundedAt!;
      const lockupEndsAt = new Date(fundedAt.getTime() + LOCKUP_DAYS * 86_400_000);
      const daysUntilEnd = Math.ceil(
        (lockupEndsAt.getTime() - today.getTime()) / 86_400_000,
      );
      const status = classifyLockup(daysUntilEnd);
      const multiplier = pseudoMultiplier(c.id);
      const estimatedNav = BigInt(
        Math.round(Number(c.amount) * multiplier),
      );
      const listing = myListings.find((l) => l.commitmentId === c.id) ?? null;
      return {
        commitmentId: c.id,
        fundName: c.fund.name,
        fundSlug: c.fund.slug,
        amount: c.amount,
        fundedAt,
        lockupEndsAt,
        estimatedNav,
        multiplier,
        status,
        daysUntilEnd,
        existingListing: listing
          ? {
              id: listing.id,
              status: listing.status,
              askPrice: listing.askPrice,
              buyerCount: listing.buyerCount,
            }
          : null,
      };
    });

  // 매수자 후보 — 다른 K-AC LP를 anonymize
  const otherLps = await prisma.user.findMany({
    where: {
      role: UserRole.LP,
      lpQualified: true,
      id: { not: lp.id },
    },
    select: { id: true, lpTaxRate: true },
    take: 3,
  });
  const buyers: BuyerCandidate[] = otherLps.map((b, i) => ({
    id: b.id,
    alias: anonymize(b.id),
    kac: true,
    fitScore: 92 - i * 14, // deterministic descending
  }));

  return { lpId: lp.id, lpQualified: lp.lpQualified, holdings, buyers, openListings };
}
