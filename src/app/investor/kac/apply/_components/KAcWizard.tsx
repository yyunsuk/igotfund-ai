'use client';

import { useState, useTransition } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { submitKAcApplication, type KAcSubmissionRaw } from '../_lib/actions';
import { Step1Identity } from './steps/Step1Identity';
import { Step2Assets } from './steps/Step2Assets';
import { Step3Experience } from './steps/Step3Experience';
import { Step4Preferences } from './steps/Step4Preferences';
import { Step5Terms } from './steps/Step5Terms';
import type { SetField } from './steps/shared';

const TOTAL_STEPS = 5;

export type KAcWizardDefaults = Omit<
  KAcSubmissionRaw,
  'agreeRisk' | 'agreeLockup' | 'agreeGpEntrust' | 'agreeKac'
>;

export function KAcWizard({
  defaults,
  errorParam,
}: {
  defaults?: KAcWizardDefaults;
  errorParam?: string;
}) {
  const [step, setStep] = useState(1);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<KAcSubmissionRaw>({
    phone: defaults?.phone ?? '',
    birthYear: defaults?.birthYear ?? 1985,
    annualIncomeKrw: defaults?.annualIncomeKrw ?? 150_000_000,
    financialAssetsKrw: defaults?.financialAssetsKrw ?? 1_000_000_000,
    hasIncomeProof: defaults?.hasIncomeProof ?? false,
    hasAssetProof: defaults?.hasAssetProof ?? false,
    priorInvestments: defaults?.priorInvestments ?? 0,
    priorExits: defaults?.priorExits ?? 0,
    preferredDomain: defaults?.preferredDomain ?? 'AI Agent',
    typicalCheckKrw: defaults?.typicalCheckKrw ?? 50_000_000,
    durationMonths: defaults?.durationMonths ?? 60,
    yearlyCapacityKrw: defaults?.yearlyCapacityKrw ?? 300_000_000,
    agreeRisk: false,
    agreeLockup: false,
    agreeGpEntrust: false,
    agreeKac: false,
  });

  const setField: SetField = (key, value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const stepProps = { form, setField };
  const progress = Math.round((step / TOTAL_STEPS) * 100);

  const meetsCriteria =
    form.annualIncomeKrw >= 100_000_000 || form.financialAssetsKrw >= 500_000_000;
  const allAgreed =
    form.agreeRisk && form.agreeLockup && form.agreeGpEntrust && form.agreeKac;

  function next() {
    if (step < TOTAL_STEPS) setStep(step + 1);
  }
  function back() {
    if (step > 1) setStep(step - 1);
  }
  function onSubmit() {
    startTransition(() => {
      submitKAcApplication(form);
    });
  }

  return (
    <Card className="p-6">
      <div className="mb-6">
        <div className="flex items-baseline justify-between mb-2">
          <span className="t-eyebrow text-[var(--ink-tertiary)]">단계 {step}/{TOTAL_STEPS}</span>
          <span className="mono text-[12px] text-[var(--ink-subtle)]">{progress}%</span>
        </div>
        <ProgressBar value={progress} tone="primary" transition />
      </div>

      {errorParam === 'criteria' && (
        <div className="mb-5 rounded-md border border-[rgba(231,76,76,0.4)] bg-[rgba(231,76,76,0.06)] p-3 text-[12px] text-[var(--danger)]">
          K-AC 자격 기준에 미충족합니다. 연소득 1억+ 또는 금융자산 5억+이 필요합니다.
        </div>
      )}
      {errorParam === 'terms' && (
        <div className="mb-5 rounded-md border border-[rgba(231,76,76,0.4)] bg-[rgba(231,76,76,0.06)] p-3 text-[12px] text-[var(--danger)]">
          필수 약관에 모두 동의해야 신청이 완료됩니다.
        </div>
      )}

      {step === 1 && <Step1Identity {...stepProps} />}
      {step === 2 && <Step2Assets {...stepProps} />}
      {step === 3 && <Step3Experience {...stepProps} />}
      {step === 4 && <Step4Preferences {...stepProps} />}
      {step === 5 && <Step5Terms {...stepProps} />}

      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" size="md" onClick={back} disabled={step === 1 || pending}>
          ← 이전
        </Button>
        {step < TOTAL_STEPS ? (
          <Button variant="primary" size="md" onClick={next}>
            다음 →
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            onClick={onSubmit}
            disabled={!meetsCriteria || !allAgreed || pending}
          >
            {pending ? '제출 중...' : 'K-AC 신청 제출'}
          </Button>
        )}
      </div>
    </Card>
  );
}
