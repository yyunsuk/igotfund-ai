// P3a · 펀드 시뮬레이터 — server entry
import { TopBar } from '@/components/shell/top-bar';
import { MemoNote } from '@/components/ui/memo-note';
import { getRaisingFunds, getLpExistingDomains } from './_lib/data';
import { SimulatorView } from './_components/SimulatorView';

export const dynamic = 'force-dynamic';

export default async function SimulatorPage({
  searchParams,
}: {
  searchParams: Promise<{ fund?: string; c?: string; t?: string; s?: string }>;
}) {
  const sp = await searchParams;
  const funds = await getRaisingFunds();
  const slug = sp.fund ?? funds[0]?.slug;
  const fund = funds.find((f) => f.slug === slug) ?? funds[0];
  if (!fund) {
    return (
      <>
        <TopBar workspace="lp" breadcrumbs={['investor', '시뮬레이터']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">
          현재 결성 중인 펀드가 없습니다.
        </div>
      </>
    );
  }
  const existingDomains = await getLpExistingDomains();

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '시뮬레이터']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>P3a — 펀드 시뮬레이터</MemoNote>
        <h1 className="t-display-md mt-5">분산투자 가정 시뮬레이션</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          GP의 thesis 가정으로 8~15개 분산 후 IRR. RBI 1.5x cap default tier.
          {fund.name} · GP {fund.gp.name}
        </p>

        <SimulatorView
          funds={funds.map((f) => ({
            id: f.id,
            slug: f.slug,
            name: f.name,
            domain: f.domain,
            minCheck: Number(f.minCheck),
            maxCheck: f.maxCheck ? Number(f.maxCheck) : Number(f.minCheck) * 10,
            durationMonths: f.durationMonths,
            rbiCapMultiple: f.rbiCapMultiple,
          }))}
          activeFundSlug={fund.slug}
          existingDomains={existingDomains}
          initial={{
            commit: sp.c ? Number(sp.c) : Number(fund.minCheck),
            tax: sp.t ? Number(sp.t) : 49.5,
            scenarioId:
              sp.s === 'worst' || sp.s === 'base' || sp.s === 'good' || sp.s === 'best'
                ? sp.s
                : 'good',
          }}
        />
      </div>
    </>
  );
}
