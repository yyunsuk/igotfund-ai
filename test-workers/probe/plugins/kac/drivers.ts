/**
 * K-AC 위자드 drivers — scenario.steps[].act에서 호출.
 *
 * 게이트(자격·약관·정규화)는 순수 모듈 `_lib/validation`을, 영속화는 SSoT
 * `_lib/persistence.persistKAcApplication`을 그대로 import해서 사용한다.
 * production 동작과 회귀 코드가 분기되지 않도록.
 */
import { KAcStatus } from '@prisma/client';
import type { Driver } from '../../core/types';
import { resolveString, bigIntToNum } from '../../core/expr';
import {
  validateKAcCriteria,
  validateKAcTerms,
  normalizeKAcInput,
  type KAcRawInput,
} from '../../../../src/app/investor/kac/apply/_lib/validation';
import { persistKAcApplication } from '../../../../src/app/investor/kac/apply/_lib/persistence';
import { prisma } from './lib';

export const validateCriteria: Driver<{ annualIncomeKrw: number; financialAssetsKrw: number }> =
  async (_ctx, p) => validateKAcCriteria(p);

export const validateTerms: Driver<{
  agreeRisk: boolean;
  agreeLockup: boolean;
  agreeGpEntrust: boolean;
  agreeKac: boolean;
}> = async (_ctx, p) => validateKAcTerms(p);

/**
 * 입력 정규화 — pure 함수 normalizeKAcInput을 호출하되 BigInt 필드는
 * 비교 가능한 number로 변환 (probe runner의 JSON-serializer가 BigInt를 못 다룸).
 * `null`은 그대로 두어 "0 → null" / "음수 → null" 의도를 검증.
 */
export const normalizeInput: Driver<{ raw: KAcRawInput }> = async (_ctx, p) => {
  const n = normalizeKAcInput(p.raw);
  return {
    phone: n.phone,
    birthYear: n.birthYear,
    annualIncomeKrw: bigIntToNum(n.annualIncomeKrw),
    financialAssetsKrw: bigIntToNum(n.financialAssetsKrw),
    incomeProofUrl: n.incomeProofUrl,
    assetProofUrl: n.assetProofUrl,
    priorInvestments: n.priorInvestments,
    priorExits: n.priorExits,
    preferredDomain: n.preferredDomain,
    typicalCheckKrw: bigIntToNum(n.typicalCheckKrw),
    durationMonths: n.durationMonths,
    yearlyCapacityKrw: bigIntToNum(n.yearlyCapacityKrw),
    agreeRisk: n.agreeRisk,
    agreeLockup: n.agreeLockup,
    agreeGpEntrust: n.agreeGpEntrust,
    agreeKac: n.agreeKac,
  };
};

/**
 * 위저드 server action의 영속화 트랜잭션을 SSoT(`persistKAcApplication`)를 통해 그대로 호출.
 * 동일 함수가 production과 probe 양쪽에서 돌므로 분기 위험 없음.
 */
export const seedKAcApplication: Driver<{
  lpEmail: string;
  raw: KAcRawInput;
}> = async (ctx, p) => {
  const lpEmail = resolveString(ctx, p.lpEmail);
  const db = prisma();
  const lp = await db.user.findUnique({
    where: { email: lpEmail },
    select: { id: true, name: true },
  });
  if (!lp) throw new Error(`LP not found: ${lpEmail}`);

  const result = await db.$transaction((tx) =>
    persistKAcApplication(tx, {
      applicantId: lp.id,
      applicantName: lp.name,
      raw: p.raw,
      now: new Date(),
    }),
  );
  ctx.log.info('seed-kac-application', {
    applicationId: result.applicationId,
    lpId: lp.id,
    inboxCount: result.reviewerCount,
  });
  return {
    applicationId: result.applicationId,
    applicantId: lp.id,
    status: result.status,
    submittedAtPresent: result.submittedAt !== null,
    inboxSentCount: result.reviewerCount,
  };
};

/** 동일 LP가 두 번 제출 — upsert 멱등성 확인. */
export const submitTwice: Driver<{ lpEmail: string; raw: KAcRawInput }> = async (ctx, p) => {
  const lpEmail = resolveString(ctx, p.lpEmail);
  const db = prisma();
  const lp = await db.user.findUnique({ where: { email: lpEmail }, select: { id: true, name: true } });
  if (!lp) throw new Error(`LP not found: ${lpEmail}`);

  for (let i = 0; i < 2; i += 1) {
    await db.$transaction((tx) =>
      persistKAcApplication(tx, {
        applicantId: lp.id,
        applicantName: lp.name,
        raw: p.raw,
        now: new Date(),
      }),
    );
  }
  const count = await db.kAcApplication.count({ where: { applicantId: lp.id } });
  ctx.log.info('submit-twice', { lpId: lp.id, count });
  return { applicationCount: count, lpId: lp.id, status: KAcStatus.PENDING };
};

export const drivers = {
  'validate-kac-criteria': validateCriteria,
  'validate-kac-terms': validateTerms,
  'normalize-kac-input': normalizeInput,
  'seed-kac-application': seedKAcApplication,
  'submit-twice': submitTwice,
};
