'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { ProgressBar } from '@/components/ui/progress-bar';
import { sendSuasion } from '../actions';
import { scanSuasionText, type SuasionScanResult } from '../_lib/suasion-scan';

interface Recipient {
  id: string;
  name: string;
  email: string;
}

const TEMPLATES = [
  {
    label: '기본 — 신규 펀드 안내',
    subject: '{{펀드명}} 결성 시작 — thesis 공유드립니다',
    body: `안녕하세요 {{이름}} 님,

새로 결성을 시작한 펀드의 thesis를 공유드립니다.
관심 있으시면 펀드 상세 페이지를 확인해 주세요.

— GP 정한울`,
  },
  {
    label: '반복 LP — 다음 펀드 우선 노출',
    subject: '{{이름}} 님 우선 청약권 — 다음 펀드 공개 전 안내',
    body: `반복 LP 께만 먼저 안내드립니다.

지난 펀드의 thesis 연장선상에 있는 새 펀드를 결성합니다.
공식 LP 모집 전에 우선 청약권을 드립니다.

펀드 상세는 첨부 링크에서 확인 가능합니다.`,
  },
  {
    label: '관심 LP — 첫 약정 권유 (위험 표현 X)',
    subject: '{{펀드명}} thesis 공유 — 부담 없이 살펴봐 주세요',
    body: `{{이름}} 님,

이번 펀드는 {{도메인}} 도메인 분산투자 펀드입니다.
4년 존속, 8~15개 매물 분산 가정.
원금 손실 가능성이 있으며, 적격 LP에게만 청약 권유됩니다.

검토 후 의견 주시면 감사하겠습니다.`,
  },
];

