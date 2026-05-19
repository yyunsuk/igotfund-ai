// Storage 헬퍼 단위 테스트.
import { describe, it, expect } from 'vitest';
import { buildObjectKey, humanFileSize } from '../storage';

describe('buildObjectKey', () => {
  it('category와 ownerId 조합 + sanitized filename', () => {
    const key = buildObjectKey('dataroom/pitch', 'cm1234567890abcdef', 'My Deck v2.pdf');
    expect(key).toMatch(/^dataroom\/pitch\//);
    expect(key).toContain('cm1234567890');
    expect(key).toContain('My_Deck_v2.pdf');
  });

  it('한글 파일명도 보존', () => {
    const key = buildObjectKey('legal', 'owner123', '약정서_v1.0.pdf');
    expect(key).toContain('약정서_v1.0.pdf');
  });

  it('악성 문자 sanitize', () => {
    const key = buildObjectKey('cat', 'owner', '../../etc/passwd');
    expect(key).not.toContain('/../');
  });
});

describe('humanFileSize', () => {
  it('bytes < 1KB', () => {
    expect(humanFileSize(500)).toBe('500 B');
  });
  it('KB', () => {
    expect(humanFileSize(2048)).toBe('2.0 KB');
  });
  it('MB', () => {
    expect(humanFileSize(2 * 1024 * 1024)).toBe('2.0 MB');
  });
  it('GB', () => {
    expect(humanFileSize(2 * 1024 * 1024 * 1024)).toBe('2.00 GB');
  });
});
