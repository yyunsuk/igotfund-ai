/**
 * Generator — LLM-driven scenario authoring.
 *
 * `probe generate scenario --domain=<plugin> --intent="..."` produces a
 * brand-new YAML scenario by handing the LLM:
 *   - the registered drivers / inspectors / seeders for that plugin,
 *     including their `spec` metadata
 *   - the YAML schema constraints (top-level keys, step shape)
 *   - the user's intent in natural language
 *
 * The output is parsed + validated against ScenarioSchema; if invalid, the
 * issues are returned alongside the YAML so the operator can patch.
 */

import yaml from 'js-yaml';
import { ScenarioSchema } from '../scenario';
import { getRegistry } from '../plugin';
import type { JudgeConfig, DriverWithSpec } from '../types';
import { parseLLMJson } from '../lib/json-parser';

export interface GenerateOptions {
  domain: string;          // plugin name, e.g. 'knowledge-base'
  intent: string;          // natural-language description of what to test
  judge: JudgeConfig;
  /** Optional tags to embed in the generated scenario. */
  tags?: string[];
}

export interface GenerateResult {
  yaml: string;
  valid: boolean;
  issues: string[];
  /** When valid, the parsed Scenario object (handy for unit testing). */
  parsed?: ReturnType<typeof yaml.load>;
}

