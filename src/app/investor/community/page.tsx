import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtRelativeKo, fmtDateKo } from '@/lib/formatters';
import { getCommunityData, KIND_PILL } from './_lib/data';
import { cancelRsvp, rsvpEvent } from './_lib/actions';

export const dynamic = 'force-dynamic';

export default async function CommunityPage() {
  const data = await getCommunityData();
  if (!data) {
    return (
      <EmptyShell
        workspace="lp"
        breadcrumbs={['investor', '커뮤니티']}
        message="LP 계정을 확인할 수 없습니다."
      />
    );
  }
  const { channels, reports, events, reviews, rsvpSet, totalUnread } = data;
  const today = new Date();

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '커뮤니티']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>LP 커뮤니티</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">LP 커뮤니티</h1>
          {totalUnread > 0 && (
            <Pill tone="lavender" dot>
              미읽음 {totalUnread}건
            </Pill>
          )}
        </div>
        <p className="t-subhead mt-3 max-w-[760px]">
          펀드별 LP 채널 · 월간 도메인 리포트 · GP-LP Dinner / Demo Day · GP 평점.
        </p>

        {/* 펀드별 채널 */}
        <section className="mt-8">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">FUND CHANNELS</div>
            <h2 className="t-card-title">펀드별 LP 채널</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              FUNDED LP만 입장 가능
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {channels.map((c) => (
              <Card key={c.id} className="p-5 flex flex-col">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[14px] font-semibold text-[var(--ink)]">{c.name}</h3>
                </div>
                <div className="mt-1 t-caption text-[var(--ink-tertiary)]">
                  멤버 {c.memberCount}명
                  {c.unreadCount > 0 && (
                    <span className="ml-2 mono text-[var(--primary)]">
                      · {c.unreadCount} 미읽음
                    </span>
                  )}
                </div>
                <div className="mt-4 rounded-lg bg-[var(--canvas)] p-3 flex-1">
                  <div className="t-caption text-[var(--ink-subtle)] mono mb-1">
                    {c.lastMessageAt ? fmtRelativeKo(c.lastMessageAt) : '활동 없음'}
                  </div>
                  <p className="text-[13px] text-[var(--ink-muted)] line-clamp-2">
                    {c.lastMessage ?? '아직 메시지가 없습니다.'}
                  </p>
                </div>
                <Button asChild variant="secondary" size="sm" className="mt-4 justify-center">
                  <Link href={c.fundSlug ? `/investor/funds/${c.fundSlug}` : '#'}>
                    채널 입장 →
                  </Link>
                </Button>
              </Card>
            ))}
            {channels.length === 0 && (
              <Card className="md:col-span-3 p-8 text-center text-[13px] text-[var(--ink-subtle)]">
                참여 가능한 채널이 없습니다.
              </Card>
            )}
          </div>
        </section>

        {/* 도메인 리포트 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">DOMAIN REPORTS</div>
            <h2 className="t-card-title">월간 GP 큐레이션 도메인 리포트</h2>
          </div>
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id} className="p-5">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <Pill tone="gp">{r.domain}</Pill>
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    {fmtDateKo(r.publishedAt)} · {r.authorName} · {r.pages}p
                  </span>
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--ink)] mt-2">{r.title}</h3>
                <p className="mt-1.5 text-[13px] text-[var(--ink-muted)] leading-relaxed">
                  {r.summary}
                </p>
                <div className="mt-3">
                  <Button variant="ghost" size="sm">
                    리포트 열기 →
                  </Button>
                </div>
              </Card>
            ))}
            {reports.length === 0 && (
              <Card className="p-8 text-center text-[13px] text-[var(--ink-subtle)]">
                도메인 리포트가 없습니다.
              </Card>
            )}
          </div>
        </section>

        {/* GP-LP Dinner / Demo Day */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">UPCOMING EVENTS</div>
            <h2 className="t-card-title">GP-LP Dinner · Demo Day</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {events.map((e) => {
              const kind = KIND_PILL[e.kind];
              const days = Math.ceil((e.startsAt.getTime() - today.getTime()) / 86_400_000);
              const fillPct = Math.round((e.rsvpCount / e.capacity) * 100);
              const isFull = e.rsvpCount >= e.capacity;
              const iAmIn = rsvpSet.has(e.id);
              return (
                <Card key={e.id} className="p-5">
                  <div className="flex items-center gap-2">
                    <Pill tone={kind.tone} dot>
                      {kind.label}
                    </Pill>
                    <span className="t-caption text-[var(--ink-tertiary)] mono">D-{days}</span>
                  </div>
                  <h3 className="text-[14px] font-semibold text-[var(--ink)] mt-3">{e.title}</h3>
                  <div className="mt-3 space-y-1.5 t-caption text-[var(--ink-muted)]">
                    <div className="flex items-baseline justify-between">
                      <span>일시</span>
                      <span className="mono text-[var(--ink)]">
                        {e.startsAt.toLocaleDateString('ko-KR', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span>장소</span>
                      <span className="text-[var(--ink)] text-right">{e.location}</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span>호스트</span>
                      <span className="text-[var(--ink)]">{e.hostName}</span>
                    </div>
                    <div className="pt-2">
                      <div className="flex items-baseline justify-between mb-1">
                        <span>등록</span>
                        <span className="mono text-[var(--ink)]">
                          {e.rsvpCount} / {e.capacity}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
                        <div
                          className={`h-full ${
                            fillPct >= 90 ? 'bg-[var(--warning)]' : 'bg-[var(--primary)]'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  {iAmIn ? (
                    <form action={cancelRsvp} className="mt-4">
                      <input type="hidden" name="eventId" value={e.id} />
                      <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        className="w-full justify-center"
                      >
                        ✓ 신청 완료 — 취소
                      </Button>
                    </form>
                  ) : isFull ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full justify-center mt-4"
                      disabled
                    >
                      마감
                    </Button>
                  ) : (
                    <form action={rsvpEvent} className="mt-4">
                      <input type="hidden" name="eventId" value={e.id} />
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        className="w-full justify-center"
                      >
                        RSVP
                      </Button>
                    </form>
                  )}
                </Card>
              );
            })}
            {events.length === 0 && (
              <Card className="md:col-span-3 p-8 text-center text-[13px] text-[var(--ink-subtle)]">
                예정된 이벤트가 없습니다.
              </Card>
            )}
          </div>
        </section>

        {/* GP 평점·후기 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">GP REVIEWS</div>
            <h2 className="t-card-title">GP 평점·후기</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              FUNDED LP만 작성 — 익명 ID 표시
            </span>
          </div>
          <div className="space-y-3">
            {reviews.map((r) => (
              <Card key={r.id} className="p-5">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-[14px] font-semibold text-[var(--ink)]">{r.gpName}</span>
                  <span className="t-caption text-[var(--ink-tertiary)]">· {r.reviewerHint}</span>
                  <div className="flex-1" />
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={`mono text-[14px] ${
                          i < r.rating ? 'text-[var(--try-amber)]' : 'text-[var(--ink-tertiary)]'
                        }`}
                      >
                        ★
                      </span>
                    ))}
                    <span className="ml-2 mono text-[13px] font-semibold text-[var(--ink)]">
                      {r.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-[13px] text-[var(--ink-muted)] leading-relaxed">
                  &ldquo;{r.body}&rdquo;
                </p>
                <div className="mt-2 t-caption text-[var(--ink-tertiary)] mono">
                  {fmtRelativeKo(r.createdAt)}
                </div>
              </Card>
            ))}
            {reviews.length === 0 && (
              <Card className="p-8 text-center text-[13px] text-[var(--ink-subtle)]">
                아직 평점이 없습니다.
              </Card>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
