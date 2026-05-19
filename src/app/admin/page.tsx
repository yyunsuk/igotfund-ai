// /admin — P4 GP 워크스페이스 홈 (정한울 GP 기준)
// Signature 요소:
//  1. 상단 ComplianceBanner (최근 ComplianceEvent severity 기반)
//  2. 12-col grid 본문
//     좌측 8col: 펀드 운영 카드 / 매물 인박스 미리보기 / 최근 LP 활동 timeline
//     우측 4col: 오늘 할 일 / 캐리 미니 / 자동 LP 매칭 알림
//  3. 펀드 카드 (raised/target progress + LP n/49 + stage dot row)
//  4. GP eyebrow (정한울 GP · S1 ETF · K-AC ✓ · LP NPS 78)
//  5. 신뢰 모멘트 strip (3-up marketing tile)

import { notFound } from 'next/navigation';
import { TopBar } from '@/components/shell/top-bar';
import { ComplianceBanner } from '@/components/shell/compliance-banner';
import { WorkflowStatus } from '@/components/shell/workflow-status';
import { OnboardingChecklist } from '@/components/shell/onboarding-checklist';
import { MemoNote } from '@/components/ui/memo-note';
import { Button } from '@/components/ui/button';
import {
  getGpWorkspace,
  getLatestComplianceEvent,
  complianceTone,
  sumAum,
  uniqueLpCount,
} from './_lib/gp-data';
import { OpsCard } from './_components/ops-card';
import { FundOpsGrid } from './_components/fund-ops-grid';
import { DealInboxPreview } from './_components/deal-inbox-preview';
import { LpActivityTimeline } from './_components/lp-activity-timeline';
import { TodayActions } from './_components/today-actions';
import { CarryMini } from './_components/carry-mini';
import { LpMatchAlert } from './_components/lp-match-alert';
import { TrustStrip } from './_components/trust-strip';
import { GPEyebrow } from './_components/gp-eyebrow';

export const dynamic = 'force-dynamic';

