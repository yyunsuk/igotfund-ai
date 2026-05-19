// investor/community — FundChannel + DomainReport + CommunityEvent + GpReview 실 DB.
import { prisma } from '@/lib/prisma';
import { CommunityEventKind } from '@prisma/client';
import { getCurrentLpId } from '@/lib/current-user';

export const KIND_PILL: Record<
  CommunityEventKind,
  { tone: 'gp' | 'lavender' | 'amber'; label: string }
> = {
  DINNER: { tone: 'gp', label: 'Dinner' },
  DEMO_DAY: { tone: 'amber', label: 'Demo Day' },
  ROUNDTABLE: { tone: 'lavender', label: 'Roundtable' },
  WEBINAR: { tone: 'lavender', label: 'Webinar' },
};

export async function getCommunityData() {
  const lpId = await getCurrentLpId();
  if (!lpId) return null;

  // FundChannel은 fundId만 가지고 별도 Fund relation 없음 → 수동 JOIN 1회
  const [channels, reports, events, reviews, myRsvps] = await Promise.all([
    prisma.fundChannel.findMany({ orderBy: { lastMessageAt: 'desc' } }),
    prisma.domainReport.findMany({ orderBy: { publishedAt: 'desc' }, take: 6 }),
    prisma.communityEvent.findMany({
      where: { startsAt: { gte: new Date() } },
      orderBy: { startsAt: 'asc' },
      take: 6,
    }),
    prisma.gpReview.findMany({ orderBy: { createdAt: 'desc' }, take: 6 }),
    prisma.eventRsvp.findMany({ where: { userId: lpId }, select: { eventId: true } }),
  ]);
  const funds = channels.length
    ? await prisma.fund.findMany({
        where: { id: { in: channels.map((c) => c.fundId) } },
        select: { id: true, slug: true },
      })
    : [];
  const slugByFund = new Map(funds.map((f) => [f.id, f.slug]));

  let totalUnread = 0;
  const channelsWithSlug = channels.map((c) => {
    totalUnread += c.unreadCount;
    return { ...c, fundSlug: slugByFund.get(c.fundId) ?? '' };
  });
  const rsvpSet = new Set(myRsvps.map((r) => r.eventId));

  return { lpId, channels: channelsWithSlug, reports, events, reviews, rsvpSet, totalUnread };
}