export function SuasionModal({
  open,
  onOpenChange,
  recipients,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  recipients: Recipient[];
}) {
  const [subject, setSubject] = useState(TEMPLATES[0].subject);
  const [body, setBody] = useState(TEMPLATES[0].body);
  const [pending, startTransition] = useTransition();
  const [sentResult, setSentResult] = useState<{ ok: boolean; sentCount?: number; error?: string } | null>(null);

  // Live scan (client-side, instant)
  const scan: SuasionScanResult = useMemo(() => scanSuasionText(`${subject}\n${body}`), [subject, body]);

  useEffect(() => {
    if (!open) {
      setSentResult(null);
    }
  }, [open]);

  if (!open) return null;

  function pickTemplate(idx: number) {
    setSubject(TEMPLATES[idx].subject);
    setBody(TEMPLATES[idx].body);
    setSentResult(null);
  }

  function handleSend() {
    startTransition(async () => {
      const result = await sendSuasion({
        lpIds: recipients.map((r) => r.id),
        subject,
        body,
      });
      if (result.ok) {
        setSentResult({ ok: true, sentCount: result.sentCount });
      } else {
        setSentResult({ ok: false, error: result.error });
      }
    });
  }

  const riskTone =
    scan.riskScore >= 60
      ? 'danger'
      : scan.riskScore >= 30
        ? 'warn'
        : scan.riskScore > 0
          ? 'lavender'
          : 'success';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-[860px] max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--hairline-strong)] bg-[var(--surface-1)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--hairline)] bg-[var(--surface-1)] px-5 py-3.5">
          <Pill tone="gp">청약권유</Pill>
          <h2 className="t-card-title">LLM 자동 검수 발송</h2>
          <div className="flex-1" />
          <button
            onClick={() => onOpenChange(false)}
            className="text-[14px] text-[var(--ink-subtle)] hover:text-[var(--ink)] px-2 py-0.5 rounded border border-[var(--hairline)]"
          >
            ✕
          </button>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-[1fr_320px]">
          {/* Left — editor */}
          <div className="min-w-0 space-y-4">
            {/* recipients */}
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">
                수신자 ({recipients.length}명)
              </div>
              <div className="flex flex-wrap gap-1.5 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-2.5 max-h-[80px] overflow-y-auto">
                {recipients.length === 0 ? (
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    LP를 선택해 주세요.
                  </span>
                ) : (
                  recipients.map((r) => (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--ink)]"
                    >
                      {r.name}
                      <span className="text-[var(--ink-tertiary)] mono">{r.email.split('@')[0]}</span>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* template picker */}
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">템플릿 선택</div>
              <div className="grid gap-1.5">
                {TEMPLATES.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => pickTemplate(i)}
                    className="text-left rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[12px] text-[var(--ink-muted)] hover:border-[var(--gp-trust)] hover:bg-[var(--surface-2)]"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* subject */}
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">제목</div>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2 text-[13px] text-[var(--ink)] focus:border-[var(--gp-trust)] outline-none"
              />
            </div>

            {/* body */}
            <div>
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">본문</div>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={10}
                className="w-full rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2 text-[12.5px] text-[var(--ink)] focus:border-[var(--gp-trust)] outline-none font-mono leading-relaxed resize-y"
              />
            </div>
          </div>

          {/* Right — LLM scan panel */}
          <aside className="space-y-3">
            <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">LLM 검수 (자본시장법)</div>
              <div className="flex items-baseline gap-2">
                <Pill tone={riskTone} dot>
                  risk {scan.riskScore}
                </Pill>
                <span className="t-caption text-[var(--ink-subtle)]">/ 100</span>
              </div>
              <ProgressBar
                value={scan.riskScore}
                tone="risk"
                transition
                className="mt-3"
              />
              <p className="mt-2 t-caption text-[var(--ink-muted)]">{scan.suggestion}</p>
            </div>

            {scan.issues.length > 0 ? (
              <div className="space-y-1.5">
                <div className="t-eyebrow text-[var(--ink-tertiary)]">감지된 표현 ({scan.issues.length})</div>
                {scan.issues.map((iss, i) => (
                  <div
                    key={i}
                    className={`rounded-md border p-2.5 text-[11.5px] ${
                      iss.severity === 'critical'
                        ? 'border-[var(--danger)] bg-[rgba(229,72,77,0.06)]'
                        : iss.severity === 'high'
                          ? 'border-[var(--warning)] bg-[rgba(245,159,0,0.06)]'
                          : 'border-[var(--hairline)] bg-[var(--canvas)]'
                    }`}
                  >
                    <div className="flex items-baseline gap-1.5 mb-1">
                      <span
                        className="mono font-semibold"
                        style={{
                          color:
                            iss.severity === 'critical'
                              ? 'var(--danger)'
                              : iss.severity === 'high'
                                ? 'var(--warning)'
                                : 'var(--ink-muted)',
                        }}
                      >
                        "{iss.phrase}"
                      </span>
                    </div>
                    <p className="text-[var(--ink-muted)] leading-snug">{iss.reason}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-[var(--success)] bg-[rgba(81,194,143,0.06)] p-3 text-[12px] text-[var(--success)]">
                ✓ 위반 표현 없음 — 발송 가능
              </div>
            )}

            <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3 text-[10px] text-[var(--ink-tertiary)]">
              <div className="font-medium mb-1 text-[11px]">스캐너 범위</div>
              <ul className="space-y-0.5 leading-snug">
                <li>· 원금/수익 보장 표현 (자본시장법)</li>
                <li>· 확정수익 약속 (유사수신 위험)</li>
                <li>· 단정적 표현 ("절대", "무조건")</li>
                <li>· 공포/시간 압박 마케팅</li>
              </ul>
            </div>
          </aside>
        </div>

        {/* footer */}
        <div className="sticky bottom-0 flex items-center gap-3 border-t border-[var(--hairline)] bg-[var(--canvas)] px-5 py-3">
          {sentResult?.ok && (
            <span className="t-caption text-[var(--success)]">
              ✓ {sentResult.sentCount}명 LP 인박스 발송 완료
            </span>
          )}
          {sentResult && !sentResult.ok && (
            <span className="t-caption text-[var(--danger)]">✕ {sentResult.error}</span>
          )}
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            닫기
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleSend}
            disabled={pending || !scan.ok || recipients.length === 0}
          >
            {pending ? '발송 중…' : '✦ 검수 통과 → 발송'}
          </Button>
        </div>
      </div>
    </div>
  );
}
