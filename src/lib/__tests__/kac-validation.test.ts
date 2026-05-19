/**
 * K-AC 위자드 검증·정규화 유닛 테스트.
 *
 * probe 시나리오와 같은 자격·약관·정규화 게이트를 vitest에서도 회귀로 잡는다.
 * (probe는 통합·DB까지, vitest는 pure logic 빠른 피드백 — 양쪽이 둘 다 보호 레일.)
 */
import { describe, it, expect } from 'vitest';
import {
  validateKAcCriteria,
  validateKAcTerms,
  normalizeKAcInput,
  KAC_INCOME_FLOOR_KRW,
  KAC_ASSETS_FLOOR_KRW,
  type KAcRawInput,
} from '@/app/investor/kac/apply/_lib/validation';

function baseRaw(overrides: Partial<KAcRawInput> = {}): KAcRawInput {
  return {
    phone: '010-1234-5678',
    birthYear: 1985,
    annualIncomeKrw: 150_000_000,
    financialAssetsKrw: 600_000_000,
    hasIncomeProof: true,
    hasAssetProof: true,
    priorInvestments: 2,
    priorExits: 0,
    preferredDomain: 'AI Agent',
    typicalCheckKrw: 50_000_000,
    durationMonths: 60,
    yearlyCapacityKrw: 300_000_000,
    agreeRisk: true,
    agreeLockup: true,
    agreeGpEntrust: true,
    agreeKac: true,
    ...overrides,
  };
}

describe('validateKAcCriteria', () => {
  it('소득·자산 모두 미달 → criteria-unmet', () => {
    const r = validateKAcCriteria({
      annualIncomeKrw: KAC_INCOME_FLOOR_KRW - 1,
      financialAssetsKrw: KAC_ASSETS_FLOOR_KRW - 1,
    });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('criteria-unmet');
  });

  it('소득 경계값 (1억) 통과 → meets-income', () => {
    const r = validateKAcCriteria({
      annualIncomeKrw: KAC_INCOME_FLOOR_KRW,
      financialAssetsKrw: 0,
    });
    expect(r.ok).toBe(true);
    expect(r.reason).toBe('meets-income');
  });

  it('자산 경계값 (5억) 통과 → meets-assets', () => {
    const r = validateKAcCriteria({
      annualIncomeKrw: 0,
      financialAssetsKrw: KAC_ASSETS_FLOOR_KRW,
    });
    expect(r.ok).toBe(true);
    expect(r.reason).toBe('meets-assets');
  });

  it('둘 다 충족 → meets-both', () => {
    const r = validateKAcCriteria({
      annualIncomeKrw: 200_000_000,
      financialAssetsKrw: 1_000_000_000,
    });
    expect(r.ok).toBe(true);
    expect(r.reason).toBe('meets-both');
  });
});

describe('validateKAcTerms', () => {
  it('4개 약관 모두 동의 → ok=true, missing=[]', () => {
    const r = validateKAcTerms({
      agreeRisk: true,
      agreeLockup: true,
      agreeGpEntrust: true,
      agreeKac: true,
    });
    expect(r.ok).toBe(true);
    expect(r.missing).toEqual([]);
  });

  it('일부 미동의 → ok=false, missing에 누락 항목', () => {
    const r = validateKAcTerms({
      agreeRisk: false,
      agreeLockup: true,
      agreeGpEntrust: false,
      agreeKac: true,
    });
    expect(r.ok).toBe(false);
    expect(r.missing).toEqual(['risk', 'gpEntrust']);
  });
});

describe('normalizeKAcInput', () => {
  it('공백·음수·실수 정규화', () => {
    const n = normalizeKAcInput(
      baseRaw({
        phone: '  ',
        priorInvestments: -5,
        priorExits: 2.9,
        preferredDomain: '   ',
        typicalCheckKrw: 0,
        durationMonths: -1,
        yearlyCapacityKrw: 0,
      }),
    );
    expect(n.phone).toBeNull();
    expect(n.priorInvestments).toBe(0);
    expect(n.priorExits).toBe(2);
    expect(n.preferredDomain).toBeNull();
    expect(n.typicalCheckKrw).toBeNull();
    expect(n.durationMonths).toBeNull();
    expect(n.yearlyCapacityKrw).toBeNull();
  });

  it('정상 입력은 BigInt로 변환', () => {
    const n = normalizeKAcInput(baseRaw());
    expect(n.annualIncomeKrw).toBe(150_000_000n);
    expect(n.financialAssetsKrw).toBe(600_000_000n);
    expect(n.typicalCheckKrw).toBe(50_000_000n);
    expect(n.yearlyCapacityKrw).toBe(300_000_000n);
    expect(n.durationMonths).toBe(60);
  });

  it('hasIncomeProof=false 시 incomeProofUrl=null', () => {
    const n = normalizeKAcInput(baseRaw({ hasIncomeProof: false, hasAssetProof: false }));
    expect(n.incomeProofUrl).toBeNull();
    expect(n.assetProofUrl).toBeNull();
  });

  it('약관은 항상 true로 영속화 (사전 게이트 통과 가정)', () => {
    const n = normalizeKAcInput(
      baseRaw({ agreeRisk: false, agreeLockup: false, agreeGpEntrust: false, agreeKac: false }),
    );
    expect(n.agreeRisk).toBe(true);
    expect(n.agreeLockup).toBe(true);
    expect(n.agreeGpEntrust).toBe(true);
    expect(n.agreeKac).toBe(true);
  });
});
