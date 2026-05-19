// P0-4 — 감사추적증명서 R2 + LegalDocument 영속화 헬퍼.
//
// 모두싸인 webhook이 SIGNED를 보낼 때 자동 호출되며, stub provider에서도 동일하게 호출되어
// 시뮬레이션 PDF를 R2에 업로드한다 (KBAN 매뉴얼 p.6 — VICS 제출 첨부 필수).
//
// 호출 후:
// 1. R2에 PDF 업로드 (또는 R2 미설정 시 LegalDocument.body에 base64 fallback)
// 2. LegalDocument(category=AUDIT_TRAIL) 1건 생성 + hash 체인 편입
// 3. EsignRequest.auditTrailR2Key / auditTrailDocId 갱신
import { prisma } from '@/lib/prisma';
import { LegalDocCategory, LegalDocStatus, SystemEventLevel } from '@prisma/client';
import { storage, buildObjectKey } from '@/lib/storage';
import { shortHash, LEGAL_AUDIT_ACTIONS } from '@/lib/legal/hash';
import {
  modusignFetchAuditTrail,
  buildStubAuditTrail,
} from './modusign';

export interface PersistAuditTrailArgs {
  esignRequestId: string;
  fundId: string | null;
  commitmentId: string | null;
  providerDocId: string;
  signerName: string;
  signerEmail: string;
  authMethod: string;
  signedAt: Date;
  /** 'modusign' | 'stub' */
  provider: string;
}

export interface PersistAuditTrailResult {
  legalDocId: string;
  r2Key: string | null; // R2 미설정 시 null
}

export async function persistAuditTrail(
  args: PersistAuditTrailArgs,
): Promise<PersistAuditTrailResult> {
  // 1) PDF 가져오기 — prod=modusign, dev=stub placeholder
  const file =
    args.provider === 'modusign'
      ? await modusignFetchAuditTrail(args.providerDocId)
      : buildStubAuditTrail({
          documentId: args.providerDocId,
          signerName: args.signerName,
          signerEmail: args.signerEmail,
          authMethod: args.authMethod,
          signedAt: args.signedAt,
        });

  // 2) R2 업로드 (configured 시) 또는 LegalDocument.body fallback
  let r2Key: string | null = null;
  let bodyForFallback: string | null = null;

  if (storage.isConfigured) {
    const key = buildObjectKey(
      'audit-trail',
      args.fundId ?? args.commitmentId ?? args.esignRequestId,
      file.filename,
    );
    try {
      const put = await storage.put({
        key,
        body: file.pdfBuffer,
        contentLength: file.pdfBuffer.byteLength,
        contentType: args.provider === 'modusign' ? 'application/pdf' : 'text/plain',
      });
      r2Key = put.key;
    } catch (err) {
      // R2 업로드 실패 — base64 fallback. SystemEvent로 운영 알림.
      bodyForFallback = file.pdfBuffer.toString('base64');
      const msg = err instanceof Error ? err.message : String(err);
      await prisma.systemEvent.create({
        data: {
          level: SystemEventLevel.WARN,
          source: 'ESIGN_AUDIT_TRAIL',
          message: `R2 업로드 실패 — base64 body fallback (${args.providerDocId})`,
          metadata: { error: msg, esignRequestId: args.esignRequestId },
        },
      });
    }
  } else {
    // R2 미설정 — dev 환경 base64 fallback.
    bodyForFallback = file.pdfBuffer.toString('base64');
  }

  // 3) LegalDocument 영속화 + hash 체인.
  // 직전 LegalDocument의 hash로 prevHash 형성 — 펀드 범위에서 최근 audit trail 또는 결성 문서.
  const prev = args.fundId
    ? await prisma.legalDocument.findFirst({
        where: { fundId: args.fundId },
        orderBy: { uploadedAt: 'desc' },
        select: { hash: true },
      })
    : null;
  const prevHash = prev?.hash ?? shortHash(`audit:genesis:${args.providerDocId}`);

  const docHashInput = `${args.providerDocId}:${args.signedAt.toISOString()}:${args.authMethod}`;
  const h = shortHash(docHashInput);

  const created = await prisma.legalDocument.create({
    data: {
      category: LegalDocCategory.AUDIT_TRAIL,
      name: `감사추적증명서 — ${args.signerName} (${args.authMethod})`,
      fundId: args.fundId,
      commitmentId: args.commitmentId,
      version: `v1.0-${args.provider}`,
      totalRequired: 1,
      signedCount: 1,
      signedAt: args.signedAt,
      status: LegalDocStatus.COMPLETED,
      hash: h,
      fileSize: `${Math.round(file.pdfBuffer.byteLength / 1024)} KB`,
      body: bodyForFallback,
      bodyR2Key: r2Key,
      contentType:
        args.provider === 'modusign' ? 'application/pdf' : 'text/plain',
    },
    select: { id: true },
  });

  await prisma.legalAuditLog.create({
    data: {
      docId: created.id,
      actor: `esign:${args.provider}`,
      action: LEGAL_AUDIT_ACTIONS.AUDIT_TRAIL_PERSISTED,
      hash: h,
      prevHash,
    },
  });

  // 4) EsignRequest에 cross-ref.
  await prisma.esignRequest.update({
    where: { id: args.esignRequestId },
    data: {
      auditTrailR2Key: r2Key,
      auditTrailDocId: created.id,
    },
  });

  return { legalDocId: created.id, r2Key };
}