export default async function GPHomePage() {
  const gp = await getGpWorkspace();
  if (!gp) notFound();

  const compliance = await getLatestComplianceEvent();

  const funds = gp.managedFunds;
  const fundsCount = funds.length;
  const aum = sumAum(funds);
  const lpCount = uniqueLpCount(funds);
  const raisingCount = funds.filter((f) => f.status === 'RAISING').length;
  const investingCount = funds.filter((f) => f.status === 'INVESTING' || f.status === 'CLOSED').length;

  // 최근 LP 활동: 모든 펀드의 commitment를 펼친 후 updatedAt desc로 정렬.
  const activities = funds
    .flatMap((f) =>
      f.commitments.map((c) => ({
        id: `${f.id}-${c.lp.id}`,
        when: c.updatedAt,
        lpName: c.lp.name,
        fundName: f.name,
        amount: c.amount,
        status: c.status,
      })),
    )
    .sort((a, b) => b.when.getTime() - a.when.getTime());

  // 컴플라이언스 메시지 (severity → tone)
  const tone = complianceTone(compliance?.severity);
  const banner =
    tone === 'safe'
      ? `SAFE · 내 펀드 ${fundsCount}개 · 49인 카운터 모두 안전 · 6개월 합산 위반 0`
      : tone === 'warn'
        ? compliance?.message ?? '주의 — 컴플라이언스 신호 1건'
        : compliance?.message ?? '긴급 — 컴플라이언스 위반 발견';

  // 시뮬레이션 캐리·보수 값 (P4 wireframe 기준 + 실제 펀드 AUM 반영).
  // 관리보수 = AUM × 2% × 부분년 (현재 5/12 ≈ 0.42)
  const aumNum = Number(aum);
  const ytdMgmt = Math.round(aumNum * 0.02 * 0.42);
  const ytdMgmtTarget = Math.round(aumNum * 0.02);
  const carryRealized = 4_000_000;
  const carryUnrealized = 28_500_000;

  // 워크플로우 상태 — 펀드 라이프사이클 next-best-action (PRD v2)
  const GP_ACCENT = 'var(--gp-trust)';
  const wfStages = ['셋업', '펀드', '자본 모집', '딜', '정산·EXIT'];
  let wfIndex = 0;
  let wfTitle = 'K-AC 전문개인투자자 인증을 완료하세요';
  let wfDetail = 'GP 자격이 인증되면 펀드 결성 위저드가 열립니다.';
  let wfAction = { label: '트랙·프로필', href: '/admin/profile' };
  if (gp.gpKacVerified && fundsCount === 0) {
    wfIndex = 1;
    wfTitle = '첫 펀드를 결성하세요';
    wfDetail = '9-step 위저드 — 정관·약정서·KVIC 신고서 자동 생성. 2주면 됩니다.';
    wfAction = { label: '펀드 결성', href: '/admin/fund-wizard' };
  } else if (raisingCount > 0) {
    wfIndex = 2;
    wfTitle = 'LP 모집을 진행하세요';
    wfDetail = `모집 중 펀드 ${raisingCount}개. LP CRM에서 청약 서명·출자를 관리하세요.`;
    wfAction = { label: 'LP CRM 열기', href: '/admin/lp-crm' };
  } else if (fundsCount > 0) {
    wfIndex = 3;
    wfTitle = '매물 인박스를 검토하세요';
    wfDetail = '딜 파이프라인이 방치되지 않게 5영업일 내 1차 스크리닝하세요.';
    wfAction = { label: '매물 인박스', href: '/admin/deal-inbox' };
  }
  const wfChecklist = [
    { label: 'K-AC 전문개인투자자 인증', done: gp.gpKacVerified, href: '/admin/profile' },
    { label: '트랙·thesis 프로필 작성', done: !!gp.gpThesis, href: '/admin/profile' },
    { label: '첫 펀드 결성', done: fundsCount > 0, href: '/admin/fund-wizard' },
    { label: '첫 LP 약정 수령', done: lpCount > 0, href: '/admin/lp-crm' },
  ];

  return (
    <>
      <ComplianceBanner tone={tone}>
        {tone === 'safe' ? '🟢 ' : tone === 'warn' ? '🟡 ' : '🔴 '}
        {banner}
      </ComplianceBanner>

      <TopBar
        workspace="gp"
        breadcrumbs={['GP', '홈']}
        right={
          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline text-[11px] text-[var(--ink-subtle)]">
              2026-05-14 화 · 안녕하세요, {gp.name} GP
            </span>
            <Button variant="primary" size="sm">
              + 신규 펀드
            </Button>
          </div>
        }
      />

      {/* page header */}
      <div className="px-8 pt-5 pb-2 max-w-[1440px] w-full">
        <div className="mb-3">
          <MemoNote>P4 — GP 홈 — 1순위 페르소나</MemoNote>
        </div>
        <h1 className="t-display-md text-[var(--ink)]">GP 워크스페이스</h1>
        <div className="mt-1.5 text-[14px] text-[var(--ink-subtle)] mb-3">
          펀드 결성 · 매물 sourcing · LP CRM · 분기 운영을 한 자리에서.
        </div>
        <GPEyebrow
          name={gp.name}
          scenario={gp.gpScenario}
          kacVerified={gp.gpKacVerified}
          lpNps={gp.gpLpNps}
          responseSlaHours={gp.gpResponseSlaHours}
          priorExits={gp.gpPriorExits}
          yearsExp={gp.gpYearsExp}
        />
      </div>

      {/* main body — 12-col grid */}
      <div className="px-8 pb-12 max-w-[1440px] w-full">
        {/* 워크플로우 가이드 */}
        <div className="mb-4 mt-5 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <WorkflowStatus
            accent={GP_ACCENT}
            stages={wfStages}
            currentIndex={wfIndex}
            title={wfTitle}
            detail={wfDetail}
            action={wfAction}
          />
          <OnboardingChecklist accent={GP_ACCENT} steps={wfChecklist} />
        </div>

        {/* Trust strip row — full-width */}
        <div className="mb-4">
          <TrustStrip />
        </div>

        {/* Ops card — full-width row */}
        <div className="mb-4">
          <OpsCard
            fundsCount={fundsCount}
            aum={aum}
            lpCount={lpCount}
            npsValue={gp.gpLpNps}
            newLps30d={12}
            npsDelta={6}
            raisingCount={raisingCount}
            investingCount={investingCount}
          />
        </div>

        {/* 12-col body */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* 좌측 8col */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            <FundOpsGrid funds={funds} />
            <DealInboxPreview statuses={gp.gpDealStatus} />
            <LpActivityTimeline activities={activities} />
          </div>

          {/* 우측 4col */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <TodayActions />
            <CarryMini
              ytdMgmt={ytdMgmt}
              ytdMgmtTarget={ytdMgmtTarget}
              carryRealized={carryRealized}
              carryUnrealized={carryUnrealized}
              nextSettle="2026-06-30"
            />
            <LpMatchAlert />
          </div>
        </div>
      </div>
    </>
  );
}
