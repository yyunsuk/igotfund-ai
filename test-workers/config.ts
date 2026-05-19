/**
 * Test Worker Configuration — igotfund-ai-solo.
 *
 * Centralized config for test server target + database URL.
 * All probe runs share these.
 */

const SERVER_URLS: Record<string, string> = {
  local: 'http://localhost:4321',
  production: 'https://igotfund.io',
};

const target = process.env.TEST_TARGET || 'local';
export const BASE_URL = process.env.TEST_BASE_URL || SERVER_URLS[target] || SERVER_URLS.local;

/** Optional: a fixture GP email for scenarios that need to authenticate. */
export const TARGET_CREATOR_EMAIL =
  process.env.TEST_CREATOR_EMAIL || 'gp.jung@igotfund.io';

/** Database URL pulled from the project .env (loaded by tsx --env-file=.env). */
export const DATABASE_URL = process.env.DATABASE_URL || '';
