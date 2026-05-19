'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { KvicStage, KvicStatus } from '@prisma/client';
import {
  advanceKvicStage,
  finalizeGpExplanationAction,
  markAccepted,
  markRejected,
  markSubmitted,
} from '../_lib/actions';

// P1-1 후속 — 11-state stage 선형 진행. 다음 stage 매핑 + 버튼 라벨.
const NEXT_STAGE: Partial<Record<KvicStage, { to: KvicStage; label: string }>> = {
  PLAN_PREPARING: { to: 'PLAN_SUBMITTED', label: '① 결성계획 제출' },
  PLAN_SUBMITTED: { to: 'PLAN_APPROVED', label: '② 결성계획 승인 확인' },
  PLAN_APPROVED: { to: 'TAX_NO_ISSUED', label: '③ 고유번호증 수령' },
  TAX_NO_ISSUED: { to: 'BANK_ACCOUNT', label: '④ 조합 계좌 개설' },
  BANK_ACCOUNT: { to: 'RAISING', label: '⑤ LP 모집 시작' },
  RAISING: { to: 'FUNDED', label: '⑥ LP 출자 완료' },
  FUNDED: { to: 'FORMATION_MEETING', label: '⑦ 결성총회 종료' },
};

export function KvicRow({
  id,
  status,
  stage,
  fundSlug,
  fundId,
}: {
  id: string;
  status: KvicStatus;
  stage: KvicStage;
  fundSlug: string;
  fundId: string;
}) {
  const [pending, startTransition] = useTransition();
  const [extRef, setExtRef] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [gpExplanationOk, setGpExplanationOk] = useState<string | null>(null);

  const dlHref = `/admin/kvic/${id}/package.json`;
  const zipHref = `/admin/kvic/${id}/package.zip`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={dlHref}
        download={`kvic-${fundSlug}.json`}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-1.5 text-[12.5px] text-[var(--ink)] hover:bg-[var(--surface-2)]"
      >
        ⤓ 패키지 JSON 다운로드
      </a>

      {/* P1-3 — VICS 14종 zip 다운로드 */}
      <a
        href={zipHref}
        download={`kvic-${fundSlug}.zip`}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--gp-trust)] bg-[var(--gp-trust-soft)] px-3 py-1.5 text-[12.5px] text-[var(--gp-trust)] font-medium hover:bg-[var(--gp-trust)] hover:text-white"
      >
        ⤓ VICS 14종 zip
      </a>

      {/* P1-4 — 외부 서류 업로드 슬롯 */}
      <a
        href={`/admin/kvic/${id}/uploads`}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-1.5 text-[12.5px] text-[var(--ink)] hover:bg-[var(--surface-2)]"
      >
        📂 외부 서류 업로드
      </a>

      {/* P1-2 — 조합인감 + 조합원명부·출자증표 PDF */}
      <a
        href={`/admin/kvic/${id}/stamp`}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-1.5 text-[12.5px] text-[var(--ink)] hover:bg-[var(--surface-2)]"
      >
        🔖 조합인감 + 명부
      </a>

      {/* P1-1 후속 — 11-state stage 선형 진행 (REGISTRATION_SUBMITTED 이전까지). */}
      {status === 'UNSUBMITTED' && NEXT_STAGE[stage] && (
        <Button
          variant="primary"
          size="sm"
          disabled={pending}
          onClick={() => {
            const next = NEXT_STAGE[stage]!;
            startTransition(async () => {
              setError(null);
              const r = await advanceKvicStage(id, next.to);
              if (!r.ok) setError(r.error);
            });
          }}
        >
          → {NEXT_STAGE[stage]!.label}
        </Button>
      )}

      {/* P0-3 — 결성총회 종료 + GP 소명서 발행. LP 전원 e-서명 완료 후 GP가 명시적으로 호출. */}
      {status === 'UNSUBMITTED' && (
        <Button
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              setGpExplanationOk(null);
              const r = await finalizeGpExplanationAction(fundId);
              if (r.ok) {
                setGpExplanationOk(`✓ GP 소명서 발행 (LP ${r.lpCount}명 확인)`);
              } else {
                setError(r.error);
              }
            })
          }
        >
          📜 결성총회 종료 + GP 소명서 발행
        </Button>
      )}
      {gpExplanationOk && (
        <Pill tone="success" dot>
          {gpExplanationOk}
        </Pill>
      )}

      {status === 'UNSUBMITTED' && (
        <div className="flex items-center gap-2 flex-wrap">
          <input
            value={extRef}
            onChange={(e) => setExtRef(e.target.value)}
            placeholder="KVIC 접수 번호"
            className="mono w-[200px] rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 text-[12.5px] text-[var(--ink)] focus:border-[var(--gp-trust)] outline-none"
          />
          <Button
            variant="primary"
            size="sm"
            disabled={pending || !extRef.trim()}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const r = await markSubmitted(id, extRef);
                if (!r.ok) setError(r.error);
              })
            }
          >
            {pending ? '처리 중…' : '제출 완료로 표시'}
          </Button>
        </div>
      )}

      {status === 'SUBMITTED' && (
        <>
          <Button
            variant="primary"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const r = await markAccepted(id);
                if (!r.ok) setError(r.error);
              })
            }
          >
            ✓ 수리 → 펀드 CLOSED
          </Button>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="반려 사유"
            className="w-[240px] rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 text-[12.5px] text-[var(--ink)] focus:border-[var(--danger)] outline-none"
          />
          <Button
            variant="ghost"
            size="sm"
            disabled={pending || !reason.trim()}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const r = await markRejected(id, reason);
                if (!r.ok) setError(r.error);
              })
            }
          >
            ✕ 반려
          </Button>
        </>
      )}

      {(status === 'ACCEPTED' || status === 'REJECTED') && (
        <span className="t-caption text-[var(--ink-tertiary)]">상태 전이 종료.</span>
      )}

      {error && <span className="t-caption text-[var(--danger)]">{error}</span>}
    </div>
  );
}
