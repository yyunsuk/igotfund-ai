/**
 * Reporters — pluggable result emitters (console / json / markdown).
 *
 * Plugins can also register custom reporters (e.g. slack-reporter) via
 * the plugin SPI; this file provides the built-in defaults.
 */

import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import type {
  Scenario, ScenarioRunResult, SweepSummary, AssertionResult, Reporter,
} from './types';
import { truncate } from './lib/string-utils';
import { investigate, type InvestigationFinding } from './agent/investigator';
import { triage, renderTriageMarkdown } from './agent/triager';

const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const DIM = '\x1b[2m';
const BOLD = '\x1b[1m';

// ============================================================================
// Console reporter — pretty, stream-friendly
// ============================================================================

export function consoleReporter(): Reporter {
  return {
    onScenarioStart(scenario) {
      process.stdout.write(`\n${BOLD}▶ ${scenario.name}${RESET}\n`);
      if (scenario.description) {
        process.stdout.write(`${DIM}  ${scenario.description}${RESET}\n`);
      }
    },
    onScenarioEnd(result) {
      const tag = result.passed ? `${GREEN}PASS${RESET}` : `${RED}FAIL${RESET}`;
      const line = `  ${tag}  ${result.scenario.name}  ${DIM}(${result.passedAssertions}/${result.totalAssertions} asserts, ${formatMs(result.durationMs)})${RESET}`;
      process.stdout.write(line + '\n');
      if (result.error) process.stdout.write(`    ${RED}× ${result.error}${RESET}\n`);

      for (const step of result.steps) {
        if (step.skipped) continue;
        const stepTag = step.passed ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`;
        process.stdout.write(`    ${stepTag} ${step.label} ${DIM}(${formatMs(step.durationMs)})${RESET}\n`);
        if (step.error) process.stdout.write(`      ${RED}× ${step.error}${RESET}\n`);
        for (const a of step.assertions) {
          if (a.passed && !process.env.PROBE_VERBOSE) continue;
          const aTag = a.passed ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`;
          process.stdout.write(`      ${aTag} ${a.label}\n`);
          if (!a.passed) {
            if (a.message) process.stdout.write(`        ${DIM}${truncate(a.message, 200)}${RESET}\n`);
            if (a.expected !== undefined) process.stdout.write(`        ${DIM}expected: ${stringify(a.expected)}${RESET}\n`);
            if (a.actual   !== undefined) process.stdout.write(`        ${DIM}actual:   ${stringify(a.actual)}${RESET}\n`);
            if (a.reasoning) process.stdout.write(`        ${DIM}reasoning: ${truncate(a.reasoning, 200)}${RESET}\n`);
          }
        }
      }
    },
    onSweepEnd(summary) {
      const ok = summary.passed === summary.totalScenarios;
      process.stdout.write(
        `\n${BOLD}━━ Sweep ━━${RESET}\n` +
        `  Total : ${summary.totalScenarios}\n` +
        `  Pass  : ${GREEN}${summary.passed}${RESET}\n` +
        `  Fail  : ${summary.failed > 0 ? RED : DIM}${summary.failed}${RESET}\n` +
        `  Error : ${summary.errored > 0 ? YELLOW : DIM}${summary.errored}${RESET}\n` +
        `  Time  : ${formatMs(summary.durationMs)}\n` +
        `  Result: ${ok ? GREEN + 'OK' : RED + 'FAILED'}${RESET}\n`,
      );
    },
  };
}

// ============================================================================
// JSON reporter — machine-readable single artefact
// ============================================================================

/**
 * `manifest` is the recipe used to reproduce this run via `probe replay <id>`.
 * It captures *what was selected* — relPaths + filter + tags — so the replay
 * verb doesn't have to guess. Optional so existing callers stay compatible.
 */
export interface JsonReporterManifest {
  relPaths: string[];
  filter?: string;
  tags?: string[];
  concurrency?: number;
}

export function jsonReporter(outDir: string, manifest?: JsonReporterManifest): Reporter {
  let collected: ScenarioRunResult[] = [];
  return {
    onScenarioEnd(result) { collected.push(result); },
    onSweepEnd(summary) {
      mkdirSync(outDir, { recursive: true });
      const file = join(outDir, 'sweep.json');
      writeFileSync(
        file,
        JSON.stringify({ summary, results: collected, manifest }, replaceBigInt, 2),
      );
      process.stdout.write(`  ${DIM}json report → ${file}${RESET}\n`);
      collected = [];
    },
  };
}

// ============================================================================
// Markdown reporter — per-scenario findings + summary index
// ============================================================================

