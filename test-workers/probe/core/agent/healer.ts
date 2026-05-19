/**
 * Healer — produces an LLM-generated fix proposal for each failed scenario.
 *
 * Healer does NOT edit files; in this codebase the operator (Claude Code) holds
 * the editing authority. Healer's job is to prepare the highest-leverage prompt:
 *
 *   - which file(s) most likely contain the bug (suspect ranking)
 *   - a unified-diff-style patch hint the operator can review or paste
 *   - a one-line "next command" the operator can run to verify
 *
 * Used by `probe heal <pattern>`. Builds on Investigator findings (so heuristic
 * surface-mapping carries over) and adds an explicit "patch proposal" call.
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { ScenarioRunResult, JudgeConfig } from '../types';
import { investigate, type InvestigationFinding } from './investigator';
import { parseLLMJson } from '../lib/json-parser';
import { truncate } from '../lib/string-utils';

export interface HealProposal {
  scenarioName: string;
  investigation: InvestigationFinding;
  /** LLM-suggested edits, ordered by confidence. */
  patches: PatchProposal[];
  /** One-shot verification command for the operator (e.g. `probe run <pattern>`). */
  verifyCommand: string;
  /** "high" | "medium" | "low" — confidence in the patch proposals. */
  confidence: 'high' | 'medium' | 'low';
}

export interface PatchProposal {
  file: string;
  rationale: string;
  /**
   * Exact string from the file to replace. Must match byte-for-byte (whitespace,
   * indentation, line endings). Used by `probe heal --apply` to do a literal
   * `oldString → newString` substitution. If the LLM cannot produce a precise
   * search target, leave this empty (the operator can still read `diffOrSnippet`).
   */
  oldString: string;
  /** Replacement text. Empty string is allowed (= delete the matched lines). */
  newString: string;
  /**
   * Free-form unified-diff or prose explanation. Always populated; this is what
   * a human reads. `oldString`/`newString` are what the auto-applier consumes.
   */
  diffOrSnippet: string;
}

export async function buildHealProposal(
  result: ScenarioRunResult,
  judge: JudgeConfig,
  repoRoot: string,
): Promise<HealProposal> {
  const investigation = await investigate(result, { useLlm: true, judge });
  const fileSnippets = await readSuspectFiles(investigation.suspectAreas, repoRoot);

  const patches = await proposePatches(result, investigation, fileSnippets, judge);
  return {
    scenarioName: result.scenario.name,
    investigation,
    patches,
    verifyCommand: `pnpm probe:run ${shortRef(result.scenario)}`,
    confidence: investigation.severity === 'high' ? 'high' : investigation.severity === 'medium' ? 'medium' : 'low',
  };
}

// ---------------------------------------------------------------------------
// Read at most ~80 lines of each suspect file so the LLM can see actual code.
// ---------------------------------------------------------------------------

async function readSuspectFiles(
  suspectPaths: string[],
  repoRoot: string,
): Promise<{ file: string; content: string }[]> {
  const out: { file: string; content: string }[] = [];
  for (const raw of suspectPaths.slice(0, 4)) {
    const path = raw.replace(/\s*\(.+\)$/, '').trim();   // strip parenthetical hints
    if (!path || path.includes(' ')) continue;
    const abs = path.startsWith('/') ? path : join(repoRoot, path);
    try {
      const text = readFileSync(abs, 'utf-8');
      out.push({ file: path, content: truncate(text, 6000) });
    } catch {
      // missing file — fine, just skip; investigator's hint may have been generic
    }
  }
  return out;
}

