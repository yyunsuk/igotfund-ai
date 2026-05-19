'use server';

// P1-2 — 조합인감 업로드 + 조합원명부 PDF 발급 server actions.
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { LegalDocCategory, UserEntityType } from '@prisma/client';
import { storage, buildObjectKey, humanFileSize } from '@/lib/storage';
import { uploadFundStamp, fetchStampBuffer } from '@/lib/legal/stamp';
import { renderMemberRoster } from '@/lib/legal/render-pdf';
import { shortHash, LEGAL_AUDIT_ACTIONS } from '@/lib/legal/hash';
import { upsertLegalDocument } from '@/lib/legal/upsert-doc';
import { authorizeKvicSubmission } from '../../_lib/authorize';

const UNIT_KRW = 1_000_000n;

export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

export async function uploadStampAction(formData: FormData): Promise<ActionResult> {
  const submissionId = String(formData.get('submissionId') ?? '');
  const shape = String(formData.get('stampShape') ?? 'square') as 'square' | 'circle';
  const file = formData.get('file');

  const auth = await authorizeKvicSubmission(submissionId);
  if (!auth.ok) return auth;

  if (!(file instanceof File)) return { ok: false, error: '인감 이미지 파일을 첨부하세요.' };

  const r = await uploadFundStamp({
    fundId: auth.fundId,
    gpId: auth.gpId,
    file,
    stampShape: shape,
  });
  if (!r.ok) return r;

  revalidatePath(`/admin/kvic/${submissionId}/stamp`);
  revalidatePath('/admin/legal');
  return { ok: true, message: '✓ 조합인감 등록 + 조합인감등록부 PDF 발급 완료.' };
}

export async function generateMemberRosterAction(submissionId: string): Promise<ActionResult> {
  const auth = await authorizeKvicSubmission(submissionId);
  if (!auth.ok) return auth;

  const fund = await prisma.fund.findUnique({
    where: { id: auth.fundId },
    select: {
      id: true,
      name: true,
      stampImageR2Key: true,
      formationMeetingAt: true,
      createdAt: true,
      gp: { select: { name: true } },
      commitments: {
        where: { status: { in: ['SIGNED', 'FUNDED'] } },
        select: {
          id: true,
          amount: true,
          lp: {
            select: {
              id: true,
              name: true,
              email: true,
              entityType: true,
              corpName: true,
              corpBizNo: true,
            },
          },
        },
      },
    },
  });
  if (!fund) return { ok: false, error: '펀드를 찾을 수 없습니다.' };
  if (fund.commitments.length === 0) {
    return { ok: false, error: 'SIGNED 이상 조합원이 없습니다.' };
  }

  const stampBuf = await fetchStampBuffer(fund.stampImageR2Key);
  const totalCommit = fund.commitments.reduce((acc, c) => acc + c.amount, 0n);

  let pdf: Buffer;
  try {
    pdf = await renderMemberRoster({
      fundName: fund.name,
      gpName: fund.gp.name,
      formationDate: fund.formationMeetingAt ?? fund.createdAt,
      unitKrw: UNIT_KRW,
      totalCommitKrw: totalCommit,
      members: fund.commitments.map((c) => {
        const isCorp = c.lp.entityType === UserEntityType.CORPORATE;
        return {
          name: isCorp && c.lp.corpName ? c.lp.corpName : c.lp.name,
          birthDateOrBizNo: isCorp && c.lp.corpBizNo ? c.lp.corpBizNo : '(미입력)',
          address: '(미입력)',
          phone: c.lp.email,
          committedKrw: c.amount,
        };
      }),
      stampPng: stampBuf,
    });
  } catch (e) {
    return { ok: false, error: `조합원명부 PDF 생성 실패: ${e instanceof Error ? e.message : 'unknown'}` };
  }

  // R2 업로드 + LegalDocument 영속화.
  let r2Key: string | null = null;
  let bodyFallback: string | null = null;
  if (storage.isConfigured) {
    try {
      r2Key = buildObjectKey('legal/member_roster', fund.id, 'member-roster.pdf');
      await storage.put({
        key: r2Key,
        body: pdf,
        contentLength: pdf.length,
        contentType: 'application/pdf',
      });
    } catch {
      r2Key = null;
      bodyFallback = pdf.toString('base64');
    }
  } else {
    bodyFallback = pdf.toString('base64');
  }

  const h = shortHash(`roster:${fund.id}:${fund.commitments.length}:${totalCommit}`);
  await upsertLegalDocument({
    category: LegalDocCategory.MEMBER_ROSTER,
    fundId: fund.id,
    fundName: fund.name,
    name: `${fund.name} 조합원명부`,
    version: 'v1.0-roster',
    hash: h,
    fileSize: humanFileSize(pdf.length),
    body: bodyFallback,
    bodyR2Key: r2Key,
    contentType: 'application/pdf',
    actor: `gp:${auth.gpId}`,
    createdAction: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_UPLOADED,
    replacedAction: LEGAL_AUDIT_ACTIONS.EXTERNAL_DOC_REPLACED,
  });

  revalidatePath(`/admin/kvic/${submissionId}/stamp`);
  revalidatePath('/admin/legal');
  return {
    ok: true,
    message: `✓ 조합원명부 PDF 발급 (${fund.commitments.length}명, ${stampBuf ? '인감 합성됨' : '인감 미등록'}).`,
  };
}
