// LP 인박스 — InboxMessage 모델 기반.
import { prisma } from '@/lib/prisma';
import { InboxKind } from '@prisma/client';
import { getCurrentLpId } from '@/lib/current-user';

export type InboxFilter = 'ALL' | InboxKind;

export function isInboxKind(value: string | undefined): value is InboxKind {
  return !!value && value in InboxKind;
}

export async function getInbox(filter: InboxFilter = 'ALL') {
  const lpId = await getCurrentLpId();
  if (!lpId) return null;

  const where = {
    recipientId: lpId,
    ...(filter !== 'ALL' ? { kind: filter } : {}),
  };

  const [items, unreadGroups] = await Promise.all([
    prisma.inboxMessage.findMany({
      where,
      orderBy: [{ pinned: 'desc' }, { receivedAt: 'desc' }],
    }),
    prisma.inboxMessage.groupBy({
      by: ['kind'],
      where: { recipientId: lpId, unread: true },
      _count: { _all: true },
    }),
  ]);

  const unreadByKind: Record<InboxKind, number> = {
    GP_MSG: 0,
    IR: 0,
    DIST: 0,
    TRY: 0,
    SYSTEM: 0,
  };
  let unreadCount = 0;
  for (const g of unreadGroups) {
    unreadByKind[g.kind] = g._count._all;
    unreadCount += g._count._all;
  }

  return { lpId, items, unreadCount, unreadByKind };
}
