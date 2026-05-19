// P1-3 — KVIC 14종 zip 슬롯 정의 검증.
import { describe, it, expect } from 'vitest';
import { KVIC_PACKAGE_SLOTS } from '../legal/build-vics-package';

describe('KVIC_PACKAGE_SLOTS', () => {
  it('최소 14종 이상 정의 (의사록·의결서·GP/LP 동의서 분리로 실제 18종 정도)', () => {
    expect(KVIC_PACKAGE_SLOTS.length).toBeGreaterThanOrEqual(14);
  });

  it('파일명 중복 없음', () => {
    const set = new Set(KVIC_PACKAGE_SLOTS.map((s) => s.filename));
    expect(set.size).toBe(KVIC_PACKAGE_SLOTS.length);
  });

  it('등록신청서·규약·결성총회 의사록·조합원명부는 필수 (optional=false)', () => {
    const required = ['01_등록신청서.pdf', '02_규약.pdf', '03_결성총회_의사록.pdf', '04_조합원명부.pdf'];
    for (const fn of required) {
      const slot = KVIC_PACKAGE_SLOTS.find((s) => s.filename === fn);
      expect(slot).toBeDefined();
      expect(slot?.optional).toBe(false);
    }
  });

  it('신탁 위탁계약서는 20억 이상에서만 활성', () => {
    const slot = KVIC_PACKAGE_SLOTS.find((s) => s.filename.includes('신탁위탁'));
    expect(slot).toBeDefined();
    expect(slot?.optional).toBe(true);
    expect(slot?.conditional?.({ targetSizeKrw: 1_999_999_999n, hasCorporateLp: false })).toBe(false);
    expect(slot?.conditional?.({ targetSizeKrw: 2_000_000_000n, hasCorporateLp: false })).toBe(true);
  });

  it('법인LP 사업자등록증은 법인LP 있을 때만 활성', () => {
    const slot = KVIC_PACKAGE_SLOTS.find((s) => s.filename.includes('법인LP'));
    expect(slot).toBeDefined();
    expect(slot?.optional).toBe(true);
    expect(slot?.conditional?.({ targetSizeKrw: 1_000_000_000n, hasCorporateLp: false })).toBe(false);
    expect(slot?.conditional?.({ targetSizeKrw: 1_000_000_000n, hasCorporateLp: true })).toBe(true);
  });
});
