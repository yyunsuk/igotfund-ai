'use server';

// /admin/funds/[slug] — Server Actions
//   - requestEsign(commitmentId): DRAFT → SIGNED + sendEsign(V3-11) 실 발송
//   - confirmFunded(commitmentId): SIGNED → FUNDED 전환 (입금 확정)

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { sendEsign } from '@/lib/esign/send';
import { issueCapitalReceipt } from '@/lib/legal/issue-capital-receipt';

export async function requestEsign(commitmentId: string): Promise<{ ok: boolean; message: string }> {
  try {
    // 1) commitment + LP/Fund 조회
    const commit = await prisma.commitment.findUnique({
      where: { id: commitmentId, status: 'DRAFT' },
      select: {
        id: true,
        fundId: true,
        lp: { select: { id: true, name: true, email: true } },
        fund: { select: { slug: true, name: true } },
      },
    });
    if (!commit) {
      return { ok: false, message: '검토 중 상태가 아니거나 약정을 찾을 수 없습니다.' };
    }

    // 2) 모두싸인(또는 stub) 으로 LP 약정서 e-서명 발송 — V3-11
    let sentLabel = '발송 완료';
    try {
      const r = await sendEsign({
        fundId: commit.fundId,
        commitmentId: commit.id,
        signerEmail: commit.lp.email,
        signerName: commit.lp.name,
        signerRole: 'LP_COMMITTED',
        docTitle: `${commit.fund.name} — LP 약정서`,
        docCategory: 'LP_AGREEMENT',
      });
      sentLabel = r.provider === 'stub' ? '발송 완료 (dev stub — 즉시 체결)' : '모두싸인 발송 완료';
    } catch (esignErr) {
      // 발송 실패해도 commitment 상태 전이는 계속 — UI 에서 재발송 가능.
      sentLabel = `발송 실패: ${esignErr instanceof Error ? esignErr.message : '알 수 없음'}`;
    }

    // 3) commitment 상태 전이
    await prisma.commitment.update({
      where: { id: commitmentId },
      data: { status: 'SIGNED', signedAt: new Date() },
    });
    revalidatePath(`/admin/funds/${commit.fund.slug}`);
    revalidatePath('/admin/esign');

    return { ok: true, message: `e-서명 요청을 ${commit.lp.name} LP 에게 ${sentLabel}.` };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return { ok: false, message: '검토 중 상태가 아니거나 약정을 찾을 수 없습니다.' };
    }
    throw err;
  }
}

export async function confirmFunded(commitmentId: string): Promise<{ ok: boolean; message: string }> {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.commitment.update({
        where: { id: commitmentId, status: 'SIGNED' },
        data: { status: 'FUNDED', fundedAt: new Date() },
        select: { fundId: true, amount: true, fund: { select: { slug: true } } },
      });
      await tx.fund.update({
        where: { id: updated.fundId },
        data: { raisedAmount: { increment: updated.amount } },
      });
      return updated;
    });

    // P1-2 — LP 출자증표 PDF 자동 발급 (트랜잭션 외부 — 실패해도 FUNDED 전이는 유지).
    let receiptNote = '';
    try {
      const issued = await issueCapitalReceipt({ commitmentId });
      if (issued.ok) {
        receiptNote = issued.r2Key ? ' · 출자증표 발급 완료' : ' · 출자증표 발급 (base64 fallback)';
      } else {
        receiptNote = ` · 출자증표 발급 실패: ${issued.error}`;
      }
    } catch (e) {
      receiptNote = ` · 출자증표 발급 예외: ${e instanceof Error ? e.message : 'unknown'}`;
    }

    revalidatePath(`/admin/funds/${result.fund.slug}`);
    revalidatePath('/admin/legal');
    return { ok: true, message: `입금 확정 — 결성액에 합산${receiptNote}.` };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return { ok: false, message: 'e-서명 완료 상태가 아니거나 약정을 찾을 수 없습니다.' };
    }
    throw err;
  }
}
