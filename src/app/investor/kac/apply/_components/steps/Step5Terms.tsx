import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';
import { Stepper, type StepProps } from './shared';

function TermsRow({
  checked,
  onChange,
  label,
  detail,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  detail: string;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer py-3 border-t border-[var(--hairline)] first:border-t-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1"
      />
      <div className="flex-1">
        <div className="text-[14px] font-medium text-[var(--ink)]">{label}</div>
        <p className="t-caption text-[var(--ink-subtle)] mt-1">{detail}</p>
      </div>
    </label>
  );
}

export function Step5Terms({ form, setField }: StepProps) {
  const meetsCriteria =
    form.annualIncomeKrw >= 100_000_000 || form.financialAssetsKrw >= 500_000_000;
  const allAgreed =
    form.agreeRisk && form.agreeLockup && form.agreeGpEntrust && form.agreeKac;

  return (
    <Stepper
      title="약관 동의 (전자서명법 보관)"
      subtitle="모두 필수. 동의 시 K-AC 등록 신청서가 admin에 전송됩니다."
    >
      <TermsRow
        checked={form.agreeRisk}
        onChange={(v) => setField('agreeRisk', v)}
        label="원금 손실 가능성을 이해합니다"
        detail="벤처조합 투자는 원금 보장이 없으며, 펀드 청산 시 전액 손실이 가능합니다."
      />
      <TermsRow
        checked={form.agreeLockup}
        onChange={(v) => setField('agreeLockup', v)}
        label="3년 lock-up을 동의합니다"
        detail="조특법 16조 10% 소득공제 요건 — 약정 후 3년간 secondary 매도 제한."
      />
      <TermsRow
        checked={form.agreeGpEntrust}
        onChange={(v) => setField('agreeGpEntrust', v)}
        label="GP에게 운용 일임을 동의합니다"
        detail="자본시장법상 GP가 투자 의사결정을 수행하며, LP는 직접 매물에 개입할 수 없습니다."
      />
      <TermsRow
        checked={form.agreeKac}
        onChange={(v) => setField('agreeKac', v)}
        label="K-AC 협회 등록 및 정보 제공에 동의합니다"
        detail="K-AC 전문개인투자자 협회에 본 신청 정보가 등록되며, 자격 만료 갱신 시점에 안내가 발송됩니다."
      />

      <Card className="mt-5 p-4">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">SUMMARY</div>
        <ul className="space-y-1.5 text-[13px] text-[var(--ink-muted)]">
          <li>· 연소득 {fmtShortWon(form.annualIncomeKrw)} · 금융자산 {fmtShortWon(form.financialAssetsKrw)}</li>
          <li>· 투자 경험 {form.priorInvestments}건 · EXIT {form.priorExits}건 · 선호 {form.preferredDomain}</li>
          <li>· typical check {fmtShortWon(form.typicalCheckKrw)} · 존속 {(form.durationMonths / 12).toFixed(0)}년 · 연 capacity {fmtShortWon(form.yearlyCapacityKrw)}</li>
        </ul>
        <div className="mt-3 flex items-baseline gap-2">
          {meetsCriteria ? (
            <Pill tone="success" dot>자격 충족</Pill>
          ) : (
            <Pill tone="danger" dot>자격 미충족</Pill>
          )}
          {allAgreed ? (
            <Pill tone="success">약관 4/4</Pill>
          ) : (
            <Pill tone="warn">약관 미동의</Pill>
          )}
        </div>
      </Card>
    </Stepper>
  );
}
