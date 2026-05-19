// LegalDocument 생성/교체 + LegalAuditLog hash 체인 편입 공용 헬퍼.
//
// stamp, member roster, capital receipt, external uploads 등 4+ 경로에서
// 동일한 "findFirst → update OR create + audit log" 패턴을 사용한다.
// 본 헬퍼로 통일하여 변경 시 한 곳만 수정한다.
import { prisma } from '@/lib/prisma';
import {
  LegalDocCategory,
  LegalDocStatus,
  Prisma,
} from '@prisma/client';
import { shortHash } from './hash';

export interface UpsertLegalDocArgs {
  category: LegalDocCategory;
  fundId: string;
  fundName: string;
  /** commitmentId가 있으면 LP별 사본 (예: CAPITAL_RECEIPT). null이면 fund 단위 1건. */
  commitmentId?: string | null;
  name: string;
  version: string;
  totalRequired?: number;
  hash: string;
  fileSize: string;
  body?: string | null;
  bodyR2Key?: string | null;
  contentType: string;
  status?: LegalDocStatus;
  signedAt?: Date | null;
  signedCount?: number;
  issuedAt?: Date | null;
  /** audit log actor — 예: `gp:${gpId}`. */
  actor: string;
  /** 신규 생성 시 audit 액션. */
  createdAction: string;
  /** 기존 교체 시 audit 액션. */
  replacedAction: string;
}

export interface UpsertLegalDocResult {
  legalDocId: string;
  wasReplaced: boolean;
}

export async function upsertLegalDocument(
  args: UpsertLegalDocArgs,
): Promise<UpsertLegalDocResult> {
  const where: Prisma.LegalDocumentWhereInput = {
    fundId: args.fundId,
    category: args.category,
  };
  if (args.commitmentId !== undefined) {
    where.commitmentId = args.commitmentId;
  }

  const existing = await prisma.legalDocument.findFirst({
    where,
    select: { id: true, hash: true },
    orderBy: { uploadedAt: 'desc' },
  });

  return prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.legalDocument.update({
        where: { id: existing.id },
        data: {
          name: args.name,
          status: args.status ?? LegalDocStatus.COMPLETED,
          hash: args.hash,
          fileSize: args.fileSize,
          body: args.body ?? null,
          bodyR2Key: args.bodyR2Key ?? null,
          contentType: args.contentType,
          issuedAt: args.issuedAt ?? null,
          signedAt: args.signedAt ?? null,
          signedCount: args.signedCount ?? 0,
          uploadedAt: new Date(),
        },
      });
      await tx.legalAuditLog.create({
        data: {
          docId: existing.id,
          actor: args.actor,
          action: args.replacedAction,
          hash: args.hash,
          prevHash: existing.hash,
        },
      });
      return { legalDocId: existing.id, wasReplaced: true };
    }

    const created = await tx.legalDocument.create({
      data: {
        category: args.category,
        name: args.name,
        fundId: args.fundId,
        fundName: args.fundName,
        commitmentId: args.commitmentId ?? null,
        version: args.version,
        totalRequired: args.totalRequired ?? 1,
        signedCount: args.signedCount ?? 0,
        status: args.status ?? LegalDocStatus.COMPLETED,
        hash: args.hash,
        fileSize: args.fileSize,
        body: args.body ?? null,
        bodyR2Key: args.bodyR2Key ?? null,
        contentType: args.contentType,
        issuedAt: args.issuedAt ?? null,
        signedAt: args.signedAt ?? null,
      },
      select: { id: true },
    });
    await tx.legalAuditLog.create({
      data: {
        docId: created.id,
        actor: args.actor,
        action: args.createdAction,
        hash: args.hash,
        prevHash: shortHash(
          args.commitmentId
            ? `commitment:${args.commitmentId}:${args.category}`
            : `fund:${args.fundId}:${args.category}`,
        ),
      },
    });
    return { legalDocId: created.id, wasReplaced: false };
  });
}
