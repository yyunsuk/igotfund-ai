// PRD v3 V3-9 — GP/Admin Secondary 승인·체결 보드.
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { SecondaryListingStatus } from '@prisma/client';
import { approveRow, rejectRow, settleRow } from './_lib/form-actions';
import { TRANSFER_FEE_BPS } from '@/app/investor/secondary/_lib/constants';

export const dynamic = 'force-dynamic';

export default async function AdminSecondaryPage() {
  const gpId = await getCurrentGpId();
  // GP 펀드의 모든 양도 (MATCHING / APPROVED / SETTLED / CANCELLED)
  const listings = gpId
    ? await prisma.secondaryListing.findMany({
        where: {
          // 본인 펀드의 commitment 가 걸린 매물만 본다.
          // 간단히 commitment.fund.gpId = gpId 필터.
          commitmentId: {
            in: (
              await prisma.commitment.findMany({
                where: { fund: { gpId } },
                select: { id: true },
              })
            ).map((c) => c.id),
          },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      })
    : [];

  // commitment / fund / users hydrate
  const commitIds = listings.map((l) => l.commitmentId);
  const commits = commitIds.length
    ? await prisma.commitment.findMany({
        where: { id: { in: commitIds } },
        select: {
          id: true,
          amount: true,
          fund: { select: { name: true, slug: true } },
        },
      })
    : [];
  const commitMap = new Map(commits.map((c) => [c.id, c]));

  const sellerIds = Array.from(new Set(listings.map((l) => l.sellerId)));
  const buyerIds = Array.from(new Set(listings.map((l) => l.buyerId).filter(Boolean) as string[]));
  const userIds = Array.from(new Set([...sellerIds, ...buyerIds]));
  const users = userIds.length
    ? await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, lpQualified: true },
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  const groups = {
    pending: listings.filter((l) => l.status === SecondaryListingStatus.MATCHING),
    approved: listings.filter((l) => l.status === SecondaryListingStatus.APPROVED),
    settled: listings.filter((l) => l.status === SecondaryListingStatus.SETTLED),
  };

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', 'Secondary 양도']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>V3-9 — GP 승인 · 체결 · 수수료 0.5%×2</MemoNote>
        <h1 className="t-display-md mt-5">Secondary 양도 승인 보드</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          LP가 등록한 매물에 다른 K-AC LP가 매수 의향을 보내면 여기서 GP가 승인·체결합니다.
          체결 시 commitment ownership 이 매수자에게 이전되고, 매도·매수 각각 {(TRANSFER_FEE_BPS / 100).toFixed(2)}% 수수료가 기록됩니다.
        </p>

        <Section title="승인 대기 (MATCHING)" tone="warn" count={groups.pending.length}>
          {groups.pending.map((l) => {
            const c = commitMap.get(l.commitmentId);
            const seller = userMap.get(l.sellerId);
            const buyer = l.buyerId ? userMap.get(l.buyerId) : null;
            return (
              <Card key={l.id} className="p-4">
                <div className="grid lg:grid-cols-[1fr_auto] gap-3 items-start">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Pill tone="warn" dot>승인 대기</Pill>
                      <span className="t-caption text-[var(--ink-tertiary)]">
                        제안 {l.proposedAt ? fmtDateKo(l.proposedAt) : '—'}
                      </span>
                    </div>
                    <div className="text-[14px] font-medium">{c?.fund.name ?? '(unknown)'}</div>
                    <div className="t-caption text-[var(--ink-tertiary)] mt-0.5">
                      매도 {seller?.name ?? l.sellerId.slice(-6)} → 매수 {buyer?.name ?? '(미정)'}
                      {buyer && (
                        <> · {buyer.lpQualified ? <span className="text-[var(--success)]">K-AC ✓</span> : <span className="text-[var(--warning)]">K-AC 미인증</span>}</>
                      )}
                    </div>
                    <div className="mt-2 mono text-[13px]">
                      <span className="text-[var(--ink)]">호가 {fmtShortWon(l.askPrice)}</span>
                      {l.navAtListing && (
                        <span className="text-[var(--ink-tertiary)]"> · NAV {fmtShortWon(l.navAtListing)}</span>
                      )}
                      <span className="text-[var(--ink-tertiary)]"> · 약정 {c ? fmtShortWon(c.amount) : '—'}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <form action={approveRow}>
                      <input type="hidden" name="id" value={l.id} />
                      <Button variant="primary" size="sm" type="submit">
                        ✓ 승인
                      </Button>
                    </form>
                    <form action={rejectRow} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={l.id} />
                      <input
                        name="reason"
                        placeholder="반려 사유"
                        className="w-[180px] rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-[12px]"
                      />
                      <Button variant="ghost" size="sm" type="submit">
                        ✕ 반려
                      </Button>
                    </form>
                  </div>
                </div>
              </Card>
            );
          })}
          {groups.pending.length === 0 && <Empty />}
        </Section>

        <Section title="승인 완료 — 체결 대기 (APPROVED)" tone="lavender" count={groups.approved.length}>
          {groups.approved.map((l) => {
            const c = commitMap.get(l.commitmentId);
            return (
              <Card key={l.id} className="p-4 flex items-center gap-3 flex-wrap">
                <div className="flex-1 min-w-[240px]">
                  <div className="text-[13px] font-medium">{c?.fund.name ?? '(unknown)'}</div>
                  <div className="t-caption text-[var(--ink-tertiary)]">
                    승인 {l.approvedAt ? fmtDateKo(l.approvedAt) : '—'} · 호가 {fmtShortWon(l.askPrice)}
                  </div>
                </div>
                <form action={settleRow}>
                  <input type="hidden" name="id" value={l.id} />
                  <Button variant="primary" size="sm" type="submit">
                    ✦ 양도 체결 (수수료 자동 기록)
                  </Button>
                </form>
              </Card>
            );
          })}
          {groups.approved.length === 0 && <Empty />}
        </Section>

        <Section title="체결 완료 (SETTLED)" tone="success" count={groups.settled.length}>
          {groups.settled.map((l) => {
            const c = commitMap.get(l.commitmentId);
            return (
              <Card key={l.id} className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Pill tone="success" dot>SETTLED</Pill>
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    {l.settledAt ? fmtDateKo(l.settledAt) : '—'}
                  </span>
                </div>
                <div className="text-[13px] font-medium">{c?.fund.name ?? '(unknown)'}</div>
                <div className="mono mt-1 text-[12px] text-[var(--ink-muted)]">
                  호가 {fmtShortWon(l.askPrice)} ·
                  매도 수수료 {fmtShortWon(l.sellerFeeKrw)} ·
                  매수 수수료 {fmtShortWon(l.buyerFeeKrw)} ·
                  새 commitment {l.newCommitmentId ? <span className="text-[var(--gp-trust)]">{l.newCommitmentId.slice(-8)}</span> : '—'}
                </div>
              </Card>
            );
          })}
          {groups.settled.length === 0 && <Empty />}
        </Section>
      </div>
    </>
  );
}

function Section({
  title,
  tone,
  count,
  children,
}: {
  title: string;
  tone: 'warn' | 'lavender' | 'success';
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-baseline gap-2 mb-3">
        <Pill tone={tone}>{count}</Pill>
        <h2 className="t-card-title">{title}</h2>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Empty() {
  return (
    <Card className="p-6 text-center text-[12.5px] text-[var(--ink-tertiary)]">
      해당 상태의 매물이 없습니다.
    </Card>
  );
}
