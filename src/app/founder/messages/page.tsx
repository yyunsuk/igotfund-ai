import { EmptyShell } from '@/components/shell/empty-shell';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';
import { DmPage } from '@/app/_shared/dm/dm-page';
import { SCENARIO_SHORT } from '@/lib/labels';

export const dynamic = 'force-dynamic';

export default async function FounderMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ gp?: string }>;
}) {
  const founderId = await getCurrentFounderId();
  if (!founderId) {
    return (
      <EmptyShell
        workspace="founder"
        breadcrumbs={['founder', 'GP 채널']}
        message="창업가 계정으로 로그인이 필요합니다."
      />
    );
  }
  const sp = await searchParams;

  const channelRecords = await prisma.dmChannel.findMany({
    where: { founderId },
    orderBy: { lastMessageAt: 'desc' },
    include: {
      gp: { select: { id: true, name: true, gpScenario: true } },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true, body: true, createdAt: true, senderId: true, readAt: true },
      },
      _count: {
        select: {
          messages: { where: { senderId: { not: founderId }, readAt: null } },
        },
      },
    },
  });

  const channels = channelRecords.map((c) => ({
    id: c.id,
    counterpartId: c.gp.id,
    counterpartName: c.gp.name,
    counterpartLabel: c.gp.gpScenario ? SCENARIO_SHORT[c.gp.gpScenario] : null,
    unreadCount: c._count.messages,
    lastMessageBody: c.messages[0]?.body ?? null,
    lastMessageAt: c.lastMessageAt,
  }));

  const selectedCounterpartId = sp.gp ?? channels[0]?.counterpartId ?? null;
  const selectedChannel = channels.find((c) => c.counterpartId === selectedCounterpartId) ?? null;
  const selectedMessages = selectedChannel
    ? await prisma.dmMessage.findMany({
        where: { channelId: selectedChannel.id },
        orderBy: { createdAt: 'asc' },
        select: { id: true, senderId: true, body: true, createdAt: true, readAt: true },
      })
    : [];

  const totalUnread = channels.reduce((s, c) => s + c.unreadCount, 0);

  return (
    <DmPage
      workspace="founder"
      breadcrumbs={['founder', 'GP 채널']}
      memoNote="GP 1:1 채널 — LP는 진입 불가"
      heading="GP 메시지"
      description="Lead GP 1명 + co-GP 최대 2명까지의 채널. LP는 절대 본 채널에 참여할 수 없으며, 모든 미팅·Q&A 요청은 GP가 필터합니다."
      totalUnread={totalUnread}
      channels={channels}
      selectedChannelId={selectedChannel?.id ?? null}
      selectedMessages={selectedMessages}
      viewerId={founderId}
      counterpartLinkPrefix="/founder/messages"
      counterpartQueryKey="gp"
      emptyChannelsHint="매물 등재 후 GP 매칭이 진행되면 자동으로 채널이 생성됩니다."
      emptyThreadHint="채널을 선택해 주세요."
      threadEmptyHint="아직 메시지가 없습니다. 먼저 인사를 건네 보세요."
      counterpartTone="gp"
      channelToneActive="border-[var(--primary)] bg-[rgba(94,106,210,0.06)]"
      defaultLabel="GP"
    />
  );
}
