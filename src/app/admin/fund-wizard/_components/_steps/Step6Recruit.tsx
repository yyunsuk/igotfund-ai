'use client';

// V3-5/V3-7 — Step 6: LP 모집 + 자본시장법 49인 자동 차단 + 청약권유 LLM 검수 + 3채널 분기.
// Step 6Recruit는 기존 Step5Recruit의 9-step 번호 재정렬. 49인 한도는 context.remainingLpSeats 기반.
// V0.3 PRD Step 4·5 — LP 3채널 분기(자기/매칭/K-AC) + 청약권유 LLM 검수(critical 차단).
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';
import { seatTone } from '@/lib/forty-nine/check';
import type { SuasionScanResult } from '@/app/admin/lp-crm/_lib/suasion-scan';
import { useFundForm } from '../use-fund-form';
import { Stat } from '../wizard-atoms';
import { LP_RECRUIT_CHANNELS } from '../wizard-constants';

function solicitationPillTone(scan: SuasionScanResult): 'success' | 'warn' | 'danger' {
  if (scan.issues.length === 0) return 'success';
  if (scan.issues.some((i) => i.severity === 'critical')) return 'danger';
  return 'warn';
}

// pct/overLimit → 카운터 색상 lookup. 4-단 ternary 평탄화.
function counterColorOf(overLimit: boolean, pct: number): string {
  if (overLimit) return 'var(--danger)';
  if (pct >= 90) return 'var(--try-amber)';
  if (pct >= 70) return 'var(--gp-trust)';
  return 'var(--primary)';
}

// severity → 이슈 카드 색상 매핑. JSX에서 동일 분기가 3번 반복되던 것을 단일 lookup으로.
const ISSUE_STYLE: Record<
  'critical' | 'high' | 'medium',
  { border: string; bg: string; fg: string }
> = {
  critical: { border: 'var(--danger)', bg: 'rgba(229,72,77,0.06)', fg: 'var(--danger)' },
  high: { border: 'var(--warning)', bg: 'rgba(245,159,0,0.06)', fg: 'var(--ink-muted)' },
  medium: { border: 'var(--hairline)', bg: 'var(--surface-1)', fg: 'var(--ink-muted)' },
};

