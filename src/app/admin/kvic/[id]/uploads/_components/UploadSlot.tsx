'use client';

// P1-4 — 외부 서류 단일 슬롯 클라이언트 컴포넌트.
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import {
  deleteExternalDocAction,
  uploadExternalDocAction,
} from '../_lib/actions';
import type { ExternalDocSlot } from '@/lib/legal/external-doc-slots';

export interface ExistingDocSummary {
  id: string;
  fileSize: string;
  uploadedAt: string; // ISO
  issuedAt: string | null; // ISO or null
  bodyR2Key: string | null;
  contentType: string;
  status: 'DRAFT' | 'SIGNING' | 'COMPLETED' | 'ARCHIVED';
}

interface Props {
  submissionId: string;
  slot: ExternalDocSlot;
  existing: ExistingDocSummary | null;
  index: number;
}

export function UploadSlot({ submissionId, slot, existing, index }: Props) {
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const active = existing && existing.status !== 'ARCHIVED';
  const daysSinceIssued =
    active && existing.issuedAt
      ? (Date.now() - new Date(existing.issuedAt).getTime()) / (24 * 60 * 60 * 1000)
      : null;
  const hasIssueWindow = active && slot.requiresIssueDate && existing.issuedAt;
  const fresh = active && (!slot.requiresIssueDate || (daysSinceIssued !== null && daysSinceIssued <= 7));
  const stale = hasIssueWindow && daysSinceIssued !== null && daysSinceIssued > 7;

  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
      <div className="flex items-baseline gap-2">
        <span className="mono text-[11px] text-[var(--ink-tertiary)]">#{index + 1}</span>
        <h3 className="t-card-title">{slot.label}</h3>
        {existing && existing.status !== 'ARCHIVED' && fresh && (
          <Pill tone="success" dot>
            업로드 완료
          </Pill>
        )}
        {stale && (
          <Pill tone="warn" dot>
            7일 경과 — 재발급 필요
          </Pill>
        )}
        {(!existing || existing.status === 'ARCHIVED') && <Pill tone="warn">미업로드</Pill>}
      </div>
      <p className="t-caption text-[var(--ink-muted)] mt-1.5">{slot.description}</p>
      <p className="t-caption text-[var(--ink-tertiary)] mt-1">💡 {slot.hint}</p>

      {existing && existing.status !== 'ARCHIVED' && (
        <div className="mt-3 rounded-md bg-[var(--canvas)] px-3 py-2 text-[12px] space-y-1">
          <div className="text-[var(--ink-muted)]">
            <span className="mono">{existing.fileSize}</span> · {existing.contentType}
          </div>
          <div className="text-[var(--ink-tertiary)]">
            업로드 {new Date(existing.uploadedAt).toLocaleString('ko-KR')}
            {existing.issuedAt && (
              <>
                {' '}
                · 발급일{' '}
                <span className={stale ? 'text-[var(--danger)]' : ''}>
                  {existing.issuedAt.slice(0, 10)}
                </span>
              </>
            )}
          </div>
          <form
            action={(fd) => {
              fd.set('submissionId', submissionId);
              fd.set('docId', existing.id);
              setErr(null);
              setOkMsg(null);
              startTransition(async () => {
                const r = await deleteExternalDocAction(fd);
                if (!r.ok) setErr(r.error);
                else setOkMsg('✓ 보관 처리됨');
              });
            }}
          >
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              disabled={pending}
              className="text-[var(--danger)]"
            >
              ✕ 보관 처리
            </Button>
          </form>
        </div>
      )}

      <form
        className="mt-3 space-y-2"
        action={(fd) => {
          fd.set('submissionId', submissionId);
          fd.set('category', slot.category);
          setErr(null);
          setOkMsg(null);
          startTransition(async () => {
            const r = await uploadExternalDocAction(fd);
            if (!r.ok) setErr(r.error);
            else setOkMsg(existing ? '✓ 교체 완료' : '✓ 업로드 완료');
          });
        }}
        encType="multipart/form-data"
      >
        <input
          type="file"
          name="file"
          required
          accept={slot.acceptMimes.join(',')}
          className="block w-full text-[12.5px] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--gp-trust-soft)] file:px-3 file:py-1.5 file:text-[var(--gp-trust)] file:font-medium hover:file:bg-[var(--gp-trust)] hover:file:text-white file:cursor-pointer"
        />
        {slot.requiresIssueDate && (
          <div className="flex items-center gap-2">
            <label className="t-caption text-[var(--ink-muted)]">발급일</label>
            <input
              type="date"
              name="issuedAt"
              required
              max={new Date().toISOString().slice(0, 10)}
              min={new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}
              className="mono rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 text-[12.5px] text-[var(--ink)]"
            />
            <span className="t-caption text-[var(--ink-tertiary)]">
              (신청일 전 7일 이내)
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? '업로드 중…' : existing ? '교체 업로드' : '업로드'}
          </Button>
          {okMsg && (
            <Pill tone="success" dot>
              {okMsg}
            </Pill>
          )}
          {err && <span className="t-caption text-[var(--danger)]">{err}</span>}
        </div>
      </form>
    </div>
  );
}
