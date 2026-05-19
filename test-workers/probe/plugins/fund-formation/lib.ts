/**
 * fund-formation plugin — markers + slug helper.
 * Prisma 클라이언트는 `core/prisma`의 공유 싱글톤을 사용 (test-workers는 한 process이므로 격리 불필요).
 */
export { prisma } from '../../core/prisma';

/** Used to tag probe-created rows so cleanup can find them safely. */
export const PROBE_MARKER = 'probe-fund-formation';

export function probeSlug(prefix: string): string {
  return `${PROBE_MARKER}-${prefix}-${Date.now().toString(36)}`;
}