export function Step6Recruit() {
  const { state, set, context, solicitationScan } = useFundForm();
  const { recruitedLps, maxLps, targetSize, channelMix, solicitationDraft } = state;
  const { remainingLpSeats, sixMonthLpCount } = context;

  // V3-7: 모집 가능 최대치는 maxLps와 잔여석 중 작은 값.
  const effectiveCap = Math.max(0, Math.min(maxLps, remainingLpSeats));
  const pct = effectiveCap > 0 ? Math.round((recruitedLps / effectiveCap) * 100) : 0;
  const estimatedRaised = effectiveCap > 0 ? recruitedLps * (targetSize / effectiveCap) : 0;
  const targetReached = recruitedLps >= effectiveCap && effectiveCap > 0;
  const minReached = recruitedLps >= 5;
  const overLimit = recruitedLps > remainingLpSeats;
  const counterColor = counterColorOf(overLimit, pct);

  return (
    <div className="space-y-5">
      {/* V3-7: 자본시장법 자동 검증 패널 */}
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="flex items-center gap-2 mb-2">
          <Pill tone={seatTone(remainingLpSeats)} dot>
            자본시장법 자동 검증
          </Pill>
          <span className="t-caption text-[var(--ink-tertiary)]">
            FR-A-24 — 6개월 합산 49인 한도
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-[12px]">
          <KvSmall k="GP 6개월 합산 LP" v={`${sixMonthLpCount}명`} />
          <KvSmall k="49인 한도 잔여석" v={`${Math.max(0, remainingLpSeats)}석`} highlight={remainingLpSeats <= 5} />
          <KvSmall k="이 펀드 모집 한도" v={`${effectiveCap}명`} />
        </div>
        {remainingLpSeats <= 0 && (
          <div className="mt-3 rounded-md border border-[var(--danger)] bg-[rgba(229,72,77,0.08)] p-2.5 text-[12px] text-[var(--danger)]">
            ✕ 49인 한도 도달 — 새 LP 모집 불가. 기존 LP만 재참여 가능하거나 Side SPV로 분할 결성하세요.
          </div>
        )}
      </div>

      <div className="text-center rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-6">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">이 펀드 모집 카운터</div>
        <div className="flex items-baseline justify-center gap-2">
          <div className="mono text-[64px] font-bold leading-none" style={{ color: counterColor }}>
            {recruitedLps}
          </div>
          <div className="text-[24px] text-[var(--ink-subtle)]">/ {effectiveCap}</div>
        </div>
        <div className="t-caption text-[var(--ink-tertiary)] mt-2">
          잔여 {Math.max(0, effectiveCap - recruitedLps)}석
        </div>
        <ProgressBar
          value={pct}
          size="md"
          tone={overLimit ? 'risk' : 'primary-amber'}
          trackTone="softer"
          transition
          className="mt-4"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="추정 모집액" value={fmtShortWon(estimatedRaised)} />
        <Stat
          label="평균 약정 / LP"
          value={fmtShortWon(targetSize / Math.max(1, effectiveCap))}
        />
        <Stat label="가용 LP 풀" value={`${context.availableLpPool}명`} />
        <Stat label="목표 진척" value={`${pct}%`} />
      </div>

      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">LP 모집 시뮬레이션</div>
        <p className="text-[12.5px] text-[var(--ink-muted)] leading-relaxed mb-3">
          실제 모집은 GP CRM에서 청약권유 발송 후 LP의 약정 수락으로 진행됩니다. 49인 한도 검증은 서버에서 한 번 더 수행됩니다.
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => set('recruitedLps', Math.max(0, recruitedLps - 1))}
            disabled={recruitedLps === 0}
          >
            − 1명
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => set('recruitedLps', Math.min(effectiveCap, recruitedLps + 1))}
            disabled={recruitedLps >= effectiveCap}
          >
            + 1명
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => set('recruitedLps', Math.min(effectiveCap, recruitedLps + 5))}
            disabled={recruitedLps >= effectiveCap}
          >
            + 5명
          </Button>
          <div className="flex-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => set('recruitedLps', effectiveCap)}
            disabled={recruitedLps >= effectiveCap || effectiveCap === 0}
          >
            한도까지
          </Button>
        </div>
      </div>

      {/* V0.3 PRD Step 4 — LP 모집 3채널 분배 */}
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="flex items-center gap-2 mb-2">
          <Pill tone="gp">3채널</Pill>
          <span className="t-eyebrow text-[var(--ink-tertiary)]">LP 모집 채널 분배 (합산 100%)</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {LP_RECRUIT_CHANNELS.map((c) => {
            const pctVal = channelMix[c.key as keyof typeof channelMix];
            const headcount = Math.round((recruitedLps * pctVal) / 100);
            return (
              <div
                key={c.key}
                className="rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] p-3"
              >
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-[12.5px] font-medium">{c.label}</span>
                  <span className="mono text-[14px] font-semibold text-[var(--gp-trust)]">{pctVal}%</span>
                </div>
                <p className="t-caption text-[var(--ink-subtle)] mb-2 leading-relaxed">{c.hint}</p>
                <div className="flex items-center gap-1.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pctVal}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      set('channelMix', { ...channelMix, [c.key]: v });
                    }}
                    className="flex-1 accent-[var(--gp-trust)]"
                  />
                  <span className="mono t-caption text-[var(--ink-tertiary)] w-[44px] text-right">
                    ~{headcount}명
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="t-caption text-[var(--ink-tertiary)] mt-2">
          합산: {Object.values(channelMix).reduce((a, b) => a + b, 0)}% (100%가 권장. GP CRM에서 실 발송 시 분배 비율로 우선 추천).
        </p>
      </div>

      {/* V0.3 PRD Step 5 — 청약권유 LLM 검수 */}
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="flex items-center gap-2 mb-2">
          <Pill tone="lavender">청약권유 LLM 검수</Pill>
          <span className="t-eyebrow text-[var(--ink-tertiary)]">
            자본시장법 금지 표현 실시간 차단 (FR-A-07)
          </span>
        </div>
        <p className="text-[12.5px] text-[var(--ink-muted)] leading-relaxed mb-2">
          LP에게 발송할 청약권유 메시지 초안을 작성하세요. critical 키워드(원금 보장·수익 보장 등) 감지 시 다음 단계 진행이 차단됩니다.
          빈 칸으로 두면 GP CRM에서 펀드별 표준 청약권유로 자동 채워집니다.
        </p>
        <textarea
          value={solicitationDraft}
          onChange={(e) => set('solicitationDraft', e.target.value)}
          rows={5}
          placeholder={`예시:\n${state.name || '본 펀드'}는 AI Agent 도메인 1인 창업가 분산 펀드입니다.\nLP 약정 단위 ${fmtShortWon(state.minCheck)}~${fmtShortWon(state.maxCheck)}, 존속 ${Math.round(state.durationMonths / 12)}년.\n자세한 thesis와 분배 구조는 약정서와 펀드 페이지에서 확인 가능합니다.`}
          className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2 text-[12.5px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--primary)] focus:outline-none font-mono leading-relaxed resize-y"
        />
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <Pill tone={solicitationPillTone(solicitationScan)} dot>
            risk {solicitationScan.riskScore}
          </Pill>
          <span className="t-caption text-[var(--ink-tertiary)]">{solicitationScan.suggestion}</span>
        </div>
        {solicitationScan.issues.length > 0 && (
          <ul className="mt-2 space-y-1 text-[11.5px]">
            {solicitationScan.issues.map((iss, idx) => {
              const style = ISSUE_STYLE[iss.severity];
              return (
                <li
                  key={`${iss.start}-${idx}`}
                  className="rounded-md border px-2 py-1.5"
                  style={{ borderColor: style.border, background: style.bg, color: style.fg }}
                >
                  <strong className="mono">[{iss.severity}]</strong> &ldquo;{iss.phrase}&rdquo; — {iss.reason}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {targetReached && (
        <div className="rounded-lg border border-[var(--success)] bg-[rgba(81,194,143,0.1)] p-3.5 text-[13px] text-[var(--success)]">
          ✓ {effectiveCap}인 모집 완료 — Step 7 e-서명으로 진행
        </div>
      )}
      {!targetReached && minReached && (
        <div className="rounded-lg border border-[var(--gp-trust)] bg-[rgba(139,92,246,0.1)] p-3.5 text-[13px] text-[var(--gp-trust)]">
          ◎ 최소 결성 가능 (5명+) — 추가 모집 후 진행 가능
        </div>
      )}
      {!minReached && (
        <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5 text-[13px] text-[var(--ink-muted)]">
          ⚠ 최소 5명 모집 후 e-서명/KVIC 신청 가능
        </div>
      )}
    </div>
  );
}

function KvSmall({ k, v, highlight }: { k: string; v: string; highlight?: boolean }) {
  return (
    <div className="rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{k}</div>
      <div
        className="mono mt-0.5 text-[14px] font-semibold"
        style={{ color: highlight ? 'var(--warning)' : 'var(--ink)' }}
      >
        {v}
      </div>
    </div>
  );
}
