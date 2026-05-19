// A3 · 펀드 결성 위저드 (9-step) — Blind Pool 주력
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { getCurrentUser } from '@/lib/current-user';
import { getWizardContext } from './_lib/data';
import { WizardView } from './_components/WizardView';

export const dynamic = 'force-dynamic';

export default async function FundWizardPage() {
  // C9 — 페이지 레벨 RBAC 가드. middleware는 인증만 확인하므로 LP/FOUNDER가 URL 진입 시 차단.
  const me = await getCurrentUser();
  if (!me) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '펀드 결성 위저드']} />
        <div className="flex-1 p-12 text-center">
          <p className="t-subhead text-[var(--ink-subtle)]">로그인 필요</p>
        </div>
      </>
    );
  }
  if (me.role !== 'GP' && me.role !== 'ADMIN') {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '펀드 결성 위저드']} />
        <div className="flex-1 p-12 text-center space-y-2">
          <Pill tone="danger">403 — 권한 없음</Pill>
          <p className="t-subhead text-[var(--ink-subtle)] mt-2">
            펀드 결성 위저드는 GP·관리자 전용입니다. (현재 role: {me.role})
          </p>
        </div>
      </>
    );
  }

  const ctx = await getWizardContext();
  if (!ctx) {
    return (
      <>
        <TopBar workspace="gp" breadcrumbs={['admin', '펀드 결성 위저드']} />
        <div className="flex-1 p-12 text-center">
          <p className="t-subhead text-[var(--ink-subtle)]">GP 정보 없음</p>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '펀드 결성 위저드']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>A3 — 펀드 결성 자동화 (2주, KVIC e-제출)</MemoNote>

        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={18} />
          <span className="t-eyebrow text-[var(--gp-trust)]">온라인 결성 합법 (2024.1)</span>
          <Pill tone="gp">9-step (AI Docs + e-서명 분리)</Pill>
        </div>
        <h1 className="t-display-lg mt-3">
          펀드 결성, 4주 → <span className="text-[var(--gp-trust)]">2주</span>
        </h1>
        <p className="t-subhead mt-5 max-w-[720px]">
          정관·약정·투자방침 AI 자동 생성. 49인·6개월 합산 라이브 차단.
          모두싸인 e-서명 + KVIC e-제출 패키지. {ctx.gp.name} GP 시점.
        </p>

        <div className="mt-10">
          <WizardView
            gpName={ctx.gp.name}
            scenario={ctx.gp.scenario}
            kacVerified={ctx.gp.kacVerified}
            activeFundCount={ctx.gp.activeFundCount}
            totalCommittedLps={ctx.gp.totalCommittedLps}
            availableLpPool={ctx.availableLpPool}
            domainSuggestions={ctx.domainSuggestions}
            sixMonthLpCount={ctx.sixMonthLpCount}
            remainingLpSeats={ctx.remainingLpSeats}
          />
        </div>
      </div>
    </>
  );
}
