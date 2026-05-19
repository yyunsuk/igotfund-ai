// P1-4 — 외부 서류 슬롯 정의 + 발급일 검증 단위 테스트.
import { describe, it, expect } from 'vitest';
import { LegalDocCategory } from '@prisma/client';
import {
  EXTERNAL_DOC_SLOTS,
  isSlotApplicable,
  slotByCategory,
  validateIssueDate,
} from '../legal/external-doc-slots';

describe('EXTERNAL_DOC_SLOTS', () => {
  it('7종 정의', () => {
    expect(EXTERNAL_DOC_SLOTS).toHaveLength(7);
  });

  it('카테고리 중복 없음', () => {
    const set = new Set(EXTERNAL_DOC_SLOTS.map((s) => s.category));
    expect(set.size).toBe(EXTERNAL_DOC_SLOTS.length);
  });

  it('잔액증명서·GP 신용정보는 발급일 검증 필수', () => {
    expect(slotByCategory(LegalDocCategory.BANK_BALANCE_CERT)?.requiresIssueDate).toBe(true);
    expect(slotByCategory(LegalDocCategory.GP_CREDIT_REPORT)?.requiresIssueDate).toBe(true);
  });

  it('나머지는 발급일 검증 불요', () => {
    expect(slotByCategory(LegalDocCategory.TAX_NO_CERT)?.requiresIssueDate).toBe(false);
    expect(slotByCategory(LegalDocCategory.BANK_TXN_PROOF)?.requiresIssueDate).toBe(false);
    expect(slotByCategory(LegalDocCategory.FORMATION_PLAN_APPROVAL)?.requiresIssueDate).toBe(false);
  });

  it('법인LP 없으면 CORP_LP_BIZREG 슬롯 비활성', () => {
    const slot = slotByCategory(LegalDocCategory.CORP_LP_BIZREG)!;
    expect(isSlotApplicable(slot, { hasCorporateLp: false, targetSizeKrw: 1_000_000_000n })).toBe(false);
    expect(isSlotApplicable(slot, { hasCorporateLp: true, targetSizeKrw: 1_000_000_000n })).toBe(true);
  });

  it('출자총액 20억 미만이면 신탁 위탁계약서 슬롯 비활성', () => {
    const slot = slotByCategory(LegalDocCategory.TRUST_AGREEMENT)!;
    expect(isSlotApplicable(slot, { hasCorporateLp: false, targetSizeKrw: 1_999_999_999n })).toBe(false);
    expect(isSlotApplicable(slot, { hasCorporateLp: false, targetSizeKrw: 2_000_000_000n })).toBe(true);
    expect(isSlotApplicable(slot, { hasCorporateLp: false, targetSizeKrw: 3_000_000_000n })).toBe(true);
  });
});

describe('validateIssueDate', () => {
  const now = new Date('2026-05-19T10:00:00Z');

  it('null → 실패', () => {
    expect(validateIssueDate(null, now).ok).toBe(false);
  });

  it('미래 → 실패', () => {
    const future = new Date('2026-05-20T10:00:00Z');
    const v = validateIssueDate(future, now);
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/미래/);
  });

  it('당일 발급 → ok', () => {
    expect(validateIssueDate(now, now).ok).toBe(true);
  });

  it('7일 전 → ok (경계값)', () => {
    const sevenAgo = new Date('2026-05-12T10:00:00Z');
    expect(validateIssueDate(sevenAgo, now).ok).toBe(true);
  });

  it('8일 전 → 실패', () => {
    const eightAgo = new Date('2026-05-11T09:59:59Z');
    const v = validateIssueDate(eightAgo, now);
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/7일 이내/);
  });
});
