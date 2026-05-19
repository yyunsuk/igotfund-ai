/**
 * Triager — cross-scenario pattern detector.
 *
 * Investigator looks at *one* failure. Triager looks at the *whole sweep* and
 * groups failures that share root cause signatures. Surfaces in summary.md as
 * "## 🔬 Cross-scenario patterns" so the operator can fix N failures with one
 * patch (e.g. "all 3 scope failures share workspaceId cookie miss").
 *
 * Two-pass:
 *   1. Heuristic grouping by suspect-area overlap + assertion shape.
 *   2. (Optional) LLM consolidation prompt that names the pattern + draft fix.
 */

import type { SweepSummary, ScenarioRunResult, JudgeConfig } from '../types';
import { investigate, type InvestigationFinding } from './investigator';

export interface PatternFinding {
  /** Human-readable label, e.g. "workspace-cookie-mismatch (3 scenarios)". */
  signature: string;
  /** Names of the scenarios sharing this pattern. */
  scenarios: string[];
  /** Suspect file paths common across the group. */
  commonSuspects: string[];
  /** Best-guess hypothesis for the entire group. */
  hypothesis: string;
  /** Concrete first action for the operator (e.g. "Read src/foo and look at line 88"). */
  recommendedAction: string;
  severity: 'high' | 'medium' | 'low';
  /** How the grouping was derived. */
  source: 'heuristic' | 'llm-consolidated';
}

interface InvestigatedFailure {
  result: ScenarioRunResult;
  finding: InvestigationFinding;
}

export async function triage(
  summary: SweepSummary,
  options: { judge?: JudgeConfig; useLlm?: boolean } = {},
): Promise<PatternFinding[]> {
  const failures = summary.results.filter((r) => !r.passed);
  if (failures.length < 2) return [];   // can't pattern-match a single failure

  // Pre-compute per-failure investigations once (heuristic only by default —
  // LLM mode is opt-in to keep the prompt budget bounded).
  const investigated: InvestigatedFailure[] = await Promise.all(
    failures.map(async (result) => ({
      result,
      finding: await investigate(result, { useLlm: options.useLlm, judge: options.judge }),
    })),
  );

  // Group by suspect-area Jaccard overlap ≥ 0.5.
  const groups = clusterBySuspects(investigated);

  return groups
    .filter((group) => group.length >= 2)
    .map<PatternFinding>((group) => {
      const commonSuspects = intersectStrings(group.map((g) => g.finding.suspectAreas));
      const severity = group.reduce<'high' | 'medium' | 'low'>(
        (acc, g) => severityMax(acc, g.finding.severity), 'low',
      );
      const hypotheses = group.map((g) => g.finding.hypotheses[0] ?? 'unknown');
      const recommendedAction = group[0].finding.recommendedActions[0] ?? '(no recommendation)';
      return {
        signature: deriveSignature(group, commonSuspects),
        scenarios: group.map((g) => g.result.scenario.name),
        commonSuspects,
        hypothesis: pickShortest(hypotheses),
        recommendedAction,
        severity,
        source: 'heuristic',
      };
    });
}

// ----------------------------------------------------------------------------
// Heuristic clustering
// ----------------------------------------------------------------------------

function clusterBySuspects(failures: InvestigatedFailure[]): InvestigatedFailure[][] {
  const groups: InvestigatedFailure[][] = [];
  for (const failure of failures) {
    const home = groups.find((g) => groupMatches(g, failure));
    if (home) home.push(failure);
    else groups.push([failure]);
  }
  return groups;
}

function groupMatches(group: InvestigatedFailure[], candidate: InvestigatedFailure): boolean {
  if (group.length === 0) return true;
  const a = new Set(group[0].finding.suspectAreas);
  const b = new Set(candidate.finding.suspectAreas);
  if (a.size === 0 && b.size === 0) {
    // Fall back to tag overlap when neither has suspect files.
    const aTags = new Set(group[0].result.scenario.tags ?? []);
    const bTags = new Set(candidate.result.scenario.tags ?? []);
    return jaccard(aTags, bTags) >= 0.5;
  }
  return jaccard(a, b) >= 0.5;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let intersection = 0;
  for (const v of a) if (b.has(v)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function intersectStrings(lists: string[][]): string[] {
  if (lists.length === 0) return [];
  const [first, ...rest] = lists;
  return first.filter((s) => rest.every((r) => r.includes(s)));
}

function deriveSignature(group: InvestigatedFailure[], commonSuspects: string[]): string {
  const tag = group[0].result.scenario.tags?.find((t) => t !== 'p0' && t !== 'p1' && t !== 'regression');
  const hint = commonSuspects[0]?.split('/').pop() ?? group[0].finding.headline.slice(0, 40);
  return `${tag ?? 'pattern'}: ${hint} (${group.length} scenarios)`;
}

function severityMax(a: 'high' | 'medium' | 'low', b: 'high' | 'medium' | 'low'): 'high' | 'medium' | 'low' {
  if (a === 'high' || b === 'high') return 'high';
  if (a === 'medium' || b === 'medium') return 'medium';
  return 'low';
}

function pickShortest(strings: string[]): string {
  return strings.reduce((s, x) => (x.length < s.length ? x : s), strings[0] ?? '');
}

// ----------------------------------------------------------------------------
// Markdown renderer (consumed by reporter.ts)
// ----------------------------------------------------------------------------

export function renderTriageMarkdown(patterns: PatternFinding[]): string {
  if (patterns.length === 0) return '';
  const lines: string[] = ['## 🔬 Cross-scenario patterns', ''];
  for (const p of patterns) {
    const sevEmoji = p.severity === 'high' ? '🚨' : p.severity === 'medium' ? '⚠️' : 'ℹ️';
    lines.push(`### ${sevEmoji} ${p.signature}`, '');
    lines.push(`**Affects:** ${p.scenarios.length} scenarios`, '');
    for (const s of p.scenarios) lines.push(`- ${s}`);
    lines.push('', `**Hypothesis:** ${p.hypothesis}`, '');
    if (p.commonSuspects.length > 0) {
      lines.push(`**Common suspects:**`);
      for (const s of p.commonSuspects) lines.push(`- \`${s}\``);
      lines.push('');
    }
    lines.push(`**First action:** ${p.recommendedAction}`, '');
    lines.push(`> 💡 Fixing one of these likely fixes all ${p.scenarios.length}. Start with the smallest blast radius.`, '');
  }
  return lines.join('\n');
}
