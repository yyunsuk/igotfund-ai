import { FormLabel } from '@/components/ui/form-label';
import { fmtShortWon } from '@/lib/formatters';
import { Stepper, PresetRow, ChoiceChip, type StepProps } from './shared';

const CHECK_PRESETS = [
  { label: '1천만원', value: 10_000_000 },
  { label: '3천만원', value: 30_000_000 },
  { label: '5천만원', value: 50_000_000 },
  { label: '1억', value: 100_000_000 },
  { label: '3억', value: 300_000_000 },
];

const CAPACITY_PRESETS = [
  { label: '5천만원', value: 50_000_000 },
  { label: '1억', value: 100_000_000 },
  { label: '3억', value: 300_000_000 },
  { label: '5억', value: 500_000_000 },
  { label: '10억+', value: 1_000_000_000 },
];

const DURATIONS = [36, 60, 84, 120];

export function Step4Preferences({ form, setField }: StepProps) {
  return (
    <Stepper
      title="체크 사이즈·존속기간 선호"
      subtitle="GP가 펀드 결성 시 매칭 알고리즘에 반영합니다."
    >
      <FormLabel>1회 약정 typical check</FormLabel>
      <PresetRow
        value={form.typicalCheckKrw}
        onChange={(v) => setField('typicalCheckKrw', v)}
        presets={CHECK_PRESETS}
      />
      <div className="mt-1 mono text-[14px] font-semibold text-[var(--ink)]">
        {fmtShortWon(form.typicalCheckKrw)}
      </div>

      <div className="mt-5">
        <FormLabel>존속기간 선호 (개월)</FormLabel>
        <div className="flex gap-2">
          {DURATIONS.map((m) => (
            <ChoiceChip
              key={m}
              active={form.durationMonths === m}
              onClick={() => setField('durationMonths', m)}
            >
              {m / 12}년
            </ChoiceChip>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <FormLabel>1년 약정 가능 capacity</FormLabel>
        <PresetRow
          value={form.yearlyCapacityKrw}
          onChange={(v) => setField('yearlyCapacityKrw', v)}
          presets={CAPACITY_PRESETS}
        />
        <div className="mt-1 mono text-[14px] font-semibold text-[var(--ink)]">
          {fmtShortWon(form.yearlyCapacityKrw)}
        </div>
      </div>
    </Stepper>
  );
}