export async function generateScenario(opts: GenerateOptions): Promise<GenerateResult> {
  const plugin = getRegistry().get(opts.domain);
  if (!plugin) throw new Error(`Plugin not found: ${opts.domain}. Available: ${getRegistry().list().map((p) => p.name).join(', ')}`);

  const drivers = listSpecs(plugin.drivers as Record<string, DriverWithSpec> | undefined, opts.domain, 'driver');
  const inspectors = listSpecs(plugin.inspectors as Record<string, DriverWithSpec> | undefined, opts.domain, 'inspector');
  const seeders = listSpecs(plugin.seeders as Record<string, DriverWithSpec> | undefined, opts.domain, 'seeder');

  const prompt = buildPrompt({ ...opts, drivers, inspectors, seeders });
  const { generateText, anthropicModel } = await loadAi();
  const out = await generateText({
    model: anthropicModel(opts.judge.model),
    prompt,
    maxTokens: 2000,
  });

  // Some models wrap YAML in ```yaml fences; strip them.
  const cleaned = stripCodeFences(out.text);

  // The model may also return JSON of shape { yaml: "..." }; handle both.
  let yamlText = cleaned;
  const maybeJson = parseLLMJson<{ yaml?: string }>(out.text);
  if (maybeJson?.yaml) yamlText = maybeJson.yaml;

  let parsed: unknown;
  let issues: string[] = [];
  try {
    parsed = yaml.load(yamlText);
  } catch (err) {
    return {
      yaml: yamlText,
      valid: false,
      issues: [`YAML parse error: ${err instanceof Error ? err.message : String(err)}`],
    };
  }

  const validation = ScenarioSchema.safeParse(parsed);
  if (!validation.success) {
    issues = validation.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    return { yaml: yamlText, valid: false, issues, parsed };
  }
  return { yaml: yamlText, valid: true, issues: [], parsed: validation.data };
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function listSpecs(
  registry: Record<string, DriverWithSpec> | undefined,
  pluginName: string,
  kind: 'driver' | 'inspector' | 'seeder',
): string {
  if (!registry || Object.keys(registry).length === 0) return `  (no ${kind}s registered)`;
  return Object.entries(registry)
    .map(([name, fn]) => {
      const spec = fn.spec;
      const desc = spec?.description ?? '(no description)';
      const payload = spec?.payload ? `\n    payload: ${JSON.stringify(spec.payload)}` : '';
      const returns = spec?.returns ? `\n    returns: ${spec.returns}` : '';
      return `  - ${pluginName}/${name}: ${desc}${payload}${returns}`;
    })
    .join('\n');
}

function buildPrompt(args: {
  domain: string; intent: string; tags?: string[];
  drivers: string; inspectors: string; seeders: string;
}): string {
  return `You are generating a Probe (LLM-driven test framework) scenario YAML.

# Schema
A scenario is YAML with these top-level fields:
  name:        string (required, one line)
  description: string (recommended, can be multi-line via | block)
  requires:    string[] (capabilities this scenario needs)
  tags:        string[]
  setup:       SetupCall[]      // run before steps; each is { plugin, type, config?, as? }
  steps:       Step[] (required, ≥1)
  teardown:    SetupCall[]      // run after all steps

A Step has at minimum one of:
  - act: { plugin, driver, payload }            // call a driver
  - inspect: { plugin, inspector, payload }     // snapshot system state
  - explore: { goal, tools, maxSteps, ... }     // ReAct autonomous exploration
  - assert: Assertion[]                         // deterministic + LLM rubric checks

🚨 IMPORTANT — driver / inspector / seeder names must NOT include the plugin
prefix. They are bare names — the plugin is always passed in the sibling
\`plugin\` field. Examples (apply to ALL three: act, inspect, AND setup/teardown):

    act:
      plugin: knowledge-base       # ✓ plugin name goes here
      driver: create-knowledge     # ✓ bare driver name (NOT 'knowledge-base/create-knowledge')

    inspect:
      plugin: knowledge-base
      inspector: count-with-body   # ✓ bare inspector name

    setup:
      - plugin: knowledge-base
        type: workspace-fixture    # ✓ bare seeder name (NOT 'knowledge-base/workspace-fixture')

    teardown:
      - plugin: knowledge-base
        type: cleanup-probe-knowledge   # ✓ bare seeder name

For \`requires:\`, use plugin CAPABILITY names (declared by the plugin via
\`capabilities: [...]\`), NOT driver names. For example: requires: [knowledge-ingest, scope-isolation].

For \`explore.tools:\`, use the FULL "plugin/driver-name" form so the
ReAct agent can call them directly.

🚨 HTTP status conventions — when asserting on \`$.status\`:
  - POST that creates → 201 Created
  - GET / PATCH / DELETE → 200 OK
  - validation error → 400
  - missing auth → 401
Prefer asserting \`$.ok=true\` (boolean — works for any 2xx) unless you
specifically need to discriminate 200 vs 201.

🚨 \`assert\` is a STEP-LEVEL field — write it INSIDE the same step as the
act/inspect/explore it asserts on, NOT as a sibling step. Example:

    - act:
        plugin: knowledge-base
        driver: create-knowledge
        payload: { ... }
      capture: created
      assert:
        - { type: jsonpath, path: '$.ok', value: true, label: 'created OK' }

🚨 Each Assertion's optional \`source\` field is a string expression like
"$captures.deepState.body.data" — never a YAML node. Default source is the
step's own act/inspect output, so usually you can omit it.

Capture the result of act/inspect/explore using the step's \`capture: <name>\` field;
later steps reference it as "$captures.<name>.path.to.value" inside payload strings
or assertion sources. Assertions support these types:
  contains | not_contains | regex | jsonpath | jsonpath_not_contains | sql |
  equals | not_equals | gt | lt | min_length | max_length |
  llm_rubric | llm_pairwise | plugin_scorer

Each assertion can have: { type, value?, values?, path?, criteria?, threshold?, weight?, label? }

# Domain — '${args.domain}'
intent: ${args.intent}
${args.tags?.length ? `tags must include: ${args.tags.join(', ')}` : ''}

# Plugin '${args.domain}' provides these capabilities (use one or more in \`requires:\`):
${(getRegistry().get(args.domain)?.capabilities ?? []).map((c) => `  - ${c}`).join('\n')}

# Available drivers (use these inside step.act.driver)
${args.drivers}

# Available inspectors (use these inside step.inspect.inspector)
${args.inspectors}

# Available seeders (use these inside step.setup or step.teardown items as type)
${args.seeders}

# Output rules
- Return ONLY valid YAML — no fences, no commentary. The very first line must be
  \`name: ...\`.
- ALWAYS include \`cleanup-probe-knowledge\` (or the plugin's equivalent) in
  BOTH setup AND teardown when the scenario writes data — runs must be
  idempotent. Without this, repeated runs accumulate stale rows and counts
  go wrong.
- For "exactly N rows" assertions, use a unique marker that includes the
  current timestamp (e.g. "PROBE_$(domain)_<test-name>_$(date +%s)") so
  parallel scenarios cannot collide.
- Every assertion must declare a "label" so the report stays readable.
- If the intent calls for autonomous exploration, prefer the \`explore:\` step.
- Do NOT invent drivers/inspectors that aren't listed above.`;
}

function stripCodeFences(text: string): string {
  const fenceMatch = text.match(/```(?:yaml|yml)?\s*\n([\s\S]*?)```/);
  if (fenceMatch) return fenceMatch[1].trim();
  return text.trim();
}

// ----------------------------------------------------------------------------
// Lazy AI loader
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
