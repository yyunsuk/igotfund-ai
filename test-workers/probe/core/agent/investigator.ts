/**
 * Investigator — failure analyzer.
 *
 * Given a failed ScenarioRunResult plus the source YAML metadata, produce a
 * root-cause hypothesis, a list of suspect file paths, and recommended next
 * actions. Designed for the *human + Claude Code* loop: the output is consumed
 * directly by an LLM operator to drive code hunt → fix → re-verify.
 *
 * Two layers:
 *   1. Heuristic — runs always (free, deterministic). Pattern-matches assertion
 *      labels / scenario tags / step plugin refs to known surface areas.
 *   2. LLM — opt-in (cost). Calls the configured judge model with the failure
 *      payload to generate richer hypotheses.
 *
 * Both layers feed into Reporter.markdown's "## 🔍 Investigation" section.
 */

import type {
  Scenario, ScenarioRunResult, StepRunResult, AssertionResult, JudgeConfig,
} from '../types';
import { parseLLMJson } from '../lib/json-parser';
import { truncate } from '../lib/string-utils';

export interface InvestigationFinding {
  /** Short one-line summary readable in a CI badge. */
  headline: string;
  /** Best guess root cause(s), written for an LLM operator (not end-user). */
  hypotheses: string[];
  /** Files / functions to grep first. */
  suspectAreas: string[];
  /** Specific grep/Read commands a Claude Code operator can run verbatim. */
  recommendedActions: string[];
  /** "high" | "medium" | "low" — heuristic severity from tags + leak words. */
  severity: 'high' | 'medium' | 'low';
  /** Did the LLM agent produce this, or pure heuristic? */
  source: 'heuristic' | 'llm' | 'merged';
}

// ---------------------------------------------------------------------------
// Public entry — investigate one failure
// ---------------------------------------------------------------------------

export async function investigate(
  result: ScenarioRunResult,
  options: { judge?: JudgeConfig; useLlm?: boolean } = {},
): Promise<InvestigationFinding> {
  const heuristic = heuristicInvestigate(result);
  if (!options.useLlm || !options.judge) return heuristic;

  try {
    const llm = await llmInvestigate(result, options.judge);
    return mergeFindings(heuristic, llm);
  } catch (err) {
    return {
      ...heuristic,
      hypotheses: [...heuristic.hypotheses, `(LLM investigator unavailable: ${err instanceof Error ? err.message : String(err)})`],
    };
  }
}

// ---------------------------------------------------------------------------
// Heuristic layer — fast pattern matching on the failure shape.
// ---------------------------------------------------------------------------

interface SurfacePattern {
  match: (s: Scenario, step: StepRunResult, a: AssertionResult) => boolean;
  suspectAreas: string[];
  recommendedActions: string[];
  hypothesis: (s: Scenario, step: StepRunResult, a: AssertionResult) => string;
  severity: 'high' | 'medium' | 'low';
}

