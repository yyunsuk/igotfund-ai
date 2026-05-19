'use server';

// PRD v3 V3-6 — KVIC 제출 상태 전이 actions.
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { FundStatus, KvicStage, KvicStatus } from '@prisma/client';
import { getCurrentGpId } from '@/lib/current-user';
import { finalizeGpExplanation } from '@/lib/legal/finalize-gp-explanation';

export type KvicActionResult = { ok: true } | { ok: false; error: string };

export async function markSubmitted(
  submissionId: string,
  externalRef: string,
): Promise<KvicActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };

  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    select: { gpId: true, status: true, fundId: true },
  });
  if (!sub || sub.gpId !== gpId) return { ok: false, error: '권한 없음.' };
  if (sub.status !== KvicStatus.UNSUBMITTED) {
    return { ok: false, error: '이미 제출된 패키지입니다.' };
  }
  if (!externalRef.trim()) {
    return { ok: false, error: 'KVIC 접수 번호를 입력하세요.' };
  }

  // P1-1 — stage + fund.status 동기화. submit = 등록 신청.
  await prisma.$transaction(async (tx) => {
    await tx.kvicSubmission.update({
      where: { id: submissionId },
      data: {
        status: KvicStatus.SUBMITTED,
        submittedAt: new Date(),
        externalRef: externalRef.trim(),
        stage: KvicStage.REGISTRATION_SUBMITTED,
      },
    });
    await tx.fund.update({
      where: { id: sub.fundId },
      data: { status: FundStatus.REGISTERING },
    });
  });
  revalidatePath('/admin/kvic');
  revalidatePath('/admin/funds');
  return { ok: true };
}

export async function markAccepted(submissionId: string): Promise<KvicActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    select: { gpId: true, status: true, fundId: true },
  });
  if (!sub || sub.gpId !== gpId) return { ok: false, error: '권한 없음.' };
  if (sub.status !== KvicStatus.SUBMITTED) {
    return { ok: false, error: '제출 상태가 아닙니다.' };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.kvicSubmission.update({
      where: { id: submissionId },
      data: {
        status: KvicStatus.ACCEPTED,
        acceptedAt: now,
        // P1-1 — stage 동기화
        stage: KvicStage.REGISTERED,
        registeredAt: now,
      },
    });
    // 펀드를 CLOSED 상태로 전이 (등록 승인 = 결성 완료).
    await tx.fund.update({
      where: { id: sub.fundId },
      data: { status: FundStatus.CLOSED },
    });
  });
  revalidatePath('/admin/kvic');
  revalidatePath('/admin/funds');
  return { ok: true };
}

// P0-3 — GP 소명서 finalize.
//
// 모든 LP가 LP_AGREEMENT를 SIGNED한 뒤 GP가 명시적으로 호출.
// 결성총회 종료 시점에 admin/kvic/[id] 페이지에서 버튼으로 호출.
export type FinalizeGpExplanationResult =
  | { ok: true; lpCount: number; legalDocId: string }
  | { ok: false; error: string };

export async function finalizeGpExplanationAction(
  fundId: string,
): Promise<FinalizeGpExplanationResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };

  const fund = await prisma.fund.findUnique({
    where: { id: fundId },
    select: { gpId: true, gp: { select: { name: true } } },
  });
  if (!fund) return { ok: false, error: '펀드를 찾을 수 없습니다.' };
  if (fund.gpId !== gpId) return { ok: false, error: '권한 없음 — 운영 GP만 발행 가능.' };

  const result = await finalizeGpExplanation({
    fundId,
    gpId,
    gpName: fund.gp.name,
  });

  if (result.ok) {
    // 펀드 결성총회 종료 시점 기록 — 첫 finalize 호출 시 timestamp 채움.
    await prisma.fund.updateMany({
      where: { id: fundId, formationMeetingAt: null },
      data: { formationMeetingAt: new Date() },
    });
    revalidatePath(`/admin/funds/${fundId}`);
    revalidatePath('/admin/kvic');
    revalidatePath('/admin/legal');
  }

  return result;
}

// 11-state stage → Fund.status 매핑. 미지정 stage는 Fund.status 갱신 없음.
const STAGE_TO_FUND_STATUS: Partial<Record<KvicStage, FundStatus>> = {
  PLAN_SUBMITTED: FundStatus.PLAN_SUBMITTED,
  PLAN_APPROVED: FundStatus.PLAN_APPROVED,
  RAISING: FundStatus.RAISING,
  FUNDED: FundStatus.FUNDED,
  REGISTRATION_SUBMITTED: FundStatus.REGISTERING,
  REGISTERED: FundStatus.CLOSED,
};

// 11-state stage → KvicSubmission timestamp 컬럼 매핑.
const STAGE_TO_TIMESTAMP_FIELD: Partial<Record<KvicStage, 'planSubmittedAt' | 'planApprovedAt' | 'registeredAt'>> = {
  PLAN_SUBMITTED: 'planSubmittedAt',
  PLAN_APPROVED: 'planApprovedAt',
  REGISTERED: 'registeredAt',
};

export async function advanceKvicStage(
  submissionId: string,
  toStage: KvicStage,
): Promise<KvicActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };

  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    select: { gpId: true, fundId: true },
  });
  if (!sub || sub.gpId !== gpId) return { ok: false, error: '권한 없음.' };

  const now = new Date();
  const tsField = STAGE_TO_TIMESTAMP_FIELD[toStage];
  const nextStatus = STAGE_TO_FUND_STATUS[toStage];
  const subUpdates: Record<string, unknown> = { stage: toStage };
  if (tsField) subUpdates[tsField] = now;

  await prisma.$transaction(async (tx) => {
    await tx.kvicSubmission.update({ where: { id: submissionId }, data: subUpdates });
    if (nextStatus) {
      await tx.fund.update({ where: { id: sub.fundId }, data: { status: nextStatus } });
    }
  });

  revalidatePath('/admin/kvic');
  revalidatePath('/admin/funds');
  revalidatePath(`/admin/funds/${sub.fundId}`);
  return { ok: true };
}

export async function markRejected(
  submissionId: string,
  reason: string,
): Promise<KvicActionResult> {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, error: 'GP 인증 필요.' };
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    select: { gpId: true, status: true },
  });
  if (!sub || sub.gpId !== gpId) return { ok: false, error: '권한 없음.' };
  if (sub.status !== KvicStatus.SUBMITTED) {
    return { ok: false, error: '제출 상태가 아닙니다.' };
  }
  if (!reason.trim()) return { ok: false, error: '반려 사유를 입력하세요.' };

  await prisma.kvicSubmission.update({
    where: { id: submissionId },
    data: {
      status: KvicStatus.REJECTED,
      rejectedAt: new Date(),
      rejectReason: reason.trim(),
    },
  });
  revalidatePath('/admin/kvic');
  return { ok: true };
}
