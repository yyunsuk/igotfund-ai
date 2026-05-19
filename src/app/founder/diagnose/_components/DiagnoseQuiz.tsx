'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import * as RadixSlider from '@radix-ui/react-slider';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { fmtShortWon } from '@/lib/formatters';
import { SCENARIO_SHORT } from '@/lib/labels';
import {
  classifyFounder,
  DOMAIN_OPTIONS,
  FUNDING_PRESETS,
  type DiagnoseAnswers,
} from '../_lib/classify';
import { saveDiagnose } from '../_lib/actions';

export function DiagnoseQuiz() {
  const [step, setStep] = useState(0); // 0..5 (5 is the result)
  const [answers, setAnswers] = useState<DiagnoseAnswers>({
    hasRevenue: false,
    monthlyRevenueKrw: 0,
    hasCorp: false,
    hasMvp: false,
    hasTrackRecord: false,
    domain: 'AI Agent',
    neededFundingKrw: 200_000_000,
  });

  const result = useMemo(() => classifyFounder(answers), [answers]);

  const totalSteps = 6; // 5 questions + 1 result
  const progress = Math.round((step / (totalSteps - 1)) * 100);

  function next() {
    if (step < totalSteps - 1) setStep(step + 1);
  }
  function back() {
    if (step > 0) setStep(step - 1);
  }
  function reset() {
    setStep(0);
    setAnswers({
      hasRevenue: false,
      monthlyRevenueKrw: 0,
      hasCorp: false,
      hasMvp: false,
      hasTrackRecord: false,
      domain: 'AI Agent',
      neededFundingKrw: 200_000_000,
    });
  }

  return (
    <Card className="p-6">
      {/* progress bar */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between mb-2">
          <span className="t-eyebrow text-[var(--ink-tertiary)]">
            {step < totalSteps - 1 ? `질문 ${step + 1}/5` : '결과'}
          </span>
          <span className="mono text-[12px] text-[var(--ink-subtle)]">{progress}%</span>
        </div>
        <ProgressBar value={progress} tone="amber-primary" transition />
      </div>

      {/* questions */}
      {step === 0 && (
        <Question
          title="현재 매출이 있나요?"
          subtitle="월매출 1원이라도 발생하면 '있음'으로 답해주세요."
        >
          <div className="grid grid-cols-2 gap-3">
            <Choice
              active={answers.hasRevenue}
              onClick={() => setAnswers({ ...answers, hasRevenue: true })}
              icon="✓"
              label="매출 있음"
              desc="구독, 단건 결제 등"
            />
            <Choice
              active={!answers.hasRevenue}
              onClick={() => setAnswers({ ...answers, hasRevenue: false, monthlyRevenueKrw: 0 })}
              icon="✕"
              label="매출 없음"
              desc="MVP·아이디어 단계"
            />
          </div>
          {answers.hasRevenue && (
            <div className="mt-5">
              <Label>월매출 (대략)</Label>
              <RadixSlider.Root
                min={0}
                max={100_000_000}
                step={500_000}
                value={[answers.monthlyRevenueKrw]}
                onValueChange={(v) => setAnswers({ ...answers, monthlyRevenueKrw: v[0] })}
                className="relative flex items-center select-none touch-none w-full h-5"
              >
                <RadixSlider.Track className="relative h-1.5 grow rounded-full bg-[var(--surface-2)]">
                  <RadixSlider.Range
                    className="absolute h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg, var(--primary), var(--try-amber))' }}
                  />
                </RadixSlider.Track>
                <RadixSlider.Thumb
                  className="block h-5 w-5 rounded-full bg-white border-2 cursor-grab active:cursor-grabbing"
                  style={{ borderColor: 'var(--try-amber)' }}
                />
              </RadixSlider.Root>
              <div className="mt-2 mono text-[16px] font-semibold text-[var(--ink)]">
                {answers.monthlyRevenueKrw === 0
                  ? '월 ₩0'
                  : `월 ${fmtShortWon(answers.monthlyRevenueKrw)}`}
              </div>
            </div>
          )}
        </Question>
      )}

      {step === 1 && (
        <Question title="법인이 있나요?" subtitle="개인사업자가 아닌 (주식회사/유한회사)">
          <div className="grid grid-cols-2 gap-3">
            <Choice
              active={answers.hasCorp}
              onClick={() => setAnswers({ ...answers, hasCorp: true })}
              icon="✓"
              label="법인 있음"
              desc="(주)이나 (유) 형태"
            />
            <Choice
              active={!answers.hasCorp}
              onClick={() => setAnswers({ ...answers, hasCorp: false })}
              icon="✕"
              label="법인 없음"
              desc="개인 또는 미설립"
            />
          </div>
          {!answers.hasCorp && (
            <div className="mt-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3 text-[12px] text-[var(--ink-muted)]">
              ✦ 법인 미보유여도 GP가 RBI 또는 SAFE로 투자 후 법인 설립을 함께 진행 가능합니다.
            </div>
          )}
        </Question>
      )}

      {step === 2 && (
        <Question title="MVP 또는 베타 제품이 있나요?" subtitle="실제 사용자가 써볼 수 있는 형태">
          <div className="grid grid-cols-2 gap-3">
            <Choice
              active={answers.hasMvp}
              onClick={() => setAnswers({ ...answers, hasMvp: true })}
              icon="◆"
              label="MVP 있음"
              desc="Public/Private beta"
            />
            <Choice
              active={!answers.hasMvp}
              onClick={() => setAnswers({ ...answers, hasMvp: false })}
              icon="○"
              label="기획/디자인 단계"
              desc="제품 미구현"
            />
          </div>
        </Question>
      )}

      {step === 3 && (
        <Question
          title="과거 트랙레코드가 있나요?"
          subtitle="EXIT 경험, 대기업 임원, 인지된 도메인 전문가, 의미있는 팔로워 등"
        >
          <div className="grid grid-cols-2 gap-3">
            <Choice
              active={answers.hasTrackRecord}
              onClick={() => setAnswers({ ...answers, hasTrackRecord: true })}
              icon="★"
              label="있음"
              desc="EXIT/대기업/도메인 전문"
            />
            <Choice
              active={!answers.hasTrackRecord}
              onClick={() => setAnswers({ ...answers, hasTrackRecord: false })}
              icon="—"
              label="첫 창업 또는 신규 도메인"
              desc="conviction 기반"
            />
          </div>
        </Question>
      )}

      {step === 4 && (
        <Question
          title="도메인과 필요 자금"
          subtitle="GP 매칭에 사용됩니다. 정확한 금액 아니어도 OK."
        >
          <Label>도메인</Label>
          <div className="mb-5 flex flex-wrap gap-1.5">
            {DOMAIN_OPTIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setAnswers({ ...answers, domain: d })}
                className={`px-3 py-1.5 text-[12px] rounded-md border transition-colors ${
                  answers.domain === d
                    ? 'border-[var(--try-amber)] bg-[rgba(251,191,36,0.12)] text-[var(--try-amber)]'
                    : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-subtle)] hover:text-[var(--ink)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <Label>필요 자금</Label>
          <div className="mb-3 grid grid-cols-2 md:grid-cols-4 gap-2">
            {FUNDING_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setAnswers({ ...answers, neededFundingKrw: p.value })}
                className={`rounded-md border p-2 text-[11.5px] transition-colors ${
                  answers.neededFundingKrw === p.value
                    ? 'border-[var(--primary)] bg-[rgba(94,106,210,0.1)] text-[var(--primary)]'
                    : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink-subtle)] hover:text-[var(--ink)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mt-3 mono text-[16px] font-semibold text-[var(--ink)]">
            {fmtShortWon(answers.neededFundingKrw)}
          </div>
        </Question>
      )}

      {step === 5 && (
        <ResultPanel result={result} answers={answers} onReset={reset} />
      )}

      {/* nav */}
      {step < 5 && (
        <div className="mt-6 flex items-center justify-between">
          <Button variant="ghost" size="md" onClick={back} disabled={step === 0}>
            ← 이전
          </Button>
          <Button variant="primary" size="md" onClick={next}>
            {step === 4 ? '결과 보기 →' : '다음 →'}
          </Button>
        </div>
      )}
    </Card>
  );
}

function Question({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="t-card-title text-[18px]">{title}</h3>
      {subtitle && <p className="t-caption text-[var(--ink-subtle)] mt-1.5 mb-5">{subtitle}</p>}
      {children}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">{children}</div>;
}

function Choice({
  active,
  onClick,
  icon,
  label,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  label: string;
  desc: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-lg border p-4 transition-colors ${
        active
          ? 'border-[var(--try-amber)] bg-[rgba(251,191,36,0.08)]'
          : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]'
      }`}
    >
      <div className="flex items-center gap-2 mb-1">
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold"
          style={{
            background: active ? 'var(--try-amber)' : 'var(--surface-3)',
            color: active ? '#fff' : 'var(--ink-muted)',
          }}
        >
          {icon}
        </span>
        <span className="text-[14px] font-medium text-[var(--ink)]">{label}</span>
      </div>
      <p className="t-caption text-[var(--ink-subtle)] ml-9">{desc}</p>
    </button>
  );
}

function ResultPanel({
  result,
  answers,
  onReset,
}: {
  result: ReturnType<typeof classifyFounder>;
  answers: DiagnoseAnswers;
  onReset: () => void;
}) {
  const matchUrl = `/founder/gp-match?case=${result.case}&domain=${encodeURIComponent(answers.domain)}&fund=${answers.neededFundingKrw}`;
  return (
    <div>
      <div className="text-center rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-6">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">분류 결과</div>
        <h3
          className="t-display-md mb-2"
          style={{ color: result.caseColor }}
        >
          {result.caseLabel}
        </h3>
        <p className="text-[13px] text-[var(--ink-muted)] max-w-[480px] mx-auto leading-relaxed">
          {result.caseDescription}
        </p>
        <div className="mt-4 inline-flex items-center gap-2">
          <Pill tone="lavender">{result.recommendedRoundType}</Pill>
          <span className="t-caption text-[var(--ink-tertiary)]">분류 신뢰도</span>
          <span
            className="mono text-[14px] font-semibold"
            style={{ color: result.caseColor }}
          >
            {result.fitScore}/100
          </span>
        </div>
      </div>

      {/* reasoning */}
      <div className="mt-5">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">근거</div>
        <ul className="space-y-1.5 text-[13px] text-[var(--ink-muted)]">
          {result.reasoning.map((r, i) => (
            <li key={i} className="flex items-baseline gap-2">
              <span style={{ color: result.caseColor }}>•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* recommended scenarios */}
      <div className="mt-5">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">적합한 GP 시나리오</div>
        <div className="flex flex-wrap gap-1.5">
          {result.recommendedScenarios.map((s) => (
            <Pill key={s} tone="gp" dot>
              {SCENARIO_SHORT[s] ?? s}
            </Pill>
          ))}
        </div>
      </div>

      {/* CTA */}
      <form action={saveDiagnose} className="mt-6 space-y-3">
        <input type="hidden" name="case" value={result.case} />
        <input type="hidden" name="domain" value={answers.domain} />
        <input type="hidden" name="neededFunding" value={String(answers.neededFundingKrw)} />
        <input type="hidden" name="monthlyRevenue" value={String(answers.monthlyRevenueKrw)} />
        <input type="hidden" name="hasCorp" value={answers.hasCorp ? '1' : '0'} />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full justify-center"
        >
          이 분류로 내 프로필 저장하고 회사 정보 작성 →
        </Button>
      </form>
      <div className="mt-2 flex gap-2">
        <Button asChild variant="secondary" size="md" className="flex-1 justify-center">
          <Link href={matchUrl}>저장 없이 GP 매칭 미리보기</Link>
        </Button>
        <Button variant="ghost" size="md" onClick={onReset}>
          다시 진단
        </Button>
      </div>

      <p className="mt-4 t-caption text-[var(--ink-tertiary)] text-center">
        ✦ 저장하면 매물 초안이 자동 생성되며, 회사 프로필 페이지에서 마저 편집할 수 있습니다.
      </p>
    </div>
  );
}
