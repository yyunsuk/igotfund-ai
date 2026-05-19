'use client';

// V3-5 — Step 7: e-서명 (GP 권한 위임 + LP 약정서 일괄).
// 실제 발송은 결성 후(V3-11) 모두싸인 API로 진행. 본 step은 발송 시뮬레이션 + 진행 추적.
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { ProgressBar } from '@/components/ui/progress-bar';
import { useFundForm } from '../use-fund-form';

export function Step7Esign() {
  const { state, set } = useFundForm();
  const { esignGpSigned, esignLpSentCount, esignLpTarget, recruitedLps } = state;

  // LP 모집 인원과 동기화 (recruitedLps 변경 시 esignLpTarget 자동 추종)
  const target = esignLpTarget || recruitedLps;
  const pct = target > 0 ? Math.round((esignLpSentCount / target) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-5">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">모두싸인 e-서명</div>
        <p className="text-[12.5px] text-[var(--ink-muted)] leading-relaxed">
          Step 4에서 자동 생성된 정관·약정서·방침서를 GP·LP에게 e-서명 요청 발송합니다.
          GP는 권한 위임 1건 / LP는 약정서 {target}건. 모두 완료되면 Step 8 KVIC 제출이 가능합니다.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Pill tone={esignGpSigned ? 'success' : 'warn'} dot>
              {esignGpSigned ? 'GP 서명 완료' : 'GP 서명 대기'}
            </Pill>
          </div>
          <h4 className="text-[13px] font-medium mb-1">GP 권한 위임 서명</h4>
          <p className="t-caption text-[var(--ink-subtle)] mb-3">
            정관·투자방침서 위임 일괄 1건
          </p>
          <Button
            variant={esignGpSigned ? 'ghost' : 'primary'}
            size="sm"
            onClick={() => set('esignGpSigned', !esignGpSigned)}
          >
            {esignGpSigned ? '✓ 서명 완료 — 취소' : 'GP 서명 시뮬레이션'}
          </Button>
        </div>

        <div className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Pill tone={esignLpSentCount >= target ? 'success' : 'gp'} dot>
              LP {esignLpSentCount}/{target}
            </Pill>
          </div>
          <h4 className="text-[13px] font-medium mb-1">LP 약정서 e-서명</h4>
          <p className="t-caption text-[var(--ink-subtle)] mb-2">
            모집된 LP 전원에게 약정서 발송·체결
          </p>
          <ProgressBar value={pct} size="sm" tone="primary-amber" trackTone="softer" className="mb-3" />
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => set('esignLpSentCount', Math.max(0, esignLpSentCount - 1))}
              disabled={esignLpSentCount === 0}
            >
              − 1
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => set('esignLpSentCount', Math.min(target, esignLpSentCount + 1))}
              disabled={esignLpSentCount >= target}
            >
              + 1 서명
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => set('esignLpSentCount', target)}
              disabled={esignLpSentCount >= target}
            >
              일괄 발송·체결
            </Button>
          </div>
        </div>
      </div>

      {esignGpSigned && esignLpSentCount >= target && target > 0 && (
        <div className="rounded-lg border border-[var(--success)] bg-[rgba(81,194,143,0.08)] p-3.5 text-[13px] text-[var(--success)]">
          ✓ GP·LP 전원 e-서명 완료 — Step 8 KVIC 제출 패키지로 진행
        </div>
      )}
      {!esignGpSigned && (
        <div className="rounded-lg border border-[var(--warning)] bg-[rgba(245,159,0,0.06)] p-3.5 text-[12.5px] text-[var(--warning)]">
          ⚠ GP 권한 위임 서명을 먼저 완료해야 합니다.
        </div>
      )}
    </div>
  );
}
