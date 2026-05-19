/**
 * Explainer — natural-language summary of a stored sweep run.
 *
 * `probe explain [run-id]` reads `results/<id>/sweep.json` and asks the judge
 * model to produce a short narrative that an operator (Claude Code or a human)
 * can read at a glance: what's healthy, what regressed, where to look first.
 *
 * Distinct from the markdown reporter (which renders deterministic per-scenario
 * findings) and from the triager (which clusters failures by suspect area).
 * Explainer is the *executive summary* layer.
 */

import type { JudgeConfig, ScenarioRunResult, SweepSummary } from '../types';
import { truncate } from '../lib/string-utils';

export interface ExplainOptions {
  summary: SweepSummary;
  results: ScenarioRunResult[];
  judge: JudgeConfig;
  /** Optional manifest fields (filter, tags) for the LLM to mention. */
  filter?: string;
  tags?: string[];
}

export async function explainSweep(opts: ExplainOptions): Promise<string> {
  const { summary, results } = opts;
  const failures = results.filter((r) => !r.passed);
  const allPassed = failures.length === 0;

  // No-LLM happy-path: a single "all green" line is faster + cheaper than
  // burning a Claude call to say so.
  if (allPassed) {
    return [
      `# ✅ Sweep clean — ${summary.passed}/${summary.totalScenarios}`,
      ``,
      `Run completed in ${(summary.durationMs / 1000).toFixed(1)}s with no failures.`,
      `Scenarios: ${summary.totalScenarios}. Total assertions: ${results.reduce((s, r) => s + r.totalAssertions, 0)}.`,
      ``,
      `_No regressions detected. No further action required._`,
      ``,
    ].join('\n');
  }

  const failureBlock = failures
    .slice(0, 8) // cap so the prompt stays short
    .map((r) => {
      const failedStep = r.steps.find((s) => !s.passed && !s.skipped);
      const failedAssert = failedStep?.assertions.find((a) => !a.passed);
      return [
        `## ${r.scenario.name}`,
        `tags: ${(r.scenario.tags ?? []).join(', ') || '(none)'}`,
        `failed step: ${failedStep?.label ?? '(none)'}`,
        `failed assertion: ${failedAssert?.label ?? '(none)'}`,
        failedAssert?.message ? `message: ${truncate(failedAssert.message, 200)}` : '',
        failedAssert?.expected !== undefined ? `expected: ${truncate(JSON.stringify(failedAssert.expected), 120)}` : '',
        failedAssert?.actual !== undefined ? `actual:   ${truncate(JSON.stringify(failedAssert.actual), 120)}` : '',
        r.error ? `unhandled error: ${truncate(r.error, 200)}` : '',
      ].filter(Boolean).join('\n');
    })
    .join('\n\n');

  const prompt = `You are an SRE summarizing a probe (LLM-driven test framework) sweep for an operator.

Stats:
  total: ${summary.totalScenarios}
  pass:  ${summary.passed}
  fail:  ${summary.failed}
  error: ${summary.errored}
  time:  ${(summary.durationMs / 1000).toFixed(1)}s
${opts.filter ? `  filter: ${opts.filter}` : ''}
${opts.tags?.length ? `  tags: ${opts.tags.join(',')}` : ''}

# Failures (top ${Math.min(failures.length, 8)} of ${failures.length})

${failureBlock}

Write a markdown report with EXACTLY these sections:

# Sweep summary — <one-line headline>

## What's healthy
- 1-3 bullets describing what *did* work (note: ${summary.passed}/${summary.totalScenarios} scenarios passed).

## What regressed
- One bullet per *distinct* failure mode. If multiple scenarios fail with the
  same root cause, group them into one bullet ("scope/20 + scope/21: workspace
  filter not applied to list endpoint").

## Where to look first
- 2-4 actionable bullets — file paths, grep terms, log searches. Concrete enough
  that an operator can run them without thinking.

## Confidence
- One sentence: how confident are you that these hypotheses are correct? Anchor
  in the failure evidence shown above. Don't speculate beyond it.

Constraints:
- Keep total length under 300 words.
- Use file paths from the suspect-area heuristics if shown in the failures.
- Don't restate the stats — they're shown above the report.
- Don't invent failures that aren't in the list.`;

  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(opts.judge.model),
    prompt,
    maxTokens: 1200,
  });
  return out.text.trim();
}

// ---------------------------------------------------------------------------
// Lazy AI loader (mirrors other agents)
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
