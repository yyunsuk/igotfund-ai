/**
 * F1 진단 분류기 — classifyFounder 유닛 테스트.
 *
 * 5문항 → DealCase 매핑 결정성 회귀. probe 시나리오와 짝.
 */
import { describe, it, expect } from 'vitest';
import {
  classifyFounder,
  type DiagnoseAnswers,
} from '@/app/founder/diagnose/_lib/classify';

function baseAns(o: Partial<DiagnoseAnswers> = {}): DiagnoseAnswers {
  return {
    hasRevenue: false,
    monthlyRevenueKrw: 0,
    hasCorp: false,
    hasMvp: false,
    hasTrackRecord: false,
    domain: 'AI Agent',
    neededFundingKrw: 200_000_000,
    ...o,
  };
}

describe('classifyFounder', () => {
  it('매출 + 법인 + 월매출 ≥ 5M → MATURE (fitScore 92)', () => {
    const r = classifyFounder(
      baseAns({ hasRevenue: true, hasCorp: true, monthlyRevenueKrw: 8_000_000 }),
    );
    expect(r.case).toBe('MATURE');
    expect(r.fitScore).toBe(92);
  });

  it('Mature + 자금 15억 → Series A', () => {
    const r = classifyFounder(
      baseAns({
        hasRevenue: true,
        hasCorp: true,
        monthlyRevenueKrw: 10_000_000,
        neededFundingKrw: 1_500_000_000,
      }),
    );
    expect(r.recommendedRoundType).toBe('Series A');
  });

  it('Mature + 자금 5억 → Pre-A', () => {
    const r = classifyFounder(
      baseAns({
        hasRevenue: true,
        hasCorp: true,
        monthlyRevenueKrw: 8_000_000,
        neededFundingKrw: 500_000_000,
      }),
    );
    expect(r.recommendedRoundType).toBe('Pre-A');
  });

  it('매출 有 + 법인 無 → A_REVENUE_NO_CORP, Seed', () => {
    const r = classifyFounder(
      baseAns({ hasRevenue: true, hasCorp: false, monthlyRevenueKrw: 1_000_000 }),
    );
    expect(r.case).toBe('A_REVENUE_NO_CORP');
    expect(r.recommendedRoundType).toBe('Seed');
  });

  it('아이디어 + 트랙레코드 → B_IDEA_TRACK, Pre-Seed', () => {
    const r = classifyFounder(baseAns({ hasTrackRecord: true }));
    expect(r.case).toBe('B_IDEA_TRACK');
    expect(r.recommendedRoundType).toBe('Pre-Seed');
  });

  it('MVP + 법인 → C_MVP_CORP, Seed', () => {
    const r = classifyFounder(baseAns({ hasMvp: true, hasCorp: true }));
    expect(r.case).toBe('C_MVP_CORP');
    expect(r.recommendedRoundType).toBe('Seed');
  });

  it('정보 부족 fallback → B_IDEA_TRACK with 낮은 신뢰도 (45)', () => {
    const r = classifyFounder(baseAns());
    expect(r.case).toBe('B_IDEA_TRACK');
    expect(r.fitScore).toBe(45);
    expect(r.reasoning.length).toBeGreaterThan(0);
  });

  it('동일 입력은 결정적 (deterministic)', () => {
    const ans = baseAns({ hasRevenue: true, hasCorp: true, monthlyRevenueKrw: 6_000_000 });
    const a = classifyFounder(ans);
    const b = classifyFounder(ans);
    expect(a.case).toBe(b.case);
    expect(a.fitScore).toBe(b.fitScore);
    expect(a.recommendedRoundType).toBe(b.recommendedRoundType);
  });
});
