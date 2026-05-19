'use client';

import { fmtShortWon } from '@/lib/formatters';
import { useFundForm } from '../use-fund-form';
import { Calc, WizardSlider } from '../wizard-atoms';

export function Step3Sizing() {
  const { state, set } = useFundForm();
  const gpStakePct = state.targetSize > 0 ? (state.gpCommittedKrw / state.targetSize) * 100 : 0;
  const gpStakeOk = gpStakePct >= 3;
  return (
    <div className="space-y-6">
      <WizardSlider
        label="목표 결성액"
        value={fmtShortWon(state.targetSize)}
        min={500_000_000}
        max={30_000_000_000}
        step={100_000_000}
        current={state.targetSize}
        onChange={(v) => set('targetSize', v)}
        footer="₩5억 ~ ₩300억"
      />
      <div className="grid grid-cols-2 gap-5">
        <WizardSlider
          label="최소 약정"
          value={fmtShortWon(state.minCheck)}
          min={10_000_000}
          max={500_000_000}
          step={10_000_000}
          current={state.minCheck}
          onChange={(v) => set('minCheck', v)}
          footer="₩1천만 ~ ₩5억"
        />
        <WizardSlider
          label="최대 약정"
          value={fmtShortWon(state.maxCheck)}
          min={50_000_000}
          max={2_000_000_000}
          step={50_000_000}
          current={state.maxCheck}
          onChange={(v) => set('maxCheck', v)}
          footer="₩5천만 ~ ₩20억"
        />
      </div>
      <div className="grid grid-cols-3 gap-5">
        <WizardSlider
          label="존속기간 (월)"
          value={`${state.durationMonths}개월`}
          min={24}
          max={84}
          step={6}
          current={state.durationMonths}
          onChange={(v) => set('durationMonths', v)}
          footer="24~84개월"
        />
        <WizardSlider
          label="RBI cap"
          value={`${state.rbiCapMultiple.toFixed(1)}x`}
          min={1.0}
          max={3.0}
          step={0.1}
          current={state.rbiCapMultiple}
          onChange={(v) => set('rbiCapMultiple', v)}
          footer="1.0~3.0x (default 1.5)"
        />
        <WizardSlider
          label="결성 D-day"
          value={`D-${state.targetCloseDays}일`}
          min={14}
          max={84}
          step={7}
          current={state.targetCloseDays}
          onChange={(v) => set('targetCloseDays', v)}
          footer="2주~12주"
        />
      </div>
      <div>
        <WizardSlider
          label="LP 한도"
          value={`${state.maxLps}명`}
          min={5}
          max={49}
          step={1}
          current={state.maxLps}
          onChange={(v) => set('maxLps', v)}
          footer="자본시장법상 49인 한도"
        />
      </div>

      {/* P1-5 — GP 출자비중 (KBAN 표준규약 제9조: 3% 이상) */}
      <div>
        <WizardSlider
          label={`GP 본인 약정액 ${gpStakeOk ? '✓' : '⚠'}`}
          value={`${fmtShortWon(state.gpCommittedKrw)} (${gpStakePct.toFixed(2)}%)`}
          min={Math.max(1_000_000, Math.floor(state.targetSize * 0.03))}
          max={Math.max(state.targetSize, 1_000_000)}
          step={1_000_000}
          current={Math.min(state.gpCommittedKrw, Math.max(state.targetSize, 1_000_000))}
          onChange={(v) => set('gpCommittedKrw', v)}
          footer={
            gpStakeOk
              ? `KBAN 표준규약 제9조 충족 (목표 결성액의 3% 이상)`
              : `목표 결성액의 3% 이상 필수 — 현재 ${gpStakePct.toFixed(2)}%`
          }
        />
      </div>

      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">자동 계산</div>
        <div className="grid grid-cols-2 gap-3 text-[12.5px]">
          <Calc
            label="평균 약정 / LP"
            value={fmtShortWon(state.targetSize / Math.max(1, state.maxLps))}
          />
          <Calc
            label="목표 LP 수 (평균 ₩1억 가정)"
            value={`${Math.ceil(state.targetSize / 100_000_000)}명`}
          />
          <Calc
            label="RBI 분배 cap (per LP at min)"
            value={fmtShortWon(state.minCheck * state.rbiCapMultiple)}
          />
          <Calc label="존속기간" value={`${Math.round(state.durationMonths / 12)}년`} />
          <Calc
            label="GP 출자비중"
            value={`${gpStakePct.toFixed(2)}% ${gpStakeOk ? '✓' : '⚠ <3%'}`}
          />
          <Calc
            label="LP 모집 가능 금액"
            value={fmtShortWon(Math.max(0, state.targetSize - state.gpCommittedKrw))}
          />
        </div>
      </div>
    </div>
  );
}
