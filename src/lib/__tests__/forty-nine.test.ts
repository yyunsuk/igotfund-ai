// 49인 한도 로직 — pure 헬퍼 (DB 의존 없는 단위만).
import { describe, it, expect } from 'vitest';
import { FORTY_NINE_HARD_LIMIT, ALERT_THRESHOLDS } from '../forty-nine/check';

describe('49인 한도 상수', () => {
  it('hard limit는 49', () => {
    expect(FORTY_NINE_HARD_LIMIT).toBe(49);
  });

  it('알림 임계점은 오름차순으로 정렬되어야 한다', () => {
    const sorted = [...ALERT_THRESHOLDS].sort((a, b) => a - b);
    expect([...ALERT_THRESHOLDS]).toEqual(sorted);
  });

  it('모든 임계점은 hard limit 이하', () => {
    for (const t of ALERT_THRESHOLDS) {
      expect(t).toBeLessThanOrEqual(FORTY_NINE_HARD_LIMIT);
    }
  });

  it('hard limit 자체가 마지막 임계점이어야 한다', () => {
    expect(ALERT_THRESHOLDS[ALERT_THRESHOLDS.length - 1]).toBe(FORTY_NINE_HARD_LIMIT);
  });
});
