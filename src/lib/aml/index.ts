// PRD v3 V3-13 — AML/K-AC 어댑터 진입점.
// driver 선택: env `AML_PROVIDER` (mock | nice | kcb). 기본 mock.
import { prisma } from '@/lib/prisma';
import type { AmlDriver, AmlSubject, AmlVerifyResult, KacDriver, KacSubject } from './types';
import { mockAmlDriver, mockKacDriver } from './mock';
import { niceAmlDriver } from './nice';

const AML_PROVIDER = (process.env.AML_PROVIDER ?? 'mock').toLowerCase();
const KAC_PROVIDER = (process.env.KAC_PROVIDER ?? 'mock').toLowerCase();

function pickAml(): AmlDriver {
  switch (AML_PROVIDER) {
    case 'nice':
      return niceAmlDriver.isConfigured ? niceAmlDriver : mockAmlDriver;
    case 'kcb':
      // KCB 드라이버 슬롯 — 실 자격 증명 발급 후 추가. 현재는 mock fallback.
      return mockAmlDriver;
    default:
      return mockAmlDriver;
  }
}

function pickKac(): KacDriver {
  switch (KAC_PROVIDER) {
    case 'kac-api':
      // 협회 API 발급 후 추가 — 현재는 mock fallback.
      return mockKacDriver;
    default:
      return mockKacDriver;
  }
}

export const amlAdapter: AmlDriver = pickAml();
export const kacAdapter: KacDriver = pickKac();

// AML 호출 + audit 영속화.
export async function runAmlAndPersist(subject: AmlSubject): Promise<AmlVerifyResult> {
  let result: AmlVerifyResult;
  try {
    result = await amlAdapter.verify(subject);
  } catch (err) {
    result = {
      result: 'PENDING',
      score: 0,
      externalRef: null,
      driver: amlAdapter.name,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
  await prisma.amlVerification.create({
    data: {
      subjectId: subject.userId,
      driver: result.driver,
      result: result.result,
      score: result.score,
      externalRef: result.externalRef,
      rawJson: (result.raw ?? null) as never,
      errorText: result.reason ?? null,
    },
  });
  return result;
}

// K-AC 인증 후 User.gpKacVerified 갱신.
export async function runKacAndPersist(s: KacSubject, role: 'GP' | 'LP'): Promise<{
  result: ReturnType<typeof Promise.resolve> | unknown;
  kacResult: Awaited<ReturnType<KacDriver['verifyGp']>>;
}> {
  const verifyFn = role === 'GP' ? kacAdapter.verifyGp.bind(kacAdapter) : kacAdapter.verifyLp.bind(kacAdapter);
  const kacResult = await verifyFn(s);

  if (kacResult.status === 'VERIFIED' && role === 'GP') {
    await prisma.user.update({
      where: { id: s.userId },
      data: { gpKacVerified: true, gpKacAt: new Date() },
    });
  } else if (kacResult.status === 'VERIFIED' && role === 'LP') {
    await prisma.user.update({
      where: { id: s.userId },
      data: { lpQualified: true },
    });
  }
  return { result: undefined, kacResult };
}

export type { AmlSubject, AmlVerifyResult, KacSubject };
