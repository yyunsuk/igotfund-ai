// /investor/tax — 조특법 16조 환급 자동화 + 종합소득세 신고 자료
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import {
  getCurrentLpForTax,
  getFundedCommitmentsForLp,
  totalRefund,
  nextRefundDeadline,
} from './_lib/data';
import { RefundCalculator } from './_components/refund-calculator';

export const dynamic = 'force-dynamic';

export default async function TaxPage() {
  const lp = await getCurrentLpForTax();
  if (!lp) {
    return (
      <>
        <TopBar workspace="lp" breadcrumbs={['investor', '세무']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">LP 데이터 없음</div>
      </>
    );
  }

  const commitments = await getFundedCommitmentsForLp(lp.id);
  const taxRate = lp.lpTaxRate ?? 38.5;
  const deadlineDate = nextRefundDeadline();
  const dDay = Math.max(0, Math.ceil((deadlineDate.getTime() - Date.now()) / 86_400_000));
  const refundEstimate = totalRefund(commitments, taxRate);

  const rowsForClient = commitments.map((c) => ({
    id: c.id,
    fundName: c.fund.name,
    fundSlug: c.fund.slug,
    domain: c.fund.domain,
    gpName: c.fund.gp.name,
    amount: c.amount.toString(),
    fundedAt: c.fundedAt ? fmtDateKo(c.fundedAt) : null,
  }));

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '세무']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>I7 — 조특법 16조 환급 자동화</MemoNote>
        <h1 className="t-display-md mt-5">종합소득세 자동 환급</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          벤처조합 출자금의 10%를 소득공제 받습니다 (조특법 16조). 5월 종합소득세 신고에 자동 반영,
          홈택스 직접 연동은 Phase 3.
        </p>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-6 lg:col-span-2 bg-gradient-to-br from-[rgba(255,184,0,0.06)] to-transparent border-[var(--try-amber)]">
            <Pill tone="amber" dot>
              {dDay > 0 ? `D-${dDay} 다음 환급` : '신고 가능'}
            </Pill>
            <div className="mt-4 flex items-baseline gap-3">
              <div className="mono text-[42px] font-bold text-[var(--try-amber)]">
                {fmtShortWon(refundEstimate)}
              </div>
              <span className="t-caption text-[var(--ink-subtle)]">
                {commitments.length}개 펀드 합산
              </span>
            </div>
            <p className="text-[13px] text-[var(--ink-muted)] mt-2 leading-relaxed">
              {fmtDateKo(deadlineDate)} 종합소득세 신고 시 자동 환급. 한계세율 {taxRate}% 기준 산출.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Button variant="primary" size="md">
                신고 자료 다운로드 (PDF)
              </Button>
              <Button variant="ghost" size="md">
                홈택스 연동 (Phase 3)
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">LP 세무 프로필</div>
            <div className="t-card-title">{lp.name}</div>
            <hr className="hr my-4" />
            <div className="space-y-2.5 text-[12.5px]">
              <Row k="한계세율" v={`${taxRate.toFixed(1)}%`} />
              <Row k="공제율 적용" v={`${(Math.min(0.1, taxRate / 100) * 100).toFixed(1)}%`} />
              <Row k="연간 한도" v="5천만원" />
              <Row k="KYC" v={lp.lpKycPassed ? '인증 완료' : '미인증'} />
            </div>
            <hr className="hr my-4" />
            <p className="t-caption text-[var(--ink-tertiary)] leading-relaxed">
              세율은 직접 변경 가능. 정확한 환급은 종합소득세 신고 시점 기준.
            </p>
          </Card>
        </div>

        <Card className="mt-5 p-5 border-[var(--gp-trust)] bg-[rgba(139,92,246,0.04)]">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--gp-trust)] text-white mono text-[14px]">
              §
            </div>
            <div className="flex-1">
              <div className="t-eyebrow text-[var(--gp-trust)] mb-1">조세특례제한법 16조</div>
              <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
                벤처기업 투자조합 출자금의 10%를 종합소득세 산출세액에서 공제합니다. 1인 연간 한도 5천만원,
                3년 양도세 비과세, 5년 이내 환매 시 추징.
              </p>
            </div>
          </div>
        </Card>

        <RefundCalculator rows={rowsForClient} defaultTaxRate={taxRate} />

        <Card className="mt-6 p-5">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">신고 자동화 안내</div>
          <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-muted)]">
            <li>① 매년 5월 종합소득세 신고 시 자동 산출 자료 발송</li>
            <li>② 환급액은 신고 후 평균 30~45일 이내 입금</li>
            <li>③ Phase 3 — 홈택스 직접 연동 (간편 인증 + 자동 신고)</li>
            <li>④ 3년 양도세 비과세 만기 캘린더는 분배 캐시 화면에서 확인</li>
          </ul>
        </Card>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[var(--ink-subtle)]">{k}</span>
      <span className="mono text-[var(--ink)]">{v}</span>
    </div>
  );
}
