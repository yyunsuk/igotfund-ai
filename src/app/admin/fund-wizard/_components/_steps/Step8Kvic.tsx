'use client';

// V3-6 — Step 8: KVIC e-제출 패키지 생성 + 상태 추적.
// 결성 신고 패키지(JSON 메타 + 첨부 카탈로그)는 결성 완료 시 KvicSubmission 에 영속화된다.
import { Pill } from '@/components/ui/pill';
import { useFundForm } from '../use-fund-form';
import { KVIC_ITEMS } from '../wizard-constants';

export function Step8Kvic() {
  const { state, set, context } = useFundForm();
  const { kvicChecks, docs, esignGpSigned, esignLpSentCount, esignLpTarget } = state;
  const allChecked = Object.values(kvicChecks).every(Boolean);

  // 자동 체크 가능 여부 미리 안내
  const autoStatus: Record<string, { auto: boolean; hint: string }> = {
    articles: { auto: !!docs, hint: docs ? 'Step 4 AI 생성 완료' : 'Step 4 docs 생성 필요' },
    agreement: { auto: !!docs, hint: docs ? 'Step 4 AI 생성 완료' : 'Step 4 docs 생성 필요' },
    feeAgreement: { auto: !!docs, hint: docs ? 'Step 4 AI 생성 완료 (보수약정서)' : 'Step 4 docs 생성 필요' },
    investmentPlan: { auto: !!docs, hint: docs ? 'Step 4 AI 생성 완료' : 'Step 4 docs 생성 필요' },
    lpList: { auto: state.recruitedLps >= 5, hint: `Step 6 모집 ${state.recruitedLps}명` },
    gpAuth: { auto: esignGpSigned && esignLpSentCount >= esignLpTarget, hint: 'Step 7 e-서명' },
    kacFiles: { auto: context.kacVerified, hint: context.kacVerified ? 'GP K-AC 인증 ✓' : '선택' },
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="flex items-center gap-2 mb-2">
          <Pill tone="gp">KVIC e-제출 패키지</Pill>
        </div>
        <p className="text-[12.5px] text-[var(--ink-muted)] leading-relaxed">
          한국벤처투자(KVIC) 결성 신고 패키지. 결성 완료 시 <code>KvicSubmission</code>에 영속화되어
          관리자 페이지에서 다운로드·상태 추적이 가능합니다. 평균 처리 시간: 3~5영업일.
        </p>
      </div>

      <div className="space-y-2">
        {KVIC_ITEMS.map((item) => {
          const meta = autoStatus[item.key];
          return (
            <label
              key={item.key}
              className="flex items-start gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-3.5 cursor-pointer hover:bg-[var(--surface-2)]"
            >
              <input
                type="checkbox"
                checked={kvicChecks[item.key]}
                onChange={(e) =>
                  set('kvicChecks', { ...kvicChecks, [item.key]: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-[var(--hairline-strong)] bg-[var(--canvas)] checked:bg-[var(--gp-trust)] checked:border-[var(--gp-trust)] cursor-pointer"
              />
              <div className="flex-1">
                <div className="text-[13px] font-medium">{item.label}</div>
                <div className="t-caption text-[var(--ink-subtle)] mt-0.5">{item.desc}</div>
                {meta && (
                  <div
                    className="t-caption mt-0.5"
                    style={{ color: meta.auto ? 'var(--success)' : 'var(--ink-tertiary)' }}
                  >
                    {meta.auto ? '✓ ' : '○ '}
                    {meta.hint}
                  </div>
                )}
              </div>
              {kvicChecks[item.key] && (
                <Pill tone="success" dot>
                  준비 완료
                </Pill>
              )}
            </label>
          );
        })}
      </div>

      {!context.kacVerified && (
        <div className="rounded-lg border border-[var(--warning)] bg-[rgba(245,159,0,0.1)] p-3.5 text-[12.5px] text-[var(--warning)]">
          ⚠ GP K-AC 미인증 — KVIC 신청은 가능하나 LP에게 K-AC 인증 GP 표시는 적용 안 됨
        </div>
      )}
      {allChecked && (
        <div className="rounded-lg border border-[var(--success)] bg-[rgba(81,194,143,0.1)] p-3.5 text-[13px] text-[var(--success)]">
          ✓ 모든 서류 준비 완료 — Step 9 결성 완료 시 KVIC 패키지 자동 생성·영속화
        </div>
      )}
    </div>
  );
}
