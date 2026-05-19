// 매물 허브 (F4) — PRD v2: List-Detail 멀티아이템 허브
// 등재 매물 카드 리스트 + [+ 새 매물] + 선택 매물 상세.
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { TextInput } from '@/components/ui/text-input';
import { EntityListHub } from '@/components/ui/entity-list-hub';
import { fmtShortWon } from '@/lib/formatters';
import { CASE_LABEL } from '@/lib/labels';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';
import { DealCase } from '@prisma/client';
import { createDeal, setDemoUrl } from './_lib/actions';

export const dynamic = 'force-dynamic';

const ACCENT = 'var(--try-amber)';

export default async function FounderDealPage({
  searchParams,
}: {
  searchParams: Promise<{ deal?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const founderId = await getCurrentFounderId();
  const founder = founderId
    ? await prisma.user.findUnique({
        where: { id: founderId },
        include: {
          foundedDeals: {
            orderBy: { createdAt: 'asc' },
            include: { fundDeals: { include: { fund: { include: { gp: true } } } } },
          },
        },
      })
    : null;
  if (!founder) return null;

  const deals = founder.foundedDeals;
  const isNew = sp.new === '1';
  const selected = deals.find((d) => d.id === sp.deal) ?? deals[0] ?? null;

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '매물']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>F4 — 매물 허브 · 매물을 여러 개 등재·관리</MemoNote>
        <h1 className="t-display-md mt-5">매물</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          GP 풀에 우선 게시. LP에게는 anonymized된 펀드 단위 정보로만 노출. 매물은 여러 개
          등재할 수 있습니다.
        </p>

        {/* List — 매물 카드 허브 */}
        <div className="mt-8">
          <EntityListHub
            eyebrow="MY DEALS"
            title="등재 매물"
            count={deals.length}
            unit="매물"
            accent={ACCENT}
            add={{
              href: '/founder/deal?new=1',
              label: '새 매물 등재',
              description: 'GP 풀에 우선 게시 — 24~72시간 내 매칭 시작.',
            }}
            emptyHint="첫 매물을 등재하면 24~72시간 내 GP 매칭이 시작됩니다."
          >
            {deals.map((d) => {
              const active = selected?.id === d.id && !isNew;
              return (
                <Link
                  key={d.id}
                  href={`/founder/deal?deal=${d.id}`}
                  className="rounded-xl border bg-[var(--surface-1)] p-5 transition-colors hover:bg-[var(--surface-2)]"
                  style={{
                    borderColor: active
                      ? 'color-mix(in srgb, var(--try-amber) 55%, transparent)'
                      : 'var(--hairline)',
                  }}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <Pill tone="amber">{d.caseType}</Pill>
                    <Pill tone="lavender">{d.domain}</Pill>
                  </div>
                  <h3 className="t-card-title">{d.companyName}</h3>
                  <p className="t-caption mt-1 text-[var(--ink-subtle)] line-clamp-2">
                    {d.oneLiner}
                  </p>
                  <div className="mt-3 flex items-center gap-3 border-t border-[var(--hairline)] pt-3 text-[11px] text-[var(--ink-tertiary)]">
                    <span>GP {d.fundDeals.length}명 검토</span>
                    <span>·</span>
                    <span>{d.demoUrl ? '데모 ✓' : '데모 미등록'}</span>
                    {active && (
                      <>
                        <div className="flex-1" />
                        <span className="font-medium text-[var(--try-amber)]">선택됨</span>
                      </>
                    )}
                  </div>
                </Link>
              );
            })}
          </EntityListHub>
        </div>

        {/* Detail / New */}
        {isNew ? (
          <NewDealForm />
        ) : selected ? (
          <DealDetail deal={selected} />
        ) : null}
      </div>
    </>
  );
}