async function proposePatches(
  result: ScenarioRunResult,
  inv: InvestigationFinding,
  fileSnippets: { file: string; content: string }[],
  judge: JudgeConfig,
): Promise<PatchProposal[]> {
  if (fileSnippets.length === 0) return [];

  const failedStep = result.steps.find((s) => !s.passed && !s.skipped);
  const failedAssertion = failedStep?.assertions.find((a) => !a.passed);
  const filesBlock = fileSnippets
    .map((f) => `### ${f.file}\n\n\`\`\`ts\n${f.content}\n\`\`\``)
    .join('\n\n');

  const prompt = `You are a senior engineer producing fix proposals for a failed integration test.

You will be shown:
  1. The failure summary
  2. A heuristic investigator's hypotheses + recommended actions
  3. The current contents of the most-likely-suspect files

Return strict JSON:
{
  "patches": [
    {
      "file": "<repo-root-relative path>",
      "rationale": "<one-sentence why this edit fixes the failure>",
      "oldString": "<EXACT text currently in the file — copy verbatim, including whitespace and indentation, so a literal string-replace works>",
      "newString": "<replacement text>",
      "diffOrSnippet": "<unified diff hunk OR brief prose explanation for human review>"
    }
  ]
}

Guidelines:
- Propose AT MOST 2 patches. Order by confidence.
- \`oldString\` MUST appear EXACTLY ONCE in the target file. If it isn't unique,
  expand it with surrounding context until it is. Match whitespace exactly —
  copy lines verbatim from the snippets shown.
- Use minimal context — only enough to make oldString unique. Don't include the
  whole function unless required for uniqueness.
- If you cannot find a clean string-replace target (e.g. the fix needs scattered
  edits across multiple files), set \`oldString\` and \`newString\` to empty
  string ("") and explain in \`diffOrSnippet\`. The auto-applier will skip it
  and the operator can read the diff manually.
- If the right fix is in the test code (probe plugin / scenario YAML) rather than
  the SUT, say so explicitly — sometimes the test is wrong.
- If you can't tell from the snippets, return an empty patches array (don't guess).
- Patches should be minimal. No drive-by refactors.

# Failure
Scenario: ${result.scenario.name}
Tags: ${(result.scenario.tags ?? []).join(', ')}
Failed step: ${failedStep?.label}
Failed assertion: ${failedAssertion?.label}
Expected: ${truncate(JSON.stringify(failedAssertion?.expected), 200)}
Actual:   ${truncate(JSON.stringify(failedAssertion?.actual), 200)}

# Investigator notes
Headline: ${inv.headline}
Hypotheses:
${inv.hypotheses.map((h) => `- ${h}`).join('\n')}

Recommended actions:
${inv.recommendedActions.map((a) => `- ${a}`).join('\n')}

# Suspect files
${filesBlock}`;

  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(judge.model),
    prompt,
    maxTokens: 1500,
  });
  const parsed = parseLLMJson<{ patches: PatchProposal[] }>(out.text);
  // Defend against partial responses — older models sometimes omit the new
  // oldString/newString fields. Empty strings simply make the patch unappliable
  // (operator-only), which is the safe default.
  return (parsed?.patches ?? []).map((p) => ({
    file: p.file,
    rationale: p.rationale ?? '',
    oldString: typeof p.oldString === 'string' ? p.oldString : '',
    newString: typeof p.newString === 'string' ? p.newString : '',
    diffOrSnippet: p.diffOrSnippet ?? '',
  }));
}

// ---------------------------------------------------------------------------
// Auto-apply — used by `probe heal --apply`. Each patch is a literal
// oldString → newString substitution. We refuse if the match isn't unique.
// ---------------------------------------------------------------------------

export interface ApplyResult {
  file: string;
  status: 'applied' | 'skipped';
  reason?: string;
}

export function applyPatch(
  patch: PatchProposal,
  repoRoot: string,
): ApplyResult {
  if (!patch.oldString) {
    return { file: patch.file, status: 'skipped', reason: 'no oldString — operator review required' };
  }
  if (patch.oldString === patch.newString) {
    return { file: patch.file, status: 'skipped', reason: 'oldString === newString (no-op)' };
  }
  const abs = patch.file.startsWith('/') ? patch.file : join(repoRoot, patch.file);
  let original: string;
  try {
    original = readFileSync(abs, 'utf-8');
  } catch (err) {
    return { file: patch.file, status: 'skipped', reason: `read failed: ${err instanceof Error ? err.message : String(err)}` };
  }
  const idx = original.indexOf(patch.oldString);
  if (idx === -1) {
    return { file: patch.file, status: 'skipped', reason: 'oldString not found in file (LLM context drift?)' };
  }
  if (original.indexOf(patch.oldString, idx + 1) !== -1) {
    return { file: patch.file, status: 'skipped', reason: 'oldString matched multiple times — refusing ambiguous replace' };
  }
  const updated = original.slice(0, idx) + patch.newString + original.slice(idx + patch.oldString.length);
  writeFileSync(abs, updated, 'utf-8');
  return { file: patch.file, status: 'applied' };
}

function shortRef(scenario: { name: string; tags?: string[] }): string {
  // Use the first tag as a filter (good enough for "verify this one")
  const tag = scenario.tags?.[0];
  return tag ? tag : `'${scenario.name.slice(0, 40)}'`;
}

// ---------------------------------------------------------------------------
// Lazy AI loader (matches investigator/explorer pattern)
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
