// Mock AML/KYC 드라이버 — 결정적 결과로 dev/test 진행.
// userId hash 로 PASS/WARN/FAIL 분기.
import type { AmlDriver, AmlVerifyResult, AmlSubject, KacDriver, KacSubject, KacVerifyResult } from './types';

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 131 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export const mockAmlDriver: AmlDriver = {
  name: 'mock',
  isConfigured: true,
  async verify(s: AmlSubject): Promise<AmlVerifyResult> {
    const h = hash(s.userId);
    const bucket = h % 100;
    if (bucket < 80) {
      return {
        result: 'PASS',
        score: 90 - (bucket % 10),
        externalRef: `mock-${h.toString(36)}`,
        driver: 'mock',
        raw: { rule: 'majority-pass' },
      };
    }
    if (bucket < 95) {
      return {
        result: 'WARN',
        score: 50 + (bucket % 10),
        externalRef: `mock-${h.toString(36)}`,
        driver: 'mock',
        reason: 'Mock 시나리오 — 수동 검토 필요 (특이 거래 패턴 시뮬레이션)',
        raw: { rule: 'warn-bucket' },
      };
    }
    return {
      result: 'FAIL',
      score: 20,
      externalRef: `mock-${h.toString(36)}`,
      driver: 'mock',
      reason: 'Mock 시나리오 — PEP/SDN 명단 일치 시뮬레이션',
      raw: { rule: 'fail-bucket' },
    };
  },
};

export const mockKacDriver: KacDriver = {
  name: 'mock',
  isConfigured: true,
  async verifyGp(s: KacSubject): Promise<KacVerifyResult> {
    if (!s.kacNumber || s.kacNumber.length < 4) {
      return {
        status: 'NOT_FOUND',
        driver: 'mock',
        externalRef: null,
        reason: 'K-AC 번호 형식 오류',
      };
    }
    return {
      status: 'VERIFIED',
      driver: 'mock',
      classifications: ['전문개인투자자', 'GP_LICENSE'],
      validFrom: '2025-01-01',
      validUntil: '2028-12-31',
      externalRef: `kac-mock-gp-${s.kacNumber}`,
    };
  },
  async verifyLp(s: KacSubject): Promise<KacVerifyResult> {
    return {
      status: s.kacNumber ? 'VERIFIED' : 'NOT_FOUND',
      driver: 'mock',
      classifications: s.kacNumber ? ['전문개인투자자'] : undefined,
      validFrom: '2025-01-01',
      validUntil: '2028-12-31',
      externalRef: s.kacNumber ? `kac-mock-lp-${s.kacNumber}` : null,
    };
  },
};
