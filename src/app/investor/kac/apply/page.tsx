import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { MemoNote } from '@/components/ui/memo-note';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';
import { KAcWizard } from './_components/KAcWizard';
import { KAcStatusPanel, KAcStatusPill } from './_components/KAcStatusPanel';
import { KAcStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

export default async function KAcApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const lpId = await getCurrentLpId();
  if (!lpId) {
    return (
      <EmptyShell
        workspace="lp"
        breadcrumbs={['investor', 'K-AC 신청']}
        message="LP 계정으로 로그인이 필요합니다."
      />
    );
  }
  const existing = await prisma.kAcApplication.findUnique({
    where: { applicantId: lpId },
  });

  const showWizard =
    !existing ||
    existing.status === KAcStatus.DRAFT ||
    existing.status === KAcStatus.REJECTED;

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', 'K-AC 신청']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[860px] mx-auto w-full">
        <MemoNote>K-AC 전문개인투자자 자격 신청</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">적격 LP 인증</h1>
          {existing && <KAcStatusPill status={existing.status} />}
        </div>
        <p className="t-subhead mt-3 max-w-[680px]">
          소득 1억 이상 또는 금융자산 5억 이상인 개인이 벤처조합 LP로 참여하기 위한
          K-AC 협회 등록 절차입니다. 5단계 — 약 5분.
        </p>

        {existing && (
          <KAcStatusPanel existing={existing} justSubmitted={sp.ok === '1'} />
        )}
        {showWizard && (
          <div className="mt-8">
            <KAcWizard
              defaults={
                existing
                  ? {
                      phone: existing.phone ?? '',
                      birthYear: existing.birthYear ?? 1985,
                      annualIncomeKrw: existing.annualIncomeKrw
                        ? Number(existing.annualIncomeKrw)
                        : 150_000_000,
                      financialAssetsKrw: existing.financialAssetsKrw
                        ? Number(existing.financialAssetsKrw)
                        : 1_000_000_000,
                      hasIncomeProof: Boolean(existing.incomeProofUrl),
                      hasAssetProof: Boolean(existing.assetProofUrl),
                      priorInvestments: existing.priorInvestments,
                      priorExits: existing.priorExits,
                      preferredDomain: existing.preferredDomain ?? 'AI Agent',
                      typicalCheckKrw: existing.typicalCheckKrw
                        ? Number(existing.typicalCheckKrw)
                        : 50_000_000,
                      durationMonths: existing.durationMonths ?? 60,
                      yearlyCapacityKrw: existing.yearlyCapacityKrw
                        ? Number(existing.yearlyCapacityKrw)
                        : 300_000_000,
                    }
                  : undefined
              }
              errorParam={sp.err}
            />
          </div>
        )}
      </div>
    </>
  );
}
