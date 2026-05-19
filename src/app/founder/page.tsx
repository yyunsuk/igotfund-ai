// Founder 워크스페이스 홈 — 워크플로우 가이드 + 매물 N개 처리 (PRD v2)
import { TopBar } from '@/components/shell/top-bar';
import { WorkflowStatus } from '@/components/shell/workflow-status';
import { OnboardingChecklist } from '@/components/shell/onboarding-checklist';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { fmtShortWon } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { getCurrentFounderId } from '@/lib/current-user';

export const dynamic = 'force-dynamic';

const ACCENT = 'var(--try-amber)';

export default async function FounderHome() {
  const founderId = await getCurrentFounderId();
  const founder = founderId
    ? await prisma.user.findUnique({
        where: { id: founderId },
        include: {
          foundedDeals: {
            include: {
              fundDeals: { include: { fund: { include: { gp: true } } } },
              ddNotes: { take: 3, orderBy: { generatedAt: 'desc' } },
            },
          },
        },
      })
    : null;

  if (!founder) {
    return (
      <>
        <TopBar workspace="founder" breadcrumbs={['founder', '홈']} />
        <div className="p-12 text-center text-[var(--ink-subtle)]">창업가 정보 없음</div>
      </>
    );
  }

  // 매물 0/1/N 케이스 모두 처리 — foundedDeals[0] 직접 접근 제거.
  const deals = founder.foundedDeals;
  const dealCount = deals.length;
  const interestedGps = deals.flatMap((d) =>
    d.fundDeals.map((fd) => ({ gp: fd.fund.gp, fund: fd.fund.name, stage: fd.stage })),
  );
  const ddNoteCount = deals.reduce((s, d) => s + d.ddNotes.length, 0);

  // 워크플로우 상태 — next-best-action
  const hasDiagnose = !!founder.founderCase;
  const hasGpMatch = interestedGps.length > 0;
  const stages = ['시작', '투자 유치', '운영', 'EXIT'];
  let wfIndex = 0;
  let wfTitle = '진단으로 시작하세요';
  let wfDetail = 'Case A/B/C를 30초에 자동 분류하고, 맞는 GP를 추천합니다.';
  let wfAction = { label: '진단 시작', href: '/founder/diagnose' };
  if (hasDiagnose && dealCount === 0) {
    wfIndex = 1;
    wfTitle = '첫 매물을 등재하세요';
    wfDetail = '진단이 끝났습니다. 매물을 등재하면 GP 풀에 노출됩니다.';
    wfAction = { label: '매물 등재', href: '/founder/deal' };
  } else if (dealCount > 0 && !hasGpMatch) {
    wfIndex = 1;
    wfTitle = 'GP 매칭을 기다리는 중입니다';
    wfDetail = '매물 등재 후 24~72시간 내 GP 매칭이 시작됩니다. 회사 프로필을 보강해 두세요.';
    wfAction = { label: '회사 프로필 보강', href: '/founder/profile' };
  } else if (hasGpMatch) {
    wfIndex = 1;
    wfTitle = `관심 GP ${interestedGps.length}명과 협상을 진행하세요`;
    wfDetail = 'GP 채널에서 메시지를 확인하고 Term Sheet 협상을 시작하세요.';
    wfAction = { label: 'GP 채널 열기', href: '/founder/messages' };
  }
  const checklist = [
    { label: '진단 완료 — Case 분류', done: hasDiagnose, href: '/founder/diagnose' },
    { label: '회사 프로필 작성', done: dealCount > 0, href: '/founder/profile' },
    { label: '첫 매물 등재', done: dealCount > 0, href: '/founder/deal' },
    { label: 'GP 매칭 수신', done: hasGpMatch, href: '/founder/gp-match' },
  ];

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '홈']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>Founder 홈 — GP만 보고 사업 집중</MemoNote>

        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={16} />
          <span className="t-eyebrow text-[var(--try-amber)]">
            {founder.founderCase ?? 'Case A'} · GP 1~3명만 응대
          </span>
        </div>
        <h1 className="t-display-md mt-3">
          {founder.name} 님,<br />
          <span className="text-[var(--ink-muted)]">사업·제품·코드에만 집중하세요.</span>
        </h1>
        <p className="t-subhead mt-4 max-w-[700px]">
          LP 49명 응대는 GP가 처리합니다. 라운드 클로징·KVIC 등록·분기 IR·미팅 요청은 모두 GP 경유.
        </p>

        {/* 워크플로우 가이드 */}
        <div className="mt-7 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <WorkflowStatus
            accent={ACCENT}
            stages={stages}
            currentIndex={wfIndex}
            title={wfTitle}
            detail={wfDetail}
            action={wfAction}
          />
          <OnboardingChecklist accent={ACCENT} steps={checklist} />
        </div>

        {/* KPI strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiTile
            label="등재 매물"
            value={String(dealCount)}
            sub={deals[0]?.companyName ?? '미등재'}
            tone="amber"
          />
          <KpiTile
            label="GP 응답"
            value={String(interestedGps.length)}
            sub="검토 중"
            tone="lavender"
          />
          <KpiTile label="LP 응대" value="0" sub="시간/분기 (GP 처리)" tone="success" />
          <KpiTile label="DD 노트" value={String(ddNoteCount)} sub="LLM 생성됨" tone="lavender" />
        </div>

        {/* 내 매물 — N개 모두 표시 */}
        {dealCount > 0 && (
          <section className="mt-10">
            <div className="flex items-end mb-3">
              <div>
                <div className="t-eyebrow text-[var(--ink-tertiary)]">내 매물</div>
                <h2 className="t-headline mt-1.5">등재 매물 {dealCount}건</h2>
              </div>
              <div className="flex-1" />
              <Button asChild variant="secondary" size="sm">
                <Link href="/founder/deal">매물 허브 →</Link>
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {deals.map((d) => (
                <Card key={d.id} className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Pill tone="amber">{d.caseType}</Pill>
                    <Pill tone="lavender">{d.domain}</Pill>
                  </div>
                  <h3 className="t-card-title">{d.companyName}</h3>
                  <p className="t-caption mt-1 text-[var(--ink-subtle)] line-clamp-2">
                    {d.oneLiner}
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <Stat label="라운드" value={d.roundType} />
                    <Stat
                      label="목표"
                      value={d.roundSize ? fmtShortWon(d.roundSize) : '—'}
                    />
                    <Stat label="MRR" value={d.mrrKrw ? fmtShortWon(d.mrrKrw) : '—'} />
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* interested GPs */}
        <section className="mt-10">
          <div className="flex items-end mb-3">
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)]">GP 매칭 (24~72h)</div>
              <h2 className="t-headline mt-1.5">관심 GP {interestedGps.length}명</h2>
            </div>
            <div className="flex-1" />
            <Button asChild variant="primary" size="sm">
              <Link href="/founder/gp-match">GP 매칭 페이지 →</Link>
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {interestedGps.map((it, i) => (
              <Card key={i} className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Pill tone="gp">{it.gp.gpScenario ?? '—'}</Pill>
                  <Pill tone="lavender" dot>
                    {it.stage}
                  </Pill>
                </div>
                <h3 className="t-card-title">{it.gp.name} GP</h3>
                <p className="t-caption mt-1 text-[var(--ink-subtle)]">
                  {it.fund} · 트랙 {it.gp.gpYearsExp ?? '—'}년 · EXIT {it.gp.gpPriorExits ?? 0}
                </p>
                <p className="text-[13px] text-[var(--ink-muted)] mt-3 line-clamp-2">
                  {it.gp.gpThesis}
                </p>
              </Card>
            ))}
            {interestedGps.length === 0 && (
              <Card className="p-6 col-span-full text-center">
                <p className="t-caption text-[var(--ink-subtle)]">
                  매물 등재 후 24~72시간 내 GP 매칭이 시작됩니다.
                </p>
              </Card>
            )}
          </div>
        </section>

        {/* quick actions */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">빠른 액션</div>
          <div className="grid gap-3 md:grid-cols-3">
            <QuickAction href="/founder/diagnose" title="진단 30초" sub="Case A/B/C 자동 분류" />
            <QuickAction href="/founder/metrics" title="매출 연동" sub="Stripe / Toss API" />
            <QuickAction href="/founder/ir" title="분기 IR raw data" sub="GP가 LP-facing 작성" />
          </div>
        </section>
      </div>
    </>
  );
}

function KpiTile({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: 'success' | 'lavender' | 'amber';
}) {
  const color =
    tone === 'lavender'
      ? 'text-[var(--primary)]'
      : tone === 'success'
        ? 'text-[var(--success)]'
        : 'text-[var(--try-amber)]';
  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className={`mono text-[28px] font-semibold mt-1.5 ${color}`}>{value}</div>
      <div className="t-caption text-[var(--ink-subtle)] mt-1 truncate">{sub}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[16px] font-semibold mt-1">{value}</div>
    </div>
  );
}

function QuickAction({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 hover:border-[var(--try-amber)] transition-colors block"
    >
      <h3 className="t-card-title">{title}</h3>
      <p className="t-caption text-[var(--ink-subtle)] mt-1.5">{sub}</p>
      <div className="mt-4 text-[13px] font-medium text-[var(--try-amber)]">진입 →</div>
    </Link>
  );
}
