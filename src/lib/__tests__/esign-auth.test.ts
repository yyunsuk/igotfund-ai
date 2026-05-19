// P0-2 — 전자서명 본인인증 강제 단위 테스트.
// KBAN 매뉴얼(2023.12) p.6: "이메일 인증 등은 불인정. KISA 등록 전자서명인증사업자 인증만 인정."
import { describe, it, expect } from 'vitest';
import { isAuthSufficient, REQUIRED_AUTH_BY_CATEGORY } from '@/lib/esign/types';

describe('isAuthSufficient (KBAN 본인인증 강도)', () => {
  it('LP_AGREEMENT는 EMAIL 불인정', () => {
    expect(isAuthSufficient('LP_AGREEMENT', 'EMAIL')).toBe(false);
  });

  it('LP_AGREEMENT는 PASS 인정', () => {
    expect(isAuthSufficient('LP_AGREEMENT', 'PASS')).toBe(true);
  });

  it('LP_AGREEMENT는 KAKAO/KB_MOBILE/CERTIFICATE 모두 인정', () => {
    expect(isAuthSufficient('LP_AGREEMENT', 'KAKAO')).toBe(true);
    expect(isAuthSufficient('LP_AGREEMENT', 'KB_MOBILE')).toBe(true);
    expect(isAuthSufficient('LP_AGREEMENT', 'CERTIFICATE')).toBe(true);
  });

  it('LP_AGREEMENT는 PHONE 단독 불인정 (KISA 인증 X)', () => {
    expect(isAuthSufficient('LP_AGREEMENT', 'PHONE')).toBe(false);
  });

  it('CHARTER도 LP_AGREEMENT와 동일 강도', () => {
    expect(isAuthSufficient('CHARTER', 'EMAIL')).toBe(false);
    expect(isAuthSufficient('CHARTER', 'PASS')).toBe(true);
  });

  it('RESOLUTION(의결서)도 PASS 이상 요구', () => {
    expect(isAuthSufficient('RESOLUTION', 'EMAIL')).toBe(false);
    expect(isAuthSufficient('RESOLUTION', 'PASS')).toBe(true);
  });

  it('PRIVACY_CONSENT는 PASS 이상 요구', () => {
    expect(isAuthSufficient('PRIVACY_CONSENT', 'EMAIL')).toBe(false);
    expect(isAuthSufficient('PRIVACY_CONSENT', 'PASS')).toBe(true);
  });

  it('GP_AGREEMENT는 본인 운영 계정 — EMAIL 허용', () => {
    expect(isAuthSufficient('GP_AGREEMENT', 'EMAIL')).toBe(true);
    expect(isAuthSufficient('GP_AGREEMENT', 'PASS')).toBe(true);
  });

  it('GP_EXPLANATION도 GP 본인 — EMAIL 허용', () => {
    expect(isAuthSufficient('GP_EXPLANATION', 'EMAIL')).toBe(true);
  });

  it('STUB은 dev 시뮬레이션 — 모든 카테고리 통과', () => {
    expect(isAuthSufficient('LP_AGREEMENT', 'STUB')).toBe(true);
    expect(isAuthSufficient('CHARTER', 'STUB')).toBe(true);
    expect(isAuthSufficient('RESOLUTION', 'STUB')).toBe(true);
  });
});

describe('REQUIRED_AUTH_BY_CATEGORY 회귀', () => {
  it('모든 KISA 인증 4종이 LP_AGREEMENT에 포함', () => {
    expect(REQUIRED_AUTH_BY_CATEGORY.LP_AGREEMENT).toEqual(
      expect.arrayContaining(['PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE']),
    );
  });

  it('LP_AGREEMENT는 EMAIL을 절대 포함하지 않음', () => {
    expect(REQUIRED_AUTH_BY_CATEGORY.LP_AGREEMENT).not.toContain('EMAIL');
  });
});
