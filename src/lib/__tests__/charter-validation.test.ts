// P0-5 — 표준규약 검증 단위 테스트.
// KBAN 매뉴얼 (2023.12) 규약 작성 시 유의사항 회귀.
import { describe, it, expect } from 'vitest';
import {
  validateCharterCompliance,
  hasCriticalIssue,
  firstCriticalMessage,
  type CharterInput,
} from '../legal/charter-validation';

const base = (o: Partial<CharterInput> = {}): CharterInput => ({
  name: '아젠트 시드 개인투자조합 1호',
  targetSize: 2_000_000_000,
  minCheck: 50_000_000,
  durationMonths: 48,
  ...o,
});

describe('validateCharterCompliance', () => {
  it('happy path — 0 issues', () => {
    const issues = validateCharterCompliance(base({ durationMonths: 60 }));
    expect(issues).toHaveLength(0);
  });

  it('조합명 2자 미만 → critical NAME_TOO_SHORT', () => {
    const issues = validateCharterCompliance(base({ name: '가', durationMonths: 60 }));
    expect(issues.some((i) => i.code === 'NAME_TOO_SHORT')).toBe(true);
  });

  it('조합명 첫 글자 영문 → critical NAME_KO_FIRST', () => {
    const issues = validateCharterCompliance(
      base({ name: 'Agent Seed Fund', durationMonths: 60 }),
    );
    expect(issues.some((i) => i.code === 'NAME_KO_FIRST')).toBe(true);
  });

  it('금지 명칭 (벤처투자조합) → critical NAME_FORBIDDEN', () => {
    const issues = validateCharterCompliance(
      base({ name: '아젠트 벤처투자조합', durationMonths: 60 }),
    );
    expect(issues.some((i) => i.code === 'NAME_FORBIDDEN')).toBe(true);
  });

  it('금지 명칭 (홀딩스) → critical NAME_FORBIDDEN', () => {
    const issues = validateCharterCompliance(
      base({ name: '아젠트 홀딩스 1호', durationMonths: 60 }),
    );
    expect(issues.some((i) => i.code === 'NAME_FORBIDDEN')).toBe(true);
  });

  it('금지 명칭 (인베스트먼트) → critical NAME_FORBIDDEN', () => {
    const issues = validateCharterCompliance(
      base({ name: '아젠트 인베스트먼트', durationMonths: 60 }),
    );
    expect(issues.some((i) => i.code === 'NAME_FORBIDDEN')).toBe(true);
  });

  it('출자 1좌 100만원 미만 → critical MIN_UNIT', () => {
    const issues = validateCharterCompliance(
      base({ minCheck: 500_000, durationMonths: 60 }),
    );
    expect(issues.some((i) => i.code === 'MIN_UNIT')).toBe(true);
  });

  it('출자 총액 1억원 미만 → critical MIN_TOTAL', () => {
    const issues = validateCharterCompliance(
      base({ targetSize: 50_000_000, durationMonths: 60 }),
    );
    expect(issues.some((i) => i.code === 'MIN_TOTAL')).toBe(true);
  });

  it('존속기간 5년 미만 → critical MIN_DURATION', () => {
    const issues = validateCharterCompliance(base({ durationMonths: 48 }));
    expect(issues.some((i) => i.code === 'MIN_DURATION')).toBe(true);
  });

  it('GP 출자비중 3% 미만 → critical MIN_GP_STAKE', () => {
    const issues = validateCharterCompliance(
      base({
        durationMonths: 60,
        targetSize: 1_000_000_000,
        gpCommittedKrw: 20_000_000, // 2%
      }),
    );
    expect(issues.some((i) => i.code === 'MIN_GP_STAKE')).toBe(true);
  });

  it('GP 출자비중 3% 이상 → no MIN_GP_STAKE', () => {
    const issues = validateCharterCompliance(
      base({
        durationMonths: 60,
        targetSize: 1_000_000_000,
        gpCommittedKrw: 30_000_000, // 3%
      }),
    );
    expect(issues.some((i) => i.code === 'MIN_GP_STAKE')).toBe(false);
  });

  it('gpCommittedKrw 미지정 → MIN_GP_STAKE skip', () => {
    const issues = validateCharterCompliance(base({ durationMonths: 60 }));
    expect(issues.some((i) => i.code === 'MIN_GP_STAKE')).toBe(false);
  });

  it('다중 위반 — 첫 글자 영문 + 1좌 미달 + 존속 미달', () => {
    const issues = validateCharterCompliance({
      name: 'Bad Fund',
      targetSize: 2_000_000_000,
      minCheck: 500_000,
      durationMonths: 24,
    });
    expect(issues.length).toBeGreaterThanOrEqual(3);
    expect(hasCriticalIssue(issues)).toBe(true);
  });
});

describe('hasCriticalIssue / firstCriticalMessage', () => {
  it('empty → false / null', () => {
    expect(hasCriticalIssue([])).toBe(false);
    expect(firstCriticalMessage([])).toBeNull();
  });

  it('critical 1건 → true + 메시지', () => {
    const issues = validateCharterCompliance(base({ durationMonths: 24 }));
    expect(hasCriticalIssue(issues)).toBe(true);
    expect(firstCriticalMessage(issues)).toMatch(/존속기간/);
  });
});
