'use client';

// V3-5 — Step 4: 정관·약정서·투자방침서 LLM 자동 생성.
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useFundForm } from '../use-fund-form';

export function Step4Docs() {
  const { state, generateDocs, pending } = useFundForm();
  const { docs, docsLoading, docsError } = state;
  const loading = docsLoading || pending;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-5">
        <div className="flex items-center gap-2 mb-2">
          <Pill tone="lavender">AI 자동 생성</Pill>
          <span className="t-eyebrow text-[var(--ink-tertiary)]">
            정관·LP약정서·보수약정서·투자방침서 + 결성총회 의사록·의결서·개인정보 동의서(GP/LP)
          </span>
        </div>
        <p className="text-[12.5px] text-[var(--ink-muted)] leading-relaxed">
          Step 1~3 정보로 Claude Opus 4.7이 KBAN 매뉴얼(2023.12) 14종 필수 서류 중 <strong>8종 초안</strong>을 생성합니다.
          모든 초안은 LegalDocument 에 영속화되고, Step 7 e-서명에서 GP·LP가 모두싸인 + PASS 본인인증으로 체결합니다.
          GP 소명서·감사추적증명서·출자증표는 자동 생성, 조합인감·통장 등 외부 서류는 별도 업로드.
        </p>
      </div>

      <div>
        <Button
          variant="primary"
          size="md"
          onClick={generateDocs}
          disabled={loading}
        >
          {loading
            ? 'AI 생성 중…'
            : docs
              ? '↻ 재생성'
              : '✦ 결성 서류 4종 자동 생성'}
        </Button>
        {docsError && (
          <p className="t-caption mt-2 text-[var(--danger)]">✕ {docsError}</p>
        )}
      </div>

      {docs && (
        <>
          <Card className="p-5 border-[rgba(94,106,210,0.3)]">
            <div className="flex items-center gap-2 mb-3">
              <Pill tone="lavender" dot>AI 요약</Pill>
              <span className="mono text-[11px] text-[var(--ink-tertiary)]">{docs.model}</span>
              <div className="flex-1" />
              <span className="t-caption text-[var(--ink-tertiary)]">
                {new Date(docs.generatedAt).toLocaleTimeString('ko-KR')}
              </span>
            </div>
            <p className="text-[13px] text-[var(--ink-muted)] leading-[1.65] whitespace-pre-wrap">
              {docs.summary}
            </p>
          </Card>

          <DocPreview title="① 정관 (조합 계약서)" body={docs.charter} icon="◇" />
          <DocPreview title="② LP 투자 약정서" body={docs.lpAgreement} icon="◈" />
          <DocPreview title="③ 보수약정서 (관리 2% + 성과 20% / hurdle 8%)" body={docs.feeAgreement} icon="₩" />
          <DocPreview title="④ 투자 방침서" body={docs.investmentPolicy} icon="▦" />
          <DocPreview title="⑤ 결성총회 의사록 (비대면 가능)" body={docs.formationMinutes} icon="📋" />
          <DocPreview title="⑥ 결성총회 의결서 (조합원 전원 서명 슬롯)" body={docs.resolution} icon="🪧" />
          <DocPreview title="⑦ 개인정보 동의서 (GP용)" body={docs.privacyConsentGp} icon="🔐" />
          <DocPreview title="⑧ 개인정보 동의서 (LP용)" body={docs.privacyConsentLp} icon="🔐" />

          <div className="rounded-lg border border-[var(--success)] bg-[rgba(81,194,143,0.08)] p-3.5 text-[13px] text-[var(--success)]">
            ✓ 결성 서류 8종 생성 완료 — KBAN 14종 중 8종 자동. 나머지 6종(조합원명부·출자증표·조합인감·잔액증명·고유번호증·신용정보조회서)은
            P1 단계 또는 외부 업로드. Step 5에서 Term 미리보기, Step 7에서 e-서명 + PASS 본인인증 진행.
          </div>
        </>
      )}
    </div>
  );
}

function DocPreview({ title, body, icon }: { title: string; body: string; icon: string }) {
  return (
    <details className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <summary className="cursor-pointer text-[13px] font-medium text-[var(--ink)] flex items-center gap-2">
        <span className="text-[16px] text-[var(--gp-trust)]">{icon}</span>
        {title}
        <span className="t-caption text-[var(--ink-tertiary)] font-normal">
          ({Math.round(body.length / 1024)} KB · {body.split('\n').length}줄)
        </span>
      </summary>
      <pre className="mt-3 max-h-[400px] overflow-y-auto whitespace-pre-wrap text-[11.5px] leading-relaxed text-[var(--ink-muted)] font-mono">
        {body}
      </pre>
    </details>
  );
}
