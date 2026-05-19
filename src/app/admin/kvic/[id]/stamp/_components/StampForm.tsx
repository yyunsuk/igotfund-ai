'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import {
  generateMemberRosterAction,
  uploadStampAction,
} from '../actions';

interface Props {
  submissionId: string;
  hasStamp: boolean;
  hasRoster: boolean;
}

export function StampForm({ submissionId, hasStamp, hasRoster }: Props) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [shape, setShape] = useState<'square' | 'circle'>('square');

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
        <div className="flex items-baseline gap-2">
          <h2 className="t-card-title">① 조합인감 이미지 업로드</h2>
          {hasStamp && (
            <Pill tone="success" dot>
              등록됨
            </Pill>
          )}
        </div>
        <p className="t-caption text-[var(--ink-muted)] mt-2">
          PNG/JPG · 최대 2MB. 투명 배경 PNG 권장. 등록 시 조합인감등록부 PDF가 자동 생성됩니다.
        </p>

        <form
          className="mt-4 space-y-3"
          action={(fd) => {
            fd.set('submissionId', submissionId);
            fd.set('stampShape', shape);
            setErr(null);
            setMsg(null);
            startTransition(async () => {
              const r = await uploadStampAction(fd);
              if (r.ok) setMsg(r.message);
              else setErr(r.error);
            });
          }}
          encType="multipart/form-data"
        >
          <input
            type="file"
            name="file"
            required
            accept="image/png,image/jpeg"
            className="block w-full text-[12.5px] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--gp-trust-soft)] file:px-3 file:py-1.5 file:text-[var(--gp-trust)] file:font-medium hover:file:bg-[var(--gp-trust)] hover:file:text-white file:cursor-pointer"
          />
          <div className="flex items-center gap-3">
            <label className="t-caption text-[var(--ink-muted)]">인감 모양</label>
            <label className="flex items-center gap-1 text-[12.5px]">
              <input
                type="radio"
                name="shape"
                checked={shape === 'square'}
                onChange={() => setShape('square')}
              />
              네모
            </label>
            <label className="flex items-center gap-1 text-[12.5px]">
              <input
                type="radio"
                name="shape"
                checked={shape === 'circle'}
                onChange={() => setShape('circle')}
              />
              동그라미
            </label>
          </div>
          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? '업로드 중…' : hasStamp ? '인감 교체' : '인감 등록'}
          </Button>
        </form>
      </section>

      <section className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
        <div className="flex items-baseline gap-2">
          <h2 className="t-card-title">② 조합원명부 PDF 자동 생성</h2>
          {hasRoster && (
            <Pill tone="success" dot>
              발급됨
            </Pill>
          )}
        </div>
        <p className="t-caption text-[var(--ink-muted)] mt-2">
          SIGNED·FUNDED 조합원 목록 + 인감 합성. KBAN 양식 매칭 (연번·조합원명·생년월일·주소·연락처·출자좌수·계).
        </p>
        <p className="t-caption text-[var(--ink-tertiary)] mt-1">
          ※ 출자증표는 LP가 출자 입금 완료(FUNDED) 시 LP별로 자동 발급됩니다.
        </p>

        <Button
          variant="primary"
          size="sm"
          className="mt-4"
          disabled={pending}
          onClick={() => {
            setErr(null);
            setMsg(null);
            startTransition(async () => {
              const r = await generateMemberRosterAction(submissionId);
              if (r.ok) setMsg(r.message);
              else setErr(r.error);
            });
          }}
        >
          {hasRoster ? '🔄 조합원명부 재발급' : '📋 조합원명부 PDF 발급'}
        </Button>
      </section>

      {msg && (
        <Pill tone="success" dot>
          {msg}
        </Pill>
      )}
      {err && <span className="t-caption text-[var(--danger)]">{err}</span>}
    </div>
  );
}
