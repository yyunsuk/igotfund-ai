/**
 * Probe Config — shared environment + judge defaults.
 *
 * Wraps the existing test-workers config so probe inherits BASE_URL /
 * TARGET_CREATOR_EMAIL etc. without redefining them.
 */

import { BASE_URL, TARGET_CREATOR_EMAIL } from '../../config';
import type { ProbeConfig, JudgeConfig } from './types';

const FAST_DEBOUNCE_GUARD = process.env.PROBE_FAST_SETTLE === '1';

const DEFAULT_JUDGE: JudgeConfig = {
  // claude-sonnet-4-6 by default — accepts the temperature param ai-sdk emits
  // (claude-opus-4-7 rejects it as deprecated, so it can't be the explorer/judge
  // backbone today). Operator (Claude Code) is still Opus 4.7 — the judge being
  // a different model also reduces self-preference bias (Anthropic 2024 paper).
  // Override per-run with --judge-model=<id> or PROBE_JUDGE_MODEL env.
  model: process.env.PROBE_JUDGE_MODEL || 'claude-sonnet-4-6',
  bidirectional: true,
  positionPermutation: true,
  lengthNormalize: true,
  maxCalls: Number(process.env.PROBE_JUDGE_MAX_CALLS || 200),
};

function getArg(prefix: string): string | undefined {
  const arg = process.argv.slice(2).find((a) => a.startsWith(`--${prefix}=`));
  return arg?.split('=').slice(1).join('=');
}

function hasFlag(flag: string): boolean {
  return process.argv.slice(2).includes(`--${flag}`);
}

export function buildProbeConfig(overrides: Partial<ProbeConfig> = {}): ProbeConfig {
  return {
    baseUrl: BASE_URL,
    tenantId: 0,
    creatorEmail: getArg('creator') || TARGET_CREATOR_EMAIL,
    creatorCookie: '',
    judge: { ...DEFAULT_JUDGE, model: getArg('judge-model') || DEFAULT_JUDGE.model },
    // Default = console + json. `json` is always written so `probe replay` can
    // re-run the same scenario set later. Override with `--reporter=console`
    // alone to skip the json artifact.
    reporters: (getArg('reporter')?.split(',') ?? ['console', 'json']).map((r) => r.trim()),
    filter: getArg('grep') || getArg('scenario') || undefined,
    scenarioDir: getArg('scenario-dir'),
    concurrency: Math.min(Math.max(Number(getArg('concurrency') || 1), 1), 8),
    tags: getArg('tag')?.split(',').map((t) => t.trim()) || undefined,
    bail: hasFlag('bail'),
    verbose: hasFlag('verbose'),
    ...overrides,
  };
}

/** Whether worker fast-mode env was applied (matches CWT --fast contract). */
export function fastModeApplied(): boolean {
  return FAST_DEBOUNCE_GUARD;
}
