/**
 * AML drivers — mock driver의 결정적 분류 검증.
 *
 * mock 드라이버는 userId hash를 100으로 모드한 bucket으로 PASS/WARN/FAIL 분기.
 * bucket < 80 → PASS, 80~95 → WARN, ≥95 → FAIL.
 * 같은 userId 입력은 항상 같은 결과를 내야 한다 (audit 재현성).
 */
import type { Driver } from '../../core/types';
import { mockAmlDriver, mockKacDriver } from '../../../../src/lib/aml/mock';

export const amlVerify: Driver<{ userId: string; legalName: string }> = async (_ctx, p) => {
  const r = await mockAmlDriver.verify({ userId: p.userId, legalName: p.legalName });
  return {
    result: r.result,
    score: r.score,
    driver: r.driver,
    hasExternalRef: r.externalRef !== null,
  };
};

export const kacVerifyGp: Driver<{ userId: string; kacNumber: string; legalName: string }> =
  async (_ctx, p) => {
    const r = await mockKacDriver.verifyGp({
      userId: p.userId,
      kacNumber: p.kacNumber,
      legalName: p.legalName,
    });
    return {
      status: r.status,
      driver: r.driver,
      classifications: r.classifications ?? [],
      hasExternalRef: r.externalRef !== null,
    };
  };

export const drivers = {
  'aml-verify': amlVerify,
  'kac-verify-gp': kacVerifyGp,
};
