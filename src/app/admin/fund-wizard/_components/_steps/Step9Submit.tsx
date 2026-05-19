'use client';

import { Button } from '@/components/ui/button';
import { fmtShortWon } from '@/lib/formatters';
import { useFundForm } from '../use-fund-form';

export function Step9Submit() {
  const { state, pending, submitError, submit } = useFundForm();
  const { name, domain, targetSize, maxLps, recruitedLps, docs } = state;

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-gradient-to-br from-[rgba(94,106,210,0.08)] to-[rgba(139,92,246,0.04)] border border-[var(--gp-trust)] p-6 text-center">
        <div className="t-eyebrow text-[var(--gp-trust)] mb-2">결성 준비 완료</div>
        <h3 className="t-display-md mb-3">{name || '(이름 미입력)'}</h3>
        <p className="text-[13px] text-[var(--ink-muted)]">
          {domain} · {fmtShortWon(targetSize)} · LP {recruitedLps}/{maxLps}명
        </p>
        {docs && (
          <p className="t-caption mt-2 text-[var(--gp-trust)]">
            ✦ AI Docs: {docs.model} · {new Date(docs.generatedAt).toLocaleString('ko-KR')}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">다음에 일어나는 일</div>
        <ol className="space-y-2 text-[12.5px] text-[var(--ink-muted)]">
          <li>① <strong>Fund</strong> 레코드 생성 (RAISING 상태) — 마켓 즉시 노출</li>
          <li>② AI 생성 정관·약정서·<strong>보수약정서</strong>·투자방침서 4종이 <strong>LegalDocument</strong>에 DRAFT 영속화</li>
          <li>③ Step 7 e-서명 결과가 <strong>EsignRequest</strong> 발송 큐로 진입 (V3-11 prod 통합 시 모두싸인)</li>
          <li>④ <strong>KvicSubmission</strong> 패키지 자동 생성 → 관리자가 e-제출·상태 추적</li>
          <li>⑤ <strong>출자확인서 템플릿</strong>(LegalDocument) 자동 발급 — LP 출자 완료 시 LP별 사본 자동 생성</li>
          <li>⑥ 출자 채널: <span className="mono">오픈뱅킹 · Toss · 수기 확인</span> 중 GP CRM에서 선택 (결성 후)</li>
          <li>⑦ GP 운영 dashboard 자동 생성 · 49인 합산 카운터 활성</li>
        </ol>
      </div>

      {submitError && (
        <div className="rounded-lg border border-[var(--danger)] bg-[rgba(229,72,77,0.1)] p-3.5 text-[13px] text-[var(--danger)]">
          ✕ {submitError}
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full justify-center"
        onClick={submit}
        disabled={pending}
      >
        {pending ? '펀드 결성 중…' : '✦ 펀드 결성 → 마켓 공개'}
      </Button>

      <p className="t-caption text-[var(--ink-tertiary)] text-center">
        결성 후 GP 운영 dashboard로 자동 이동합니다.
      </p>
    </div>
  );
}
