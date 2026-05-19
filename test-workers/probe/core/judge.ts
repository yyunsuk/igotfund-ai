/**
 * Assertion Engine — deterministic + LLM rubric/pairwise.
 *
 * Strategy (sub-agent SOTA review):
 * - Run cheap deterministic asserts first; LLM calls only when those pass.
 * - LLM pointwise rubric for descriptive scoring.
 * - LLM pairwise for regression (A-vs-B, optionally bidirectional to mitigate position bias).
 * - Position permutation + length-normalize hints in rubric prompts (bias mitigation).
 *
 * Default judge model is governed by ProbeConfig.judge.model (default = claude-opus-4-7,
 * per the user's "dogfood with the latest model" decision).
 */

import type {
  Assertion, AssertionResult, ScenarioContext, JudgeConfig,
} from './types';
import { parseLLMJson } from './lib/json-parser';
import { truncate, asString } from './lib/string-utils';

/**
 * Minimal JSONPath supporting `$.a.b`, `$.a[*].b`, and `$.a[0].b` — the patterns
 * we actually use in scenarios. Returns matching values as a flat array.
 */
function jsonPathQuery(json: unknown, path: string): unknown[] {
  if (path === '$' || path === '$.') return [json];
  if (!path.startsWith('$')) return [];
  const tokens = path.slice(1).match(/\.[^.[]+|\[\*\]|\[\d+\]/g) ?? [];
  let cursor: unknown[] = [json];
  for (const token of tokens) {
    const next: unknown[] = [];
    for (const node of cursor) {
      if (node == null) continue;
      if (token === '[*]') {
        if (Array.isArray(node)) next.push(...node);
        else if (typeof node === 'object') next.push(...Object.values(node as Record<string, unknown>));
      } else if (token.startsWith('[')) {
        const idx = Number(token.slice(1, -1));
        if (Array.isArray(node)) next.push(node[idx]);
      } else {
        const key = token.slice(1);
        if (typeof node === 'object') next.push((node as Record<string, unknown>)[key]);
      }
    }
    cursor = next;
  }
  return cursor;
}

// ----------------------------------------------------------------------------
// Public entry — evaluate a list of assertions in order.
// ----------------------------------------------------------------------------

export async function evaluateAssertions(
  ctx: ScenarioContext,
  subject: unknown,
  assertions: Assertion[],
): Promise<AssertionResult[]> {
  const results: AssertionResult[] = [];

  for (const assertion of assertions) {
    const isExpensive =
      assertion.type === 'llm_rubric' ||
      assertion.type === 'llm_pairwise' ||
      assertion.type === 'plugin_scorer';

    // Cost gate: skip expensive asserts if a previous deterministic assert in the same step failed.
    if (isExpensive && results.some((r) => !r.passed && r.weight > 0)) {
      results.push({
        type: assertion.type,
        label: assertion.label ?? defaultLabel(assertion),
        passed: false,
        weight: 0,
        score: 0,
        message: 'skipped — preceding deterministic assertion failed (cost gate)',
      });
      continue;
    }

    try {
      const result = await runAssertion(ctx, subject, assertion);
      results.push(result);
    } catch (err) {
      results.push({
        type: assertion.type,
        label: assertion.label ?? defaultLabel(assertion),
        passed: false,
        weight: assertion.weight ?? 1,
        score: 0,
        message: `assertion error: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  return results;
}

async function runAssertion(
  ctx: ScenarioContext,
  subject: unknown,
  a: Assertion,
): Promise<AssertionResult> {
  // Resolve `$captures.foo.bar` references in value/values/equals/baseline so
  // scenarios can compare a JSONPath result against a previously-captured
  // value (a natural pattern that LLM-authored scenarios reach for first).
  a = expandCaptureRefsInAssertion(ctx, a);
  switch (a.type) {
    case 'contains':       return cmpContains(a, resolveSource(ctx, subject, a), false);
    case 'not_contains':   return cmpContains(a, resolveSource(ctx, subject, a), true);
    case 'contains_any':   return cmpContainsAny(a, resolveSource(ctx, subject, a));
    case 'regex':          return cmpRegex(a, resolveSource(ctx, subject, a));
    case 'equals':         return cmpEquals(a, resolveSource(ctx, subject, a), false);
    case 'not_equals':     return cmpEquals(a, resolveSource(ctx, subject, a), true);
    case 'gt':             return cmpNumber(a, resolveSource(ctx, subject, a), '>');
    case 'lt':             return cmpNumber(a, resolveSource(ctx, subject, a), '<');
    case 'gte':            return cmpNumber(a, resolveSource(ctx, subject, a), '>=');
    case 'lte':            return cmpNumber(a, resolveSource(ctx, subject, a), '<=');
    case 'min_length':     return cmpLength(a, resolveSource(ctx, subject, a), 'min');
    case 'max_length':     return cmpLength(a, resolveSource(ctx, subject, a), 'max');
    case 'exists':         return cmpExists(a, resolveSource(ctx, subject, a), false);
    case 'not_exists':     return cmpExists(a, resolveSource(ctx, subject, a), true);
    case 'jsonpath':       return cmpJsonpath(a, resolveSource(ctx, subject, a), false);
    case 'jsonpath_not_contains': return cmpJsonpath(a, resolveSource(ctx, subject, a), true);
    case 'sql':            return cmpSql(ctx, a);
    case 'llm_rubric':     return await runLlmRubric(ctx, resolveSource(ctx, subject, a), a);
    case 'llm_pairwise':   return await runLlmPairwise(ctx, resolveSource(ctx, subject, a), a);
    case 'plugin_scorer':  return await runPluginScorer(ctx, subject, a);
  }
}

function expandCaptureRefsInAssertion(ctx: ScenarioContext, a: Assertion): Assertion {
  const expand = (v: unknown): unknown => {
    if (typeof v !== 'string') return v;
    if (!v.startsWith('$captures.') && !v.startsWith('$baseline')) return v;
    const resolved = resolveExpression(ctx, v, v);
    return resolved !== v ? resolved : v;   // fall back to literal if unresolved
  };
  const next: Assertion = { ...a };
  if (next.value !== undefined) next.value = expand(next.value) as Assertion['value'];
  if (next.equals !== undefined) next.equals = expand(next.equals) as Assertion['equals'];
  if (next.baseline !== undefined) next.baseline = expand(next.baseline) as Assertion['baseline'];
  if (Array.isArray(next.values)) next.values = next.values.map((v) => expand(v) as string | number);
  return next;
}

// ----------------------------------------------------------------------------
// Deterministic comparisons
// ----------------------------------------------------------------------------

function cmpContains(a: Assertion, actual: unknown, negate: boolean): AssertionResult {
  const haystack = asString(actual);
  const needle = String(a.value ?? '');
  const found = haystack.includes(needle);
  const passed = negate ? !found : found;
  return {
    type: a.type, label: a.label ?? `contains('${truncate(needle, 30)}')`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: needle, actual: truncate(haystack, 200),
  };
}

function cmpContainsAny(a: Assertion, actual: unknown): AssertionResult {
  const haystack = asString(actual);
  const values = (a.values ?? []).map(String);
  const matched = values.find((v) => haystack.includes(v));
  return {
    type: a.type, label: a.label ?? `contains_any(${values.length})`,
    passed: !!matched, score: matched ? 1 : 0, weight: a.weight ?? 1,
    expected: values, actual: matched ?? '(none)',
  };
}

function cmpRegex(a: Assertion, actual: unknown): AssertionResult {
  const pattern = String(a.value ?? '');
  const re = new RegExp(pattern);
  const passed = re.test(asString(actual));
  return {
    type: a.type, label: a.label ?? `regex(${truncate(pattern, 30)})`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: pattern, actual: truncate(asString(actual), 200),
  };
}

function cmpEquals(a: Assertion, actual: unknown, negate: boolean): AssertionResult {
  const equal = JSON.stringify(actual) === JSON.stringify(a.value);
  const passed = negate ? !equal : equal;
  return {
    type: a.type, label: a.label ?? `${negate ? 'not_equals' : 'equals'}(${truncate(asString(a.value), 20)})`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: a.value, actual,
  };
}

function cmpNumber(a: Assertion, actual: unknown, op: '>' | '<' | '>=' | '<='): AssertionResult {
  const n = Number(actual);
  const target = Number(a.value);
  const passed =
    op === '>'  ? n > target :
    op === '<'  ? n < target :
    op === '>=' ? n >= target :
                  n <= target;
  const opLabel =
    op === '>' ? 'gt' : op === '<' ? 'lt' : op === '>=' ? 'gte' : 'lte';
  return {
    type: a.type, label: a.label ?? `${opLabel}(${target})`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: `${op} ${target}`, actual: n,
  };
}

function cmpExists(a: Assertion, actual: unknown, negate: boolean): AssertionResult {
  // exists := actual is neither undefined nor null. (empty string / 0 / false are still "exist".)
  const present = actual !== undefined && actual !== null;
  const passed = negate ? !present : present;
  return {
    type: a.type, label: a.label ?? (negate ? 'not_exists' : 'exists'),
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: negate ? 'absent' : 'present', actual: truncate(asString(actual), 100),
  };
}

function cmpLength(a: Assertion, actual: unknown, mode: 'min' | 'max'): AssertionResult {
  const len = asString(actual).length;
  const target = Number(a.value);
  const passed = mode === 'min' ? len >= target : len <= target;
  return {
    type: a.type, label: a.label ?? `${mode}_length(${target})`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: `${mode} ${target}`, actual: len,
  };
}

function cmpJsonpath(a: Assertion, actual: unknown, negate: boolean): AssertionResult {
  const path = a.path ?? '$';
  const matches = jsonPathQuery(actual, path).filter((m) => m !== undefined);
  let passed: boolean;

  if (a.value !== undefined) {
    const valStr = String(a.value);
    // Strict equality wins; substring is the fallback (so { value: true } / { value: 0 } work).
    const found = matches.some((m) => m === a.value || asString(m) === valStr || asString(m).includes(valStr));
    passed = negate ? !found : found;
  } else {
    passed = matches.length > 0;
    if (negate) passed = !passed;
  }
  return {
    type: a.type, label: a.label ?? `jsonpath(${path})`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: a.value, actual: matches.length === 1 ? matches[0] : matches,
  };
}

async function cmpSql(ctx: ScenarioContext, a: Assertion): Promise<AssertionResult> {
  const prisma = ctx.services.get('prisma') as { $queryRawUnsafe: (sql: string) => Promise<unknown[]> } | undefined;
  if (!prisma) throw new Error('SQL assertion requires the prisma service to be registered (provide via plugin or core.service())');

  const rows = await prisma.$queryRawUnsafe(a.query!);
  const first = (rows as Array<Record<string, unknown>>)[0] ?? {};
  const value = Object.values(first)[0];
  const numericValue = typeof value === 'bigint' ? Number(value) : value;
  const passed = JSON.stringify(numericValue) === JSON.stringify(a.equals);
  return {
    type: 'sql', label: a.label ?? `sql(${truncate(a.query!, 40)})`,
    passed, score: passed ? 1 : 0, weight: a.weight ?? 1,
    expected: a.equals, actual: numericValue,
  };
}

// ----------------------------------------------------------------------------
// LLM rubric (pointwise) — score 0.0~1.0 against natural-language criteria
// ----------------------------------------------------------------------------

async function runLlmRubric(
  ctx: ScenarioContext,
  actual: unknown,
  a: Assertion,
): Promise<AssertionResult> {
  const judge = ctx.config.judge;
  const threshold = a.threshold ?? 0.7;
  const subject = asString(actual);
  const criteria = a.criteria ?? '';

  const lengthHint = judge.lengthNormalize
    ? '\n\nIMPORTANT: Score based on substance only. Do NOT reward verbosity; do NOT penalise brevity.'
    : '';

  const prompt = `You are an impartial software-testing judge. Evaluate the SUBJECT against the CRITERIA.

Return strict JSON only: { "score": <0.0-1.0>, "reasoning": "<one sentence>" }

CRITERIA:
${criteria}

SUBJECT:
${truncate(subject, 4000)}${lengthHint}`;

  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(judge.model),
    prompt,
    maxTokens: 200,
  });

  const parsed = parseLLMJson<{ score: number; reasoning: string }>(out.text);
  const score = parsed?.score ?? 0;
  return {
    type: 'llm_rubric',
    label: a.label ?? `rubric(${truncate(criteria, 40)})`,
    passed: score >= threshold,
    score,
    threshold,
    weight: a.weight ?? 1,
    reasoning: parsed?.reasoning ?? out.text.slice(0, 200),
    actual: truncate(subject, 200),
  };
}

// ----------------------------------------------------------------------------
// LLM pairwise — A vs baseline, optionally bidirectional (position-bias guard)
// ----------------------------------------------------------------------------

async function runLlmPairwise(
  ctx: ScenarioContext,
  actual: unknown,
  a: Assertion,
): Promise<AssertionResult> {
  const judge = ctx.config.judge;
  const candidate = asString(actual);
  const baseline = asString(resolveExpression(ctx, undefined, a.baseline ?? '$baseline'));
  const criteria = a.criteria ?? 'Which response better satisfies the user intent?';

  const verdict1 = await pairwiseCall(judge, candidate, baseline, criteria, 'A=candidate / B=baseline');
  if (!judge.bidirectional) {
    return verdictToResult(a, verdict1, 'A', candidate, baseline);
  }
  const verdict2 = await pairwiseCall(judge, baseline, candidate, criteria, 'A=baseline / B=candidate');
  // Bidirectional consensus: candidate wins iff verdict1==='A' AND verdict2==='B'
  const candidateWins = verdict1.winner === 'A' && verdict2.winner === 'B';
  const baselineWins  = verdict1.winner === 'B' && verdict2.winner === 'A';
  const tie           = verdict1.winner === 'tie' || verdict2.winner === 'tie' || (!candidateWins && !baselineWins);

  return {
    type: 'llm_pairwise',
    label: a.label ?? `pairwise(${truncate(criteria, 40)})`,
    passed: candidateWins,
    score: candidateWins ? 1 : tie ? 0.5 : 0,
    weight: a.weight ?? 1,
    reasoning: `1st: ${verdict1.reasoning} | 2nd: ${verdict2.reasoning}`,
    expected: 'candidate wins both orderings',
    actual: candidateWins ? 'candidate wins' : baselineWins ? 'baseline wins' : 'inconsistent (position-determined)',
  };
}

interface PairwiseVerdict { winner: 'A' | 'B' | 'tie'; reasoning: string }

async function pairwiseCall(
  judge: JudgeConfig, a: string, b: string, criteria: string, hint: string,
): Promise<PairwiseVerdict> {
  const prompt = `You are an impartial software-testing judge. Pick the better response.

Return strict JSON: { "winner": "A" | "B" | "tie", "reasoning": "<one sentence>" }

CRITERIA: ${criteria}

(${hint})

RESPONSE A:
${truncate(a, 2000)}

RESPONSE B:
${truncate(b, 2000)}`;

  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(judge.model),
    prompt,
    maxTokens: 200,
  });
  const parsed = parseLLMJson<{ winner: 'A' | 'B' | 'tie'; reasoning: string }>(out.text);
  return {
    winner: parsed?.winner ?? 'tie',
    reasoning: parsed?.reasoning ?? out.text.slice(0, 200),
  };
}

function verdictToResult(
  a: Assertion, v: PairwiseVerdict, candidateLetter: 'A' | 'B',
  candidate: string, baseline: string,
): AssertionResult {
  const passed = v.winner === candidateLetter;
  return {
    type: 'llm_pairwise',
    label: a.label ?? 'pairwise',
    passed,
    score: passed ? 1 : v.winner === 'tie' ? 0.5 : 0,
    weight: a.weight ?? 1,
    reasoning: v.reasoning,
    expected: 'candidate wins',
    actual: v.winner,
  };
}

// ----------------------------------------------------------------------------
// Plugin scorer — delegate to an external scorer registered by a plugin
// ----------------------------------------------------------------------------

async function runPluginScorer(
  ctx: ScenarioContext, subject: unknown, a: Assertion,
): Promise<AssertionResult> {
  if (!a.scorer) throw new Error('plugin_scorer requires a `scorer` reference like "plugin/name"');
  const scorer = ctx.resolve('scorer', a.scorer);
  const result = await (scorer as (...args: unknown[]) => Promise<AssertionResult>)(ctx, subject, a.payload ?? {});
  return { ...result, type: 'plugin_scorer', weight: a.weight ?? result.weight ?? 1 };
}

// ----------------------------------------------------------------------------
// Source / expression resolution
// ----------------------------------------------------------------------------

function resolveSource(ctx: ScenarioContext, fallback: unknown, a: Assertion): unknown {
  if (a.source) return resolveExpression(ctx, fallback, a.source);
  return fallback;
}

/**
 * Evaluate `$captures.foo`, `$baseline`, or a literal string.
 * Supports dotted paths into objects and bracket access for arrays.
 */
export function resolveExpression(ctx: ScenarioContext, fallback: unknown, expr: string): unknown {
  if (!expr.startsWith('$')) return expr;
  const [head, ...rest] = expr.slice(1).split('.');
  if (head === 'captures' || head === 'baseline') {
    let cursor: unknown = head === 'captures' ? ctx.captures : ctx.captures._baseline;
    for (const key of rest) {
      if (cursor == null) return undefined;
      cursor = (cursor as Record<string, unknown>)[key];
    }
    // `null`은 정상 drill-down 결과 (e.g., normalize 후 trim된 빈 문자열 → null).
    // 경로 미해석(undefined)일 때만 fallback으로 회귀. `??`은 null/undefined를 둘 다 잡아버려 buggy.
    return cursor === undefined ? fallback : cursor;
  }
  return fallback;
}

// ----------------------------------------------------------------------------
// Lazy AI SDK loader (cached after first call so repeat asserts reuse the same
// generateText fn + anthropic factory).
// ----------------------------------------------------------------------------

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

function defaultLabel(a: Assertion): string {
  return a.criteria ? `${a.type}(${truncate(a.criteria, 30)})` : a.type;
}
