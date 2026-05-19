/**
 * K-AC 위자드 영속화 — DB upsert + 검토 inbox 라우팅의 Single Source of Truth.
 *
 * server action(`submitKAcApplication`)과 probe driver 양쪽이 이 함수를 호출.
 * 둘이 분기되면 production 동작과 회귀 테스트가 서로 다른 코드를 검증하게 되는
 * leaky duplication을 피하기 위함.
 *
 * NOTE: caller는 자격·약관 게이트를 사전 통과한 상태에서만 호출. applicantName은
 * inbox preview에 들어가므로 caller(=auth context를 가진 곳)에서 주입.
 */
import { type Prisma, InboxKind, KAcStatus } from '@prisma/client';
import { normalizeKAcInput, type KAcRawInput } from './validation';

export const KAC_REVIEW_TITLE = 'K-AC 적격 LP 신청 — 검토 요청';
export const KAC_REVIEW_CTA_HREF = '/admin/lp-crm';
export const KAC_REVIEW_CTA_LABEL = '검토';

export interface PersistKAcResult {
  applicationId: string;
  status: KAcStatus;
  submittedAt: Date;
  reviewerCount: number;
}

/**
 * Prisma TransactionClient(또는 일반 PrismaClient)에 대해 작동 — 트랜잭션 범위는 caller가 결정.
 * server action은 prisma.$transaction으로 호출, probe driver도 동일하게 묶어 호출.
 */
export async function persistKAcApplication(
  tx: Prisma.TransactionClient,
  args: {
    applicantId: string;
    applicantName: string;
    raw: KAcRawInput;
    now: Date;
  },
): Promise<PersistKAcResult> {
  const normalized = normalizeKAcInput(args.raw);
  const app = await tx.kAcApplication.upsert({
    where: { applicantId: args.applicantId },
    create: {
      applicantId: args.applicantId,
      ...normalized,
      status: KAcStatus.PENDING,
      submittedAt: args.now,
    },
    update: { ...normalized, status: KAcStatus.PENDING, submittedAt: args.now },
    select: { id: true, status: true, submittedAt: true },
  });

  const reviewers = await tx.user.findMany({
    where: { role: { in: ['ADMIN', 'GP'] } },
    select: { id: true },
  });
  if (reviewers.length > 0) {
    const preview = `${args.applicantName} 님이 K-AC 자격 신청서를 제출했습니다. 자산·약관 검토 후 승인해 주세요.`;
    await tx.inboxMessage.createMany({
      data: reviewers.map((r) => ({
        recipientId: r.id,
        kind: InboxKind.SYSTEM,
        title: KAC_REVIEW_TITLE,
        preview,
        ctaLabel: KAC_REVIEW_CTA_LABEL,
        ctaHref: KAC_REVIEW_CTA_HREF,
      })),
    });
  }
  return {
    applicationId: app.id,
    status: app.status,
    submittedAt: app.submittedAt!,
    reviewerCount: reviewers.length,
  };
}