const SURFACE_PATTERNS: SurfacePattern[] = [
  {
    match: (s, _step, a) =>
      s.tags?.includes('scope') === true &&
      (a.label?.includes('새지 않') === true || a.label?.includes('leak') === true || a.label?.includes('violations') === true),
    severity: 'high',
    suspectAreas: [
      'src/app/api/user/knowledge/route.ts',
      'src/shared/lib/workspace.ts (getCurrentTenantAndWorkspace)',
      'src/core/knowledge/scope-guard.ts',
      'src/core/knowledge/repositories/knowledge.repository.ts',
    ],
    recommendedActions: [
      'Grep "workspaceScope" in src/app/api/user/knowledge/',
      'Grep "ACTIVE_WORKSPACE_COOKIE" in src/shared/lib/',
      'Read src/app/api/user/knowledge/route.ts and verify the GET handler filters by workspaceId before returning',
    ],
    hypothesis: (_s, _step, _a) =>
      'List API may not be filtering by the active workspace when workspaceScope=default; rows from sibling workspaces leak through. This is the highest-risk class of bug because it crosses tenancy boundaries.',
  },
  {
    match: (s, step, _a) =>
      s.tags?.includes('matrix') === true && step.label.includes('matrix') === false,
    severity: 'medium',
    suspectAreas: [
      'src/core/knowledge/ingestion/auto-approve-matrix.ts',
      'test-workers/probe/plugins/knowledge-base/lib.ts (KIND_SOURCE_MATRIX mirror)',
    ],
    recommendedActions: [
      'Diff KIND_SOURCE_MATRIX between src/core/knowledge/ingestion/auto-approve-matrix.ts and test-workers/probe/plugins/knowledge-base/lib.ts',
    ],
    hypothesis: () =>
      'Auto-approve matrix mirror in the probe plugin may have drifted from the SUT source of truth. Reconcile the two tables.',
  },
  {
    match: (s, _step, a) =>
      s.tags?.includes('ingestion') === true && a.expected === 2 && a.actual === 1,
    severity: 'low',
    suspectAreas: [
      'src/core/knowledge/ingestion/dispatcher.ts',
      'src/core/knowledge/ingestion/auto-approve-matrix.ts',
      'src/app/api/user/knowledge/route.ts (POST handler dedup logic)',
    ],
    recommendedActions: [
      'Grep "sourceRef" usage in dispatcher to confirm whether KB POST creates one row per call or dedups by content hash',
      'Read POST handler — does it short-circuit on duplicate body?',
    ],
    hypothesis: () =>
      'Two POSTs with identical body returned only one row. Either the server dedups silently (likely scenario assumption mismatch) or one of the POSTs failed silently. Verify by inspecting status codes of both create calls.',
  },
  {
    match: (_s, _step, a) =>
      typeof a.expected === 'number' && a.actual === 0 && (a.label?.includes('count') === true),
    severity: 'medium',
    suspectAreas: [
      'src/shared/lib/workspace.ts (cookie name + parser)',
      'src/middleware.ts',
      'src/app/api/user/knowledge/route.ts (workspaceId derivation in POST)',
    ],
    recommendedActions: [
      'Grep "active-workspace" in src/ to find the actual cookie name',
      'Grep "workspaceId" in src/app/api/user/knowledge/route.ts POST handler',
      'Inspect the response body of the create-knowledge driver call: was workspaceId set on the row?',
    ],
    hypothesis: () =>
      'POST claims success but the SQL count is zero — likely the workspaceId cookie sent by the probe HTTP client (`fantalk.active-workspace`) is not the cookie name the server reads, so the row got persisted with workspaceId=NULL (TENANT scope) and our workspace-scoped count missed it.',
  },
];

function heuristicInvestigate(result: ScenarioRunResult): InvestigationFinding {
  const failedStep = result.steps.find((s) => !s.passed && !s.skipped);
  const failedAssertion = failedStep?.assertions.find((a) => !a.passed);
  const headline = failedStep
    ? `${failedStep.label} → ${failedAssertion?.label ?? 'step error'}`
    : result.error ?? 'unknown failure';

  if (!failedStep || !failedAssertion) {
    return {
      headline,
      hypotheses: ['No assertion-level failure recorded; see scenario.error for the abort reason.'],
      suspectAreas: [],
      recommendedActions: ['Read the raw run JSON for the full step trace.'],
      severity: 'low',
      source: 'heuristic',
    };
  }

  const matched = SURFACE_PATTERNS.filter((p) => p.match(result.scenario, failedStep, failedAssertion));
  if (matched.length === 0) {
    return {
      headline,
      hypotheses: [
        `Generic assertion failure: expected ${JSON.stringify(failedAssertion.expected)}, got ${JSON.stringify(failedAssertion.actual)}.`,
      ],
      suspectAreas: stepRefSuspects(failedStep),
      recommendedActions: [
        `Read the scenario YAML and the captured step output: ${truncate(JSON.stringify(failedStep.output ?? {}), 200)}`,
      ],
      severity: 'low',
      source: 'heuristic',
    };
  }

  return {
    headline,
    hypotheses: matched.map((p) => p.hypothesis(result.scenario, failedStep, failedAssertion)),
    suspectAreas: dedupe(matched.flatMap((p) => p.suspectAreas)),
    recommendedActions: dedupe(matched.flatMap((p) => p.recommendedActions)),
    severity: matched.reduce<'high' | 'medium' | 'low'>(
      (acc, p) => (p.severity === 'high' || acc === 'high' ? 'high' : p.severity === 'medium' || acc === 'medium' ? 'medium' : 'low'),
      'low',
    ),
    source: 'heuristic',
  };
}

function stepRefSuspects(step: StepRunResult): string[] {
  // Lowest-effort hint: the step label encodes "act <plugin>/<driver>" — surface it.
  const m = step.label.match(/^(?:act|inspect)\s+([^/]+)\/(.+)$/);
  if (!m) return [];
  return [`test-workers/probe/plugins/${m[1]}/(drivers|inspectors).ts → ${m[2]}`];
}

// ---------------------------------------------------------------------------
// LLM layer — calls the judge model for richer hypotheses.
// ---------------------------------------------------------------------------

