// LP 홈 — 환영 + KPI + 다음 액션
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { WorkflowStatus } from '@/components/shell/workflow-status';
import { OnboardingChecklist } from '@/components/shell/onboarding-checklist';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { fmtShortWon } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export const dynamic = 'force-dynamic';

export default async function LpHome() {
  const lpId = await getCurrentLpId();
  const lp = lpId
    ? await prisma.user.findUnique({
        where: { id: lpId },
        include: {
          commitments: {
            include: { fund: { select: { name: true, slug: true, domain: true } }, distributions: true },
          },
        },
      })
    : null;
  if (!lp) return null;
  const totalCommit = lp.commitments.reduce((s, c) => s + c.amount, BigInt(0));
  const refunds = lp.commitments.reduce((s, c) => s + (c.expectedTaxRefund ?? BigInt(0)), BigInt(0));
  const totalDist = lp.commitments.reduce(
    (s, c) => s + c.distributions.reduce((a, b) => a + b.amount, BigInt(0)),
    BigInt(0),
  );

  // 워크플로우 상태 — next-best-action (PRD v2)
  const ACCENT = 'var(--primary)';
  const commitCount = lp.commitments.length;
  const stages = ['온보딩', '탐색', '투자', '모니터링', '정산'];
  let wfIndex = 0;
  let wfTitle = 'K-AC 자격을 신청하세요';
  let wfDetail = '적격 LP 인증을 받아야 펀드에 약정할 수 있습니다. 5단계 · 약 10분.';
  let wfAction = { label: 'K-AC 신청', href: '/investor/kac/apply' };
  if (lp.lpKycPassed && commitCount === 0) {
    wfIndex = 1;
    wfTitle = 'GP 마켓에서 펀드를 찾아보세요';
    wfDetail = '신뢰할 GP의 thesis·트랙을 평가하고, 시뮬레이터로 환급·IRR을 확인하세요.';
    wfAction = { label: 'GP 마켓 탐색', href: '/investor/gp-market' };
  } else if (commitCount > 0 && totalDist === BigInt(0)) {
    wfIndex = 3;
    wfTitle = '포트폴리오를 모니터링하세요';
    wfDetail = `${commitCount}개 펀드에 약정 중입니다. 분기 IR과 NAV를 확인하세요.`;
    wfAction = { label: '포트폴리오 보기', href: '/investor/portfolio' };
  } else if (commitCount > 0) {
    wfIndex = 4;
    wfTitle = '이번 분기 분배를 확인하세요';
    wfDetail = '분배 캐시플로우와 5월 환급 일정을 확인하세요.';
    wfAction = { label: '분배 캐시 보기', href: '/investor/cashflow' };
  }
  const checklist = [
    { label: '가입 · KYC 완료', done: lp.lpKycPassed, href: '/investor/kac/apply' },
    { label: 'K-AC 적격 자격 확인', done: lp.lpQualified, href: '/investor/kac/apply' },
    { label: '첫 펀드 약정', done: commitCount > 0, href: '/investor/gp-market' },
    { label: '첫 분배 수령', done: totalDist > BigInt(0), href: '/investor/cashflow' },
  ];

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '홈']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>LP 홈 — GP를 평가하세요</MemoNote>
        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={16} />
          <span className="t-eyebrow text-[var(--primary)]">
            적격 LP · KYC ✓ · 한계세율 {lp.lpTaxRate}%
          </span>
        </div>
        <h1 className="t-display-md mt-3">
          {lp.name} 님, GP를 평가하고<br />
          <span className="text-[var(--ink-muted)]">펀드 단위로 약정하세요.</span>
        </h1>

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

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiTile label="활성 약정" value={String(lp.commitments.length)} sub="펀드" />
          <KpiTile label="총 약정액" value={fmtShortWon(totalCommit)} sub="누계" mono />
          <KpiTile label="누계 분배" value={fmtShortWon(totalDist)} sub="RBI + EXIT" mono />
          <KpiTile label="환급 예정" value={fmtShortWon(refunds)} sub="5월 자동" mono />
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <ActionCard
            href="/investor/gp-market"
            title="GP 마켓플레이스"
            sub="신뢰할 GP·thesis 평가"
            cta="진입 →"
          />
          <ActionCard
            href="/investor/simulator"
            title="시뮬레이터"
            sub="약정액 → 환급 → IRR"
            cta="시작 →"
          />
          <ActionCard
            href="/investor/portfolio"
            title="포트폴리오 대시보드"
            sub="펀드별 NAV·캐시플로우"
            cta="확인 →"
          />
        </div>

        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">내 약정 펀드</div>
          <div className="space-y-2">
            {lp.commitments.map((c) => (
              <Link
                key={c.id}
                href={`/investor/funds/${c.fund.slug}`}
                className="flex items-center gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] px-4 py-3 hover:bg-[var(--surface-2)] transition-colors"
              >
                <Pill
                  tone={
                    c.status === 'FUNDED'
                      ? 'success'
                      : c.status === 'SIGNED'
                        ? 'lavender'
                        : 'neutral'
                  }
                  dot
                >
                  {c.status}
                </Pill>
                <span className="font-medium">{c.fund.name}</span>
                <span className="t-caption">{c.fund.domain}</span>
                <div className="flex-1" />
                <span className="mono text-[14px]">{fmtShortWon(c.amount)}</span>
              </Link>
            ))}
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
  mono,
}: {
  label: string;
  value: string;
  sub: string;
  mono?: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div
        className={`text-[24px] font-semibold mt-1.5 text-[var(--ink)] ${mono ? 'mono text-[22px]' : ''}`}
      >
        {value}
      </div>
      <div className="t-caption text-[var(--ink-subtle)] mt-1">{sub}</div>
    </Card>
  );
}

function ActionCard({
  href,
  title,
  sub,
  cta,
}: {
  href: string;
  title: string;
  sub: string;
  cta: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-6 hover:border-[var(--primary)] transition-colors block"
    >
      <h3 className="t-card-title">{title}</h3>
      <p className="t-caption text-[var(--ink-subtle)] mt-1.5">{sub}</p>
      <div className="mt-4 text-[13px] font-medium text-[var(--primary)]">{cta}</div>
    </Link>
  );
}
