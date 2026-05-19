import { TextInput } from '@/components/ui/text-input';
import { FormLabel } from '@/components/ui/form-label';
import { Stepper, ChoiceChip, type StepProps } from './shared';

const DOMAIN_OPTIONS = ['AI Agent', 'B2B SaaS', 'Vertical AI', 'Creator', 'Fintech', 'Healthcare', 'Climate', '기타'];

export function Step3Experience({ form, setField }: StepProps) {
  return (
    <Stepper title="투자 경험" subtitle="과거 스타트업 또는 펀드 LP 투자 이력. 선택적 공개.">
      <FormLabel>과거 투자 건수</FormLabel>
      <TextInput
        type="number"
        min={0}
        value={form.priorInvestments}
        onChange={(e) => setField('priorInvestments', Number(e.target.value))}
        variant="mono"
      />
      <div className="mt-4">
        <FormLabel>EXIT 경험 건수</FormLabel>
        <TextInput
          type="number"
          min={0}
          value={form.priorExits}
          onChange={(e) => setField('priorExits', Number(e.target.value))}
          variant="mono"
        />
      </div>
      <div className="mt-4">
        <FormLabel>선호 도메인</FormLabel>
        <div className="flex flex-wrap gap-1.5">
          {DOMAIN_OPTIONS.map((d) => (
            <ChoiceChip
              key={d}
              active={form.preferredDomain === d}
              onClick={() => setField('preferredDomain', d)}
              size="sm"
            >
              {d}
            </ChoiceChip>
          ))}
        </div>
      </div>
    </Stepper>
  );
}
