import { FormLabel } from '@/components/ui/form-label';
import { fmtShortWon } from '@/lib/formatters';
import { Stepper, PresetRow, type StepProps } from './shared';

const INCOME_PRESETS = [
  { label: '1억', value: 100_000_000 },
  { label: '1.5억', value: 150_000_000 },
  { label: '2억', value: 200_000_000 },
  { label: '3억', value: 300_000_000 },
  { label: '5억+', value: 500_000_000 },
];

const ASSET_PRESETS = [
  { label: '5억', value: 500_000_000 },
  { label: '7억', value: 700_000_000 },
  { label: '10억', value: 1_000_000_000 },
  { label: '20억', value: 2_000_000_000 },
  { label: '50억+', value: 5_000_000_000 },
];

export function Step2Assets({ form, setField }: StepProps) {
  const meetsCriteria =
    form.annualIncomeKrw >= 100_000_000 || form.financialAssetsKrw >= 500_000_000;

  return (
    <Stepper
      title="자산 증빙 (소득 1억+ 또는 금융자산 5억+)"
      subtitle="둘 중 하나 충족 시 인정. 서류 업로드는 추후 R2 연동."
    >
      <FormLabel>연소득</FormLabel>
      <PresetRow
        value={form.annualIncomeKrw}
        onChange={(v) => setField('annualIncomeKrw', v)}
        presets={INCOME_PRESETS}
      />
      <div className="mt-1 mono text-[14px] font-semibold text-[var(--ink)]">
        {fmtShortWon(form.annualIncomeKrw)}
      </div>
      <label className="mt-3 flex items-center gap-2 text-[13px] text-[var(--ink-muted)]">
        <input
          type="checkbox"
          checked={form.hasIncomeProof}
          onChange={(e) => setField('hasIncomeProof', e.target.checked)}
        />
        소득금액증명원 보유 (업로드 placeholder)
      </label>

      <div className="mt-5">
        <FormLabel>금융자산 총액</FormLabel>
        <PresetRow
          value={form.financialAssetsKrw}
          onChange={(v) => setField('financialAssetsKrw', v)}
          presets={ASSET_PRESETS}
        />
        <div className="mt-1 mono text-[14px] font-semibold text-[var(--ink)]">
          {fmtShortWon(form.financialAssetsKrw)}
        </div>
        <label className="mt-3 flex items-center gap-2 text-[13px] text-[var(--ink-muted)]">
          <input
            type="checkbox"
            checked={form.hasAssetProof}
            onChange={(e) => setField('hasAssetProof', e.target.checked)}
          />
          금융자산 잔고 증명 보유 (업로드 placeholder)
        </label>
      </div>

      <div className="mt-5 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3 text-[12px]">
        {meetsCriteria ? (
          <span className="text-[var(--success)]">
            ✓ K-AC 자격 기준 충족 (소득 1억+ 또는 금융자산 5억+)
          </span>
        ) : (
          <span className="text-[var(--danger)]">
            ✕ 자격 기준 미충족 — 둘 중 하나는 만족해야 합니다.
          </span>
        )}
      </div>
    </Stepper>
  );
}
