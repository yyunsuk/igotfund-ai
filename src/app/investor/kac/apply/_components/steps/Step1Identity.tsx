import { TextInput } from '@/components/ui/text-input';
import { FormLabel } from '@/components/ui/form-label';
import { Stepper, type StepProps } from './shared';

export function Step1Identity({ form, setField }: StepProps) {
  return (
    <Stepper title="본인 정보" subtitle="휴대전화는 GP-LP 연락 보조용으로 사용됩니다.">
      <FormLabel>휴대전화</FormLabel>
      <TextInput
        type="tel"
        value={form.phone}
        onChange={(e) => setField('phone', e.target.value)}
        placeholder="010-1234-5678"
      />
      <div className="mt-4">
        <FormLabel>출생연도</FormLabel>
        <TextInput
          type="number"
          min={1940}
          max={2010}
          value={form.birthYear}
          onChange={(e) => setField('birthYear', Number(e.target.value))}
          variant="mono"
        />
      </div>
    </Stepper>
  );
}
