'use client';

import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { SCENARIO_SHORT } from '@/lib/labels';
import { seatTone } from '@/lib/forty-nine/check';
import {
  FundFormProvider,
  useFundForm,
  type WizardContextInfo,
} from './use-fund-form';
import { STEPS, TOTAL_STEPS } from './wizard-constants';
import { Step1Track } from './_steps/Step1Track';
import { Step2Thesis } from './_steps/Step2Thesis';
import { Step3Sizing } from './_steps/Step3Sizing';
import { Step4Docs } from './_steps/Step4Docs';
import { Step5Terms } from './_steps/Step5Terms';
import { Step6Recruit } from './_steps/Step6Recruit';
import { Step7Esign } from './_steps/Step7Esign';
import { Step8Kvic } from './_steps/Step8Kvic';
import { Step9Submit } from './_steps/Step9Submit';

export function WizardView(context: WizardContextInfo) {
  return (
    <FundFormProvider context={context}>
      <WizardLayout />
    </FundFormProvider>
  );
}

function WizardLayout() {
  const { state, goTo, next, back, canForward, forwardBlockedReason, context, solicitationScan } =
    useFundForm();
  const { step } = state;
  const currentStep = STEPS[step - 1];

  // V0.3 PRD W10 — 라이브 자본시장법 검증 신호 (49인·청약권유·단일 GP 창구)
  const soliCritical = solicitationScan.issues.some((i) => i.severity === 'critical');
  const compliance = {
    fortyNine: seatTone(context.remainingLpSeats),
    solicitation: soliCritical ? ('danger' as const) : ('success' as const),
    singleGp: 'success' as const,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="lg:sticky lg:top-6 self-start space-y-1">
        {STEPS.map((s) => {
          const done = s.n < step;
          const active = s.n === step;
          return (
            <button
              key={s.n}
              onClick={() => goTo(s.n)}
              disabled={s.n > step}
              className={`w-full flex items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                active
                  ? 'border-[var(--gp-trust)] bg-[var(--surface-2)]'
                  : done
                    ? 'border-[var(--hairline)] bg-[var(--canvas)] hover:bg-[var(--surface-1)]'
                    : 'border-[var(--hairline)] bg-[var(--surface-1)] opacity-55'
              }`}
            >
              <span
                className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                style={{
                  background: active
                    ? 'var(--gp-trust)'
                    : done
                      ? 'var(--success)'
                      : 'var(--surface-3)',
                  color: active || done ? '#fff' : 'var(--ink-tertiary)',
                }}
              >
                {done ? '✓' : s.n}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium text-[var(--ink)] flex items-center gap-1.5">
                  {s.label}
                  {active && (
                    <span className="mono text-[10px] text-[var(--gp-trust)]">
                      ⏱ {s.estimatedDays}
                    </span>
                  )}
                </div>
                <div className="t-caption text-[var(--ink-subtle)]">{s.desc}</div>
              </div>
            </button>
          );
        })}

        {/* V0.3 PRD W10 — 라이브 자본시장법 검증 패널 */}
        <div className="mt-4 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-3 space-y-1.5">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-0.5">⚖ 자본시장법 라이브</div>
          <ComplianceRow
            tone={compliance.fortyNine}
            label="49인·6m 합산"
            value={`잔여 ${Math.max(0, context.remainingLpSeats)}석`}
          />
          <ComplianceRow
            tone={compliance.solicitation}
            label="청약권유 표현"
            value={soliCritical ? `critical ${solicitationScan.riskScore}` : `risk ${solicitationScan.riskScore}`}
          />
          <ComplianceRow tone={compliance.singleGp} label="단일 GP 창구" value="GP 단독" />
        </div>

        {/* 현재 step manual fallback */}
        <div className="mt-2 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">↩ Manual fallback</div>
          <p className="t-caption text-[var(--ink-muted)] leading-relaxed">
            {currentStep.manualFallback}
          </p>
        </div>

        <div className="mt-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-3">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">GP</div>
          <div className="text-[13px] font-medium">{context.gpName}</div>
          {context.scenario && (
            <Pill tone="gp" className="mt-1">
              {SCENARIO_SHORT[context.scenario]}
            </Pill>
          )}
          <div className="mt-2 flex items-center gap-1.5 t-caption text-[var(--ink-subtle)]">
            {context.kacVerified ? (
              <Pill tone="success" dot>
                K-AC ✓
              </Pill>
            ) : (
              <Pill tone="danger">K-AC 미인증</Pill>
            )}
          </div>
          <div className="mt-2 t-caption text-[var(--ink-tertiary)]">
            활성 펀드 {context.activeFundCount}개 · LP 합산 {context.totalCommittedLps}명
          </div>
          <div className="mt-2 t-caption" style={{ color: context.remainingLpSeats <= 5 ? 'var(--warning)' : 'var(--ink-tertiary)' }}>
            49인 잔여 {Math.max(0, context.remainingLpSeats)}석 / 6m {context.sixMonthLpCount}명
          </div>
        </div>
      </aside>

      <div className="min-w-0 space-y-4">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Pill tone="gp">step {step}/{TOTAL_STEPS}</Pill>
            <h2 className="t-card-title">{STEPS[step - 1].label}</h2>
          </div>

          {step === 1 && <Step1Track />}
          {step === 2 && <Step2Thesis />}
          {step === 3 && <Step3Sizing />}
          {step === 4 && <Step4Docs />}
          {step === 5 && <Step5Terms />}
          {step === 6 && <Step6Recruit />}
          {step === 7 && <Step7Esign />}
          {step === 8 && <Step8Kvic />}
          {step === 9 && <Step9Submit />}
        </Card>

        {step < TOTAL_STEPS && (
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="md" onClick={back} disabled={step === 1}>
              ← 이전
            </Button>
            <div className="flex items-center gap-2 t-caption text-[var(--ink-tertiary)] max-w-[420px] text-right">
              {!canForward && forwardBlockedReason && <span>{forwardBlockedReason}</span>}
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={next}
              disabled={!canForward || step === TOTAL_STEPS}
            >
              다음 →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ComplianceRow({
  tone,
  label,
  value,
}: {
  tone: 'success' | 'warn' | 'danger';
  label: string;
  value: string;
}) {
  const color =
    tone === 'success'
      ? 'var(--success)'
      : tone === 'warn'
        ? 'var(--warning)'
        : 'var(--danger)';
  const dot = tone === 'success' ? '●' : tone === 'warn' ? '◐' : '✕';
  return (
    <div className="flex items-center justify-between text-[11.5px]">
      <span className="flex items-center gap-1.5 text-[var(--ink-muted)]">
        <span style={{ color }}>{dot}</span>
        {label}
      </span>
      <span className="mono text-[var(--ink-tertiary)]">{value}</span>
    </div>
  );
}
