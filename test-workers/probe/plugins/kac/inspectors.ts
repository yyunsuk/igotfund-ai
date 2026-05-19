/**
 * K-AC inspectors — read-only DB probes.
 */
import type { Inspector } from '../../core/types';
import { resolveString, bigIntToNum } from '../../core/expr';
import { prisma } from './lib';

export const getKAcByLpEmail: Inspector<{ lpEmail: string }> = async (ctx, p) => {
  const lpEmail = resolveString(ctx, p.lpEmail);
  const db = prisma();
  const lp = await db.user.findUnique({ where: { email: lpEmail }, select: { id: true } });
  if (!lp) return { exists: false, status: null, submittedAt: null };
  const app = await db.kAcApplication.findUnique({
    where: { applicantId: lp.id },
    select: {
      status: true,
      submittedAt: true,
      annualIncomeKrw: true,
      financialAssetsKrw: true,
      priorInvestments: true,
      priorExits: true,
      agreeRisk: true,
      agreeLockup: true,
      agreeGpEntrust: true,
      agreeKac: true,
    },
  });
  if (!app) return { exists: false, status: null, submittedAt: null };
  return {
    exists: true,
    status: app.status,
    submittedAtPresent: app.submittedAt !== null,
    annualIncomeKrw: bigIntToNum(app.annualIncomeKrw) ?? 0,
    financialAssetsKrw: bigIntToNum(app.financialAssetsKrw) ?? 0,
    priorInvestments: app.priorInvestments,
    priorExits: app.priorExits,
    allTermsAgreed:
      app.agreeRisk && app.agreeLockup && app.agreeGpEntrust && app.agreeKac,
  };
};

/**
 * 리뷰어 inbox 메시지를 한 쿼리로 — recipient를 id-set으로 좁히는 대신
 * relation scalar에 대한 sub-filter를 쓰면 round-trip 1번이면 충분하지만,
 * InboxMessage는 User로의 relation field가 schema에 없어서 in-set으로 처리.
 * 대신 reviewer count와 inbox count를 Promise.all 로 동시 실행.
 */
export const countInboxForReviewers: Inspector<{ titleSubstring: string }> = async (ctx, p) => {
  const titleSubstring = resolveString(ctx, p.titleSubstring);
  const db = prisma();
  const reviewers = await db.user.findMany({
    where: { role: { in: ['ADMIN', 'GP'] } },
    select: { id: true },
  });
  const count = await db.inboxMessage.count({
    where: {
      title: { contains: titleSubstring },
      recipientId: { in: reviewers.map((r) => r.id) },
    },
  });
  return { count, reviewerCount: reviewers.length };
};

export const inspectors = {
  'get-kac-by-lp-email': getKAcByLpEmail,
  'count-inbox-for-reviewers': countInboxForReviewers,
};
