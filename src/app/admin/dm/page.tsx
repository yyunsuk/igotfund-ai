import { EmptyShell } from '@/components/shell/empty-shell';
import { CASE_LABEL_SHORT } from '@/lib/labels';
import { prisma } from '@/lib/prisma';
import { DealCase } from '@prisma/client';
import { getCurrentGpId } from '@/lib/current-user';
import { DmPage } from '@/app/_shared/dm/dm-page';

export const dynamic = 'force-dynamic';

export default async function AdminDmPage({
  searchParams,
}: {
  searchParams: Promise<{ founder?: string }>;
}) {
  const gpId = await getCurrentGpId();
  if (!gpId) {
    return (
      <EmptyShell
        workspace="gp"
        breadcrumbs={['admin', 'Founder DM']}
        message="GP 계정으로 로그인이 필요합니다."
      />
    );
  }
  const sp = await searchParams;

  const channelRecords = await prisma.dmChannel.findMany({
    where: { gpId },
    orderBy: { lastMessageAt: 'desc' },
    include: {
      founder: { select: { id: true, name: true, founderCase: true } },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true, body: true, createdAt: true, senderId: true, readAt: true },
      },
      _count: {
        select: {
          messages: { where: { senderId: { not: gpId }, readAt: null } },
        },
      },
    },
  });

  const channels = channelRecords.map((c) => ({
    id: c.id,
    counterpartId: c.founder.id,
    counterpartName: c.founder.name,
    counterpartLabel: c.founder.founderCase
      ? CASE_LABEL_SHORT[c.founder.founderCase as DealCase]
      : null,
    unreadCount: c._count.messages,
    lastMessageBody: c.messages[0]?.body ?? null,
    lastMessageAt: c.lastMessageAt,
  }));

  const selectedCounterpartId = sp.founder ?? channels[0]?.counterpartId ?? null;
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
      workspace="gp"
      breadcrumbs={['admin', 'Founder DM']}
      memoNote="Founder 1:1 채널"
      heading="창업가 메시지"
      description="담당 창업가와 직접 대화 (LP는 절대 진입 불가). Term sheet 협상·DD·미팅 일정·IR raw data 모두 본 채널 경유."
      totalUnread={totalUnread}
      channels={channels}
      selectedChannelId={selectedChannel?.id ?? null}
      selectedMessages={selectedMessages}
      viewerId={gpId}
      counterpartLinkPrefix="/admin/dm"
      counterpartQueryKey="founder"
      emptyChannelsHint="아직 매칭된 창업가가 없습니다. 매물 인박스에서 deal을 채택하면 자동으로 채널이 생성됩니다."
      emptyThreadHint="창업가를 선택해 주세요."
      threadEmptyHint="아직 메시지가 없습니다. 담당 창업가에게 첫 인사를 건네 보세요."
      counterpartTone="warn"
      channelToneActive="border-[var(--gp-trust)] bg-[rgba(122,127,173,0.08)]"
      defaultLabel="Founder"
    />
  );
}
