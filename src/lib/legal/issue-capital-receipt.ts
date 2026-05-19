// P1-2 — LP FUNDED 시 LP별 출자증표 자동 발급.
// confirmFunded server action에서 호출.
import { prisma } from '@/lib/prisma';
import { LegalDocCategory, UserEntityType } from '@prisma/client';
import { storage, buildObjectKey, humanFileSize } from '@/lib/storage';
import { renderCapitalReceipt } from './render-pdf';
import { fetchStampBuffer } from './stamp';
import { shortHash, LEGAL_AUDIT_ACTIONS } from './hash';
import { upsertLegalDocument } from './upsert-doc';

const UNIT_KRW_DEFAULT = 1_000_000n; // 1좌 = 100만원

export interface IssueCapitalReceiptArgs {
  commitmentId: string;
}

export type IssueCapitalReceiptResult =
  | { ok: true; legalDocId: string; r2Key: string | null }
  | { ok: false; error: string };

export async function issueCapitalReceipt(
  args: IssueCapitalReceiptArgs,
): Promise<IssueCapitalReceiptResult> {
  const c = await prisma.commitment.findUnique({
    where: { id: args.commitmentId },
    select: {
      id: true,
      fundId: true,
      amount: true,
      status: true,
      signedAt: true,
      fundedAt: true,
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
      fund: {
        select: {
          id: true,
          name: true,
          stampImageR2Key: true,
          minCheck: true,
          gp: { select: { id: true, name: true } },
        },
      },
    },
  });
  if (!c) return { ok: false, error: 'Commitment를 찾을 수 없습니다.' };
  if (c.status !== 'FUNDED') {
    return { ok: false, error: `FUNDED 상태가 아닙니다 (현재: ${c.status}).` };
  }

  // 1좌 금액: Fund.minCheck가 100만원 이상이면 100만원 (KBAN 표준 1좌), 아니면 minCheck.
  const unitKrw = c.fund.minCheck >= UNIT_KRW_DEFAULT ? UNIT_KRW_DEFAULT : c.fund.minCheck;

  // 인감 이미지 — 있으면 합성, 없으면 placeholder.
  const stampBuf = await fetchStampBuffer(c.fund.stampImageR2Key);

  const isCorp = c.lp.entityType === UserEntityType.CORPORATE;
  const lpDisplayName = isCorp && c.lp.corpName ? c.lp.corpName : c.lp.name;
  const lpIdent = isCorp && c.lp.corpBizNo ? c.lp.corpBizNo : '(미입력)';

  let pdf: Buffer;
  try {
    pdf = await renderCapitalReceipt({
      fundName: c.fund.name,
      gpName: c.fund.gp.name,
      lpName: lpDisplayName,
      lpBirthDateOrBizNo: lpIdent,
      committedKrw: c.amount,
      paidKrw: c.amount, // FUNDED 시 약정=출자 가정
      paidAt: c.fundedAt,
      unitKrw,
      stampPng: stampBuf,
    });
  } catch (e) {
    return { ok: false, error: `출자증표 PDF 생성 실패: ${e instanceof Error ? e.message : String(e)}` };
  }

  // R2 업로드. 미설정이면 base64 fallback으로 LegalDocument.body에 보존.
  let r2Key: string | null = null;
  let bodyFallback: string | null = null;
  let fileSize = humanFileSize(pdf.length);
  if (storage.isConfigured) {
    try {
      r2Key = buildObjectKey('legal/capital_receipt', c.fund.id, `receipt-${lpDisplayName}-${c.id}.pdf`);
      await storage.put({
        key: r2Key,
        body: pdf,
        contentLength: pdf.length,
        contentType: 'application/pdf',
      });
    } catch (e) {
      r2Key = null;
      // 폴백: base64
      bodyFallback = pdf.toString('base64');
      fileSize = `${humanFileSize(pdf.length)} (base64 fallback: ${e instanceof Error ? e.message : 'unknown'})`;
    }
  } else {
    bodyFallback = pdf.toString('base64');
  }

  const h = shortHash(`receipt:${c.id}:${c.amount}:${c.fundedAt?.toISOString() ?? ''}`);
  const { legalDocId } = await upsertLegalDocument({
    category: LegalDocCategory.CAPITAL_RECEIPT,
    fundId: c.fund.id,
    fundName: c.fund.name,
    commitmentId: c.id,
    name: `${c.fund.name} 출자증표 — ${lpDisplayName}`,
    version: 'v1.0-receipt',
    hash: h,
    fileSize,
    body: bodyFallback,
    bodyR2Key: r2Key,
    contentType: 'application/pdf',
    signedAt: c.fundedAt,
    signedCount: 1,
    actor: `gp:${c.fund.gp.id}`,
    createdAction: LEGAL_AUDIT_ACTIONS.CAPITAL_RECEIPT_TEMPLATE_CREATED,
    replacedAction: LEGAL_AUDIT_ACTIONS.CAPITAL_RECEIPT_TEMPLATE_CREATED,
  });

  return { ok: true, legalDocId, r2Key };
}