export function markdownReporter(outDir: string, opts: { useLlmInvestigator?: boolean; judge?: import('./types').JudgeConfig } = {}): Reporter {
  return {
    async onScenarioEnd(result) {
      mkdirSync(join(outDir, 'findings'), { recursive: true });
      const safeName = result.scenario.name.replace(/[\\/:"*?<>|]/g, '_');
      const file = join(outDir, 'findings', `${safeName}.md`);
      // Investigation is invoked only on failure to keep the happy path free.
      const investigation = result.passed
        ? null
        : await investigate(result, { useLlm: opts.useLlmInvestigator, judge: opts.judge });
      writeFileSync(file, renderScenarioMarkdown(result, investigation));
    },
    async onSweepEnd(summary) {
      mkdirSync(outDir, { recursive: true });
      const patterns = await triage(summary, { useLlm: opts.useLlmInvestigator, judge: opts.judge });
      const file = join(outDir, 'summary.md');
      writeFileSync(file, renderSummaryMarkdown(summary, patterns));
      process.stdout.write(`  ${DIM}markdown report → ${outDir}${RESET}\n`);
      if (patterns.length > 0) {
        process.stdout.write(`  ${DIM}🔬 ${patterns.length} cross-scenario pattern(s) detected — see summary.md${RESET}\n`);
      }
    },
  };
}

function renderScenarioMarkdown(result: ScenarioRunResult, investigation: InvestigationFinding | null): string {
  const status = result.passed ? '✅ PASS' : '❌ FAIL';
  const lines: string[] = [
    `# ${result.scenario.name}`, '',
    `${status} · ${result.passedAssertions}/${result.totalAssertions} asserts · ${formatMs(result.durationMs)}`, '',
    result.scenario.description ? `> ${result.scenario.description}` : '',
    '',
  ];
  if (result.error) lines.push(`### Error\n\n\`\`\`\n${result.error}\n\`\`\`\n`);

  if (investigation) {
    const sevEmoji = investigation.severity === 'high' ? '🚨' : investigation.severity === 'medium' ? '⚠️' : 'ℹ️';
    lines.push(
      `## 🔍 Investigation`,
      ``,
      `${sevEmoji} **severity: ${investigation.severity}** · source: ${investigation.source}`,
      ``,
      `**Headline:** ${investigation.headline}`,
      ``,
      `### Hypotheses`,
      ...investigation.hypotheses.map((h) => `- ${h}`),
      ``,
      `### Suspect areas`,
      ...investigation.suspectAreas.map((s) => `- \`${s}\``),
      ``,
      `### Recommended actions for the operator`,
      ...investigation.recommendedActions.map((a) => `- ${a}`),
      ``,
      `> 💡 Tip for Claude Code: feed this whole findings file back into context, then run the recommended grep/Read commands to confirm the hypothesis before editing.`,
      ``,
    );
  }

  lines.push(`## Step trace`, '');
  for (const step of result.steps) {
    if (step.skipped) continue;
    lines.push(`### ${step.passed ? '✓' : '✗'} ${step.label} _${formatMs(step.durationMs)}_`);
    if (step.error) lines.push(`\n> Error: ${step.error}\n`);
    for (const a of step.assertions) {
      lines.push(`- ${a.passed ? '✓' : '✗'} **${a.label}**${a.weight === 0 ? ' (informational)' : ''}`);
      if (!a.passed) {
        if (a.message)   lines.push(`  - ${a.message}`);
        if (a.expected !== undefined) lines.push(`  - expected: \`${stringify(a.expected)}\``);
        if (a.actual   !== undefined) lines.push(`  - actual:   \`${stringify(a.actual)}\``);
        if (a.reasoning) lines.push(`  - reasoning: ${a.reasoning}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

function renderSummaryMarkdown(summary: SweepSummary, patterns: import('./agent/triager').PatternFinding[]): string {
  const ok = summary.passed === summary.totalScenarios;
  const rows = summary.results.map((r) =>
    `| ${r.passed ? '✅' : '❌'} | ${r.scenario.name} | ${r.passedAssertions}/${r.totalAssertions} | ${formatMs(r.durationMs)} |`,
  );
  const triageBlock = renderTriageMarkdown(patterns);
  return [
    `# Probe Sweep — ${summary.startedAt}`, '',
    `${ok ? '✅' : '❌'} **${summary.passed}/${summary.totalScenarios}** scenarios passed (${formatMs(summary.durationMs)})`, '',
    triageBlock,
    '## Scenarios', '',
    '| Status | Scenario | Asserts | Duration |',
    '|--------|----------|---------|----------|',
    ...rows,
    '',
  ].filter(Boolean).join('\n');
}

// ============================================================================
// Reporter dispatcher
// ============================================================================

export function fanOut(reporters: Reporter[]) {
  return {
    onScenarioStart(s: Scenario) { reporters.forEach((r) => r.onScenarioStart?.(s)); },
    onAssertionResult(s: Scenario, step: import('./types').ScenarioStep, a: AssertionResult) {
      reporters.forEach((r) => r.onAssertionResult?.(s, step, a));
    },
    onScenarioEnd(r: ScenarioRunResult) { reporters.forEach((rep) => rep.onScenarioEnd?.(r)); },
    onSweepEnd(s: SweepSummary) { reporters.forEach((rep) => rep.onSweepEnd?.(s)); },
  };
}

// ============================================================================
// Helpers
// ============================================================================

function formatMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60_000)}m${Math.floor((ms % 60_000) / 1000)}s`;
}

function stringify(v: unknown): string {
  if (v == null) return String(v);
  if (typeof v === 'string') return truncate(v, 200);
  try { return truncate(JSON.stringify(v, replaceBigInt), 200); } catch { return String(v); }
}

function replaceBigInt(_key: string, value: unknown): unknown {
  return typeof value === 'bigint' ? value.toString() : value;
}