async function llmInvestigate(
  result: ScenarioRunResult,
  judge: JudgeConfig,
): Promise<InvestigationFinding> {
  const failedStep = result.steps.find((s) => !s.passed && !s.skipped);
  const failedAssertion = failedStep?.assertions.find((a) => !a.passed);

  const prompt = `You are a senior engineer reviewing a failed integration test for a Knowledge Base API.

Goal: produce a JSON object with these fields:
  - "hypotheses": string[]   // 1-3 concrete root-cause guesses, each one sentence
  - "suspectAreas": string[] // file paths (relative to repo root) most likely involved
  - "recommendedActions": string[] // exact grep / Read commands a code-reading agent should run
  - "severity": "high" | "medium" | "low"

Scenario name: ${result.scenario.name}
Description: ${result.scenario.description ?? '(none)'}
Tags: ${(result.scenario.tags ?? []).join(', ') || '(none)'}

Failed step: ${failedStep?.label}
Failed assertion: ${failedAssertion?.label}
Expected: ${truncate(JSON.stringify(failedAssertion?.expected), 300)}
Actual:   ${truncate(JSON.stringify(failedAssertion?.actual), 300)}
${failedAssertion?.message ? `Assertion message: ${failedAssertion.message}\n` : ''}
${failedStep?.error ? `Step error: ${failedStep.error}\n` : ''}

Repository hints: This is FanTalk (Next.js 15 + Prisma 6 multi-tenant). Knowledge API
lives under src/app/api/user/knowledge/. Workspace resolution uses
getCurrentTenantAndWorkspace from src/shared/lib/workspace.ts and an active-workspace
cookie. Auto-approve matrix lives at src/core/knowledge/ingestion/auto-approve-matrix.ts.

Return strict JSON only.`;

  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(judge.model),
    prompt,
    maxTokens: 600,
  });

  const parsed = parseLLMJson<{
    hypotheses: string[]; suspectAreas: string[]; recommendedActions: string[];
    severity: 'high' | 'medium' | 'low';
  }>(out.text);

  if (!parsed) {
    return {
      headline: 'LLM returned unparseable response',
      hypotheses: [out.text.slice(0, 300)],
      suspectAreas: [],
      recommendedActions: [],
      severity: 'low',
      source: 'llm',
    };
  }

  return {
    headline: failedStep
      ? `${failedStep.label} → ${failedAssertion?.label ?? 'step error'}`
      : 'unknown',
    hypotheses: parsed.hypotheses ?? [],
    suspectAreas: parsed.suspectAreas ?? [],
    recommendedActions: parsed.recommendedActions ?? [],
    severity: parsed.severity ?? 'medium',
    source: 'llm',
  };
}

// ---------------------------------------------------------------------------
// Merge heuristic + LLM (LLM additions, not replacements)
// ---------------------------------------------------------------------------

function mergeFindings(h: InvestigationFinding, l: InvestigationFinding): InvestigationFinding {
  return {
    headline: h.headline,
    hypotheses: dedupe([...h.hypotheses, ...l.hypotheses]),
    suspectAreas: dedupe([...h.suspectAreas, ...l.suspectAreas]),
    recommendedActions: dedupe([...h.recommendedActions, ...l.recommendedActions]),
    severity: severityMax(h.severity, l.severity),
    source: 'merged',
  };
}

function severityMax(a: 'high' | 'medium' | 'low', b: 'high' | 'medium' | 'low'): 'high' | 'medium' | 'low' {
  if (a === 'high' || b === 'high') return 'high';
  if (a === 'medium' || b === 'medium') return 'medium';
  return 'low';
}

function dedupe<T>(xs: T[]): T[] { return [...new Set(xs)]; }

// ---------------------------------------------------------------------------
// Lazy AI loader (mirrors core/judge.ts cache; investigator runs only on demand
// so we keep its own promise cell rather than reaching into judge.ts internals).
// ---------------------------------------------------------------------------

let _aiCache: Promise<{
  generateText: typeof import('ai').generateText;
  anthropicModel: ReturnType<typeof import('@ai-sdk/anthropic').createAnthropic>;
}> | null = null;

async function loadAi(): Promise<{
  generateText: typeof import('ai').generateText;
  anthropicModel: ReturnType<typeof import('@ai-sdk/anthropic').createAnthropic>;
}> {
  if (!_aiCache) {
    _aiCache = (async () => {
      const [{ createAnthropic }, { generateText }] = await Promise.all([
        import('@ai-sdk/anthropic'),
        import('ai'),
      ]);
      return { generateText, anthropicModel: createAnthropic() };
    })();
  }
  return _aiCache;
}
