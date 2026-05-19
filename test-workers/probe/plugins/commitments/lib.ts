/**
 * commitments plugin — markers + email prefixes.
 * Prisma 클라이언트는 `core/prisma`의 공유 싱글톤을 사용.
 */
export { prisma } from '../../core/prisma';

export const PROBE_COMMIT_MARKER = 'probe-commitment';
export const PROBE_COMMIT_GP_EMAIL = 'probe-commit-gp@igotfund.local';
export const PROBE_COMMIT_LP_EMAIL_PREFIX = 'probe-commit-lp-';
