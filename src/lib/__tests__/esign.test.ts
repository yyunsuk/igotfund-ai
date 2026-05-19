// e-sign hash chain 단위 테스트.
import { describe, it, expect } from 'vitest';
import { nextHash } from '../esign';

describe('nextHash (hash chain)', () => {
  it('동일 입력에 대해 deterministic', () => {
    const a = nextHash('genesis', 'doc1:1:2026-01-01T00:00:00Z');
    const b = nextHash('genesis', 'doc1:1:2026-01-01T00:00:00Z');
    expect(a).toBe(b);
  });

  it('prevHash 다르면 다른 결과', () => {
    const a = nextHash('aaaaaaaa', 'payload');
    const b = nextHash('bbbbbbbb', 'payload');
    expect(a).not.toBe(b);
  });

  it('payload 다르면 다른 결과', () => {
    const a = nextHash('prev', 'payload-A');
    const b = nextHash('prev', 'payload-B');
    expect(a).not.toBe(b);
  });

  it('12자리 hex 출력', () => {
    const h = nextHash('genesis', 'first');
    expect(h).toMatch(/^[0-9a-f]+$/);
    expect(h.length).toBeLessThanOrEqual(12);
  });
});
