/**
 * K-AC 위자드 검증·정규화 — pure module.
 *
 * server action(`submitKAcApplication`)에서 분기 로직만 떼어내 단위·probe 양쪽에서
 * 호출 가능하도록 분리했다. Next의 `redirect()`는 액션 안에 두고, 게이트 통과 여부와
 * 입력 정규화 결과만 이 모듈이 책임진다.
 *
 * 규제 게이트 (자본시장법 시행령 § 11-2):
 *   - 연소득 ≥ 1억 OR 금융자산 ≥ 5억 → "적격 LP" 후보
 *   - 위 둘 다 미달 시 'criteria' 거부 사유
 *   - 약관 4종 (위험·락업·GP위탁·K-AC) 미동의 시 'terms' 거부 사유
 */

import { toWonBigInt, toWonBigIntOrNull } from '@/lib/formatters';

export interface KAcRawInput {
  phone: string;
  birthYear: number;
  annualIncomeKrw: number;
  financialAssetsKrw: number;
  hasIncomeProof: boolean;
  hasAssetProof: boolean;
  priorInvestments: number;
  priorExits: number;
  preferredDomain: string;
  typicalCheckKrw: number;
  durationMonths: number;
  yearlyCapacityKrw: number;
  agreeRisk: boolean;
  agreeLockup: boolean;
  agreeGpEntrust: boolean;
  agreeKac: boolean;
}

export const KAC_INCOME_FLOOR_KRW = 100_000_000;
export const KAC_ASSETS_FLOOR_KRW = 500_000_000;

export interface KAcCriteriaResult {
  ok: boolean;
  meetsIncome: boolean;
  meetsAssets: boolean;
  reason: 'meets-income' | 'meets-assets' | 'meets-both' | 'criteria-unmet';
}

export function validateKAcCriteria(input: {
  annualIncomeKrw: number;
  financialAssetsKrw: number;
}): KAcCriteriaResult {
  const meetsIncome = input.annualIncomeKrw >= KAC_INCOME_FLOOR_KRW;
  const meetsAssets = input.financialAssetsKrw >= KAC_ASSETS_FLOOR_KRW;
  const ok = meetsIncome || meetsAssets;
  let reason: KAcCriteriaResult['reason'];
  if (meetsIncome && meetsAssets) reason = 'meets-both';
  else if (meetsIncome) reason = 'meets-income';
  else if (meetsAssets) reason = 'meets-assets';
  else reason = 'criteria-unmet';
  return { ok, meetsIncome, meetsAssets, reason };
}

export interface KAcTermsResult {
  ok: boolean;
  missing: Array<'risk' | 'lockup' | 'gpEntrust' | 'kac'>;
}

export function validateKAcTerms(input: {
  agreeRisk: boolean;
  agreeLockup: boolean;
  agreeGpEntrust: boolean;
  agreeKac: boolean;
}): KAcTermsResult {
  const missing: KAcTermsResult['missing'] = [];
  if (!input.agreeRisk) missing.push('risk');
  if (!input.agreeLockup) missing.push('lockup');
  if (!input.agreeGpEntrust) missing.push('gpEntrust');
  if (!input.agreeKac) missing.push('kac');
  return { ok: missing.length === 0, missing };
}

/** Prisma `data` payload 형태로 정규화. status·submittedAt는 caller에서 설정. */
export function normalizeKAcInput(raw: KAcRawInput) {
  return {
    phone: raw.phone.trim() || null,
    birthYear: raw.birthYear || null,
    annualIncomeKrw: toWonBigInt(raw.annualIncomeKrw),
    financialAssetsKrw: toWonBigInt(raw.financialAssetsKrw),
    incomeProofUrl: raw.hasIncomeProof ? `placeholder://income/${Date.now().toString(36)}` : null,
    assetProofUrl: raw.hasAssetProof ? `placeholder://asset/${Date.now().toString(36)}` : null,
    priorInvestments: Math.max(0, Math.floor(raw.priorInvestments)),
    priorExits: Math.max(0, Math.floor(raw.priorExits)),
    preferredDomain: raw.preferredDomain.trim() || null,
    typicalCheckKrw: toWonBigIntOrNull(raw.typicalCheckKrw),
    durationMonths: raw.durationMonths > 0 ? Math.floor(raw.durationMonths) : null,
    yearlyCapacityKrw: toWonBigIntOrNull(raw.yearlyCapacityKrw),
    agreeRisk: true,
    agreeLockup: true,
    agreeGpEntrust: true,
    agreeKac: true,
  };
}