function NewDealForm() {
  return (
    <Card className="mt-8 p-6">
      <div className="t-eyebrow text-[var(--try-amber)]">NEW DEAL</div>
      <h2 className="t-headline mt-1.5">새 매물 등재</h2>
      <p className="t-caption mt-2 text-[var(--ink-subtle)]">
        기본 정보만 입력하면 초안으로 등재됩니다. 메트릭·데모는 이후 보강하세요.
      </p>
      <form action={createDeal} className="mt-5 grid gap-4 max-w-[640px]">
        <Field label="회사명">
          <TextInput name="companyName" required placeholder="예: 메모런" />
        </Field>
        <Field label="한 줄 소개">
          <TextInput name="oneLiner" required placeholder="예: AI 회의록 자동 요약 SaaS" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="도메인">
            <TextInput name="domain" required placeholder="예: Agent SaaS" />
          </Field>
          <Field label="라운드">
            <TextInput name="roundType" placeholder="Seed / Pre-A" defaultValue="Seed" />
          </Field>
        </div>
        <Field label="Case 유형">
          <select
            name="caseType"
            defaultValue={DealCase.A_REVENUE_NO_CORP}
            className="w-full rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[14px] text-[var(--ink)]"
          >
            {Object.values(DealCase).map((c) => (
              <option key={c} value={c}>
                {CASE_LABEL[c]}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-center gap-2.5">
          <Button type="submit" variant="primary" size="lg">
            매물 등재 →
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/founder/deal">취소</Link>
          </Button>
        </div>
      </form>
    </Card>
  );
}

function DealDetail({
  deal,
}: {
  deal: {
    id: string;
    companyName: string;
    oneLiner: string;
    caseType: DealCase;
    domain: string;
    mrrKrw: bigint | null;
    arrKrw: bigint | null;
    paidUsers: number | null;
    mrrGrowth30d: number | null;
    demoUrl: string | null;
    fundDeals: { id: string; stage: string; fund: { name: string; gp: { name: string } } }[];
  };
}) {
  return (
    <div className="mt-8 grid lg:grid-cols-[1fr_360px] gap-6">
      <div>
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <Pill tone="amber">{deal.caseType}</Pill>
            <Pill tone="lavender">{deal.domain}</Pill>
            <Pill tone="success" dot>
              LP anonymized
            </Pill>
          </div>
          <h2 className="t-headline">{deal.companyName}</h2>
          <p className="t-subhead mt-2">{deal.oneLiner}</p>

          <div className="mt-6 grid grid-cols-4 gap-3">
            <Stat label="MRR" value={deal.mrrKrw ? fmtShortWon(deal.mrrKrw) : '—'} />
            <Stat label="ARR" value={deal.arrKrw ? fmtShortWon(deal.arrKrw) : '—'} />
            <Stat
              label="유료 사용자"
              value={deal.paidUsers?.toLocaleString('ko-KR') ?? '—'}
            />
            <Stat
              label="MoM"
              value={deal.mrrGrowth30d != null ? `+${deal.mrrGrowth30d.toFixed(1)}%` : '—'}
            />
          </div>

          <hr className="hr my-6" />

          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">1분 데모 임베드</div>
          <form
            action={setDemoUrl}
            className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-6 flex items-center gap-4"
          >
            <input type="hidden" name="dealId" value={deal.id} />
            <div className="h-16 w-16 rounded-md bg-[var(--surface-2)] flex items-center justify-center mono text-[28px] text-[var(--try-amber)] shrink-0">
              ▶
            </div>
            <div className="flex-1">
              <TextInput
                name="demoUrl"
                defaultValue={deal.demoUrl ?? ''}
                placeholder="데모 URL (iframe · video · sandbox)"
              />
              <div className="t-caption text-[var(--ink-subtle)] mt-1.5">
                GP·LP가 직접 사용하는 1분 데모 임베드 — 저장 시 매물 페이지에 노출
              </div>
            </div>
            <Button type="submit" variant="secondary" size="sm">
              데모 저장
            </Button>
          </form>
        </Card>
      </div>

      <aside className="space-y-4">
        <Card className="p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)]">매물 풀 노출 상태</div>
          <div className="mono text-[28px] font-semibold mt-2 text-[var(--try-amber)]">
            GP {deal.fundDeals.length}명
          </div>
          <p className="t-caption text-[var(--ink-subtle)] mt-1">검토 중 · 24~72h 응답</p>
          <hr className="hr my-4" />
          <ul className="space-y-2">
            {deal.fundDeals.map((fd) => (
              <li key={fd.id} className="flex items-center gap-2 text-[12px]">
                <Pill tone="gp">{fd.fund.gp.name}</Pill>
                <span className="text-[var(--ink-subtle)] truncate">{fd.fund.name}</span>
                <div className="flex-1" />
                <span className="mono text-[var(--ink-tertiary)]">{fd.stage}</span>
              </li>
            ))}
            {deal.fundDeals.length === 0 && (
              <li className="t-caption text-[var(--ink-subtle)]">아직 검토 중인 GP가 없습니다.</li>
            )}
          </ul>
        </Card>
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">{label}</div>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[18px] font-semibold mt-1">{value}</div>
    </div>
  );
}
