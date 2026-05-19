/**
 * Fuzzer — LLM-driven scenario variation.
 *
 * Given a single source scenario YAML, ask the LLM to produce N variants that
 * mutate the *interesting* values: numeric boundaries, string lengths, special
 * characters, optional/required fields. The schema-valid variants are then
 * executed; failures surface real regressions or missing input validation.
 *
 * Distinct from `generator.ts` (which writes scenarios from scratch given an
 * intent). This agent rewrites an existing one — payload values change, but
 * step structure stays.
 */

import yaml from 'js-yaml';
import { ScenarioSchema } from '../scenario';
import type { JudgeConfig, Scenario } from '../types';
import { parseLLMJson } from '../lib/json-parser';

export interface FuzzOptions {
  source: { relPath: string; yaml: string };
  variations: number;
  judge: JudgeConfig;
}

export interface FuzzedVariant {
  /** Operator-readable label (e.g. "boundary: confidence=1.0", "empty payload"). */
  label: string;
  /** Why this mutation is interesting — used for triage when it fails. */
  rationale: string;
  yaml: string;
  /** Parsed + schema-validated scenario. Present iff validation passed. */
  scenario?: Scenario;
  schemaIssues?: string[];
}

export async function fuzzScenario(opts: FuzzOptions): Promise<FuzzedVariant[]> {
  const prompt = buildFuzzPrompt(opts);
  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(opts.judge.model),
    prompt,
    maxTokens: 4000,
  });

  const parsed = parseLLMJson<{ variants: { label?: string; rationale?: string; yaml?: string }[] }>(out.text);
  const raw = parsed?.variants ?? [];

  return raw.map((v, i) => {
    const label = v.label ?? `variant-${i + 1}`;
    const rationale = v.rationale ?? '';
    const yamlText = stripCodeFences(v.yaml ?? '');

    if (!yamlText) {
      return { label, rationale, yaml: '', schemaIssues: ['empty yaml'] };
    }
    let parsedYaml: unknown;
    try {
      parsedYaml = yaml.load(yamlText);
    } catch (err) {
      return {
        label,
        rationale,
        yaml: yamlText,
        schemaIssues: [`YAML parse error: ${err instanceof Error ? err.message : String(err)}`],
      };
    }
    const result = ScenarioSchema.safeParse(parsedYaml);
    if (!result.success) {
      return {
        label,
        rationale,
        yaml: yamlText,
        schemaIssues: result.error.issues.map((iss) => `${iss.path.join('.')}: ${iss.message}`),
      };
    }
    return { label, rationale, yaml: yamlText, scenario: result.data };
  });
}

function buildFuzzPrompt(opts: FuzzOptions): string {
  return `You are a fuzzer for an LLM-driven integration test framework called Probe.

Given the source scenario YAML below, produce ${opts.variations} *variants* that
mutate the inputs at boundaries where bugs hide:

  - numeric: ε-perturb thresholds (e.g. confidence 0.85 → 0.84, 0.85, 0.86, 0.99, 1.0, -0.01)
  - string length: empty "", whitespace-only, max+1, very long (1k+ chars)
  - special chars: unicode (한글, emoji 🔥), null bytes, SQL/HTML injection-y strings
  - missing/extra optional fields where the schema permits
  - duplicate IDs or markers (race conditions hide here)
  - extreme but legal values (e.g. limit=1, limit=100, page=99999)

🚨 HARD CONSTRAINTS (a variant is wasted if it breaks these):
  - Keep the same \`requires:\`, \`setup:\`, \`teardown:\`, plugin/driver/inspector
    *identifiers* — only payload *values*, assertion expectations, and tags may change.
  - Each variant MUST still pass ScenarioSchema (top-level: name, description?,
    requires?, tags?, setup?, steps[≥1], teardown?). Steps still need at least
    one of act/inspect/explore/assert.
  - Update assertions to match the mutation (e.g. if you set a bad input,
    expect 400/422 instead of 201; if you blank a field, expect a validation
    error in evidence).
  - Keep \`cleanup-probe-knowledge\` (or equivalent) in setup AND teardown when
    the source has it — fuzz runs must stay idempotent.

# Output format
Return STRICT JSON only (no fences, no commentary):

{
  "variants": [
    {
      "label": "boundary: limit=101 (max+1)",
      "rationale": "list endpoint claims max=100 — does it actually 400 or silently truncate?",
      "yaml": "name: ...\\nsteps: ...\\n"
    },
    ...
  ]
}

\`yaml\` is the COMPLETE scenario YAML as a single string. Use \\n for newlines.
\`label\` should be ≤60 chars. \`rationale\` is one sentence.

# Source scenario (path: ${opts.source.relPath})
\`\`\`yaml
${opts.source.yaml}
\`\`\``;
}

function stripCodeFences(text: string): string {
  const fenceMatch = text.match(/```(?:yaml|yml)?\s*\n([\s\S]*?)```/);
  if (fenceMatch) return fenceMatch[1].trim();
  return text.trim();
}

// ----------------------------------------------------------------------------
// Lazy AI loader (mirrors other agents)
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
