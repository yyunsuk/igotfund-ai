/**
 * Scenario Loader + Zod Schema
 *
 * Loads .yaml files from registered plugin dirs (and an optional override),
 * validates them with Zod, and applies capability/tag/filter selection.
 *
 * Schema is intentionally generic (no platform/fan_message). Plugin-specific
 * constraints belong inside the plugin's drivers/seeders.
 */

import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';
import yaml from 'js-yaml';
import { z } from 'zod';
import type { Scenario } from './types';
import { getRegistry } from './plugin';

// ----------------------------------------------------------------------------
// Zod schema
// ----------------------------------------------------------------------------

const AssertionSchema = z
  .object({
    type: z.enum([
      'contains', 'contains_any', 'not_contains', 'regex',
      'jsonpath', 'jsonpath_not_contains', 'sql', 'equals',
      'not_equals', 'gt', 'lt', 'gte', 'lte',
      'min_length', 'max_length', 'exists', 'not_exists',
      'llm_rubric', 'llm_pairwise', 'plugin_scorer',
    ]),
    source: z.string().optional(),
    value: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
    values: z.array(z.union([z.string(), z.number()])).optional(),
    path: z.string().optional(),
    query: z.string().optional(),
    equals: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
    criteria: z.string().optional(),
    baseline: z.string().optional(),
    threshold: z.number().min(0).max(1).optional(),
    scorer: z.string().optional(),
    payload: z.record(z.unknown()).optional(),
    weight: z.number().min(0).optional(),
    label: z.string().optional(),
  })
  .strict();

const ActCallSchema = z
  .object({
    plugin: z.string(),
    driver: z.string(),
    payload: z.record(z.unknown()).optional(),
  })
  .strict();

const InspectCallSchema = z
  .object({
    plugin: z.string(),
    inspector: z.string(),
    payload: z.record(z.unknown()).optional(),
  })
  .strict();

const SetupCallSchema = z
  .object({
    plugin: z.string(),
    type: z.string(),
    config: z.record(z.unknown()).optional(),
    as: z.string().optional(),
  })
  .strict();

const ExploreCallSchema = z
  .object({
    goal: z.string().min(1),
    tools: z.array(z.string().min(1)).min(1),
    maxSteps: z.number().int().positive().max(20),
    successCriteria: z.string().optional(),
    context: z.record(z.unknown()).optional(),
  })
  .strict();

const StepSchema = z
  .object({
    label: z.string().optional(),
    when: z.string().optional(),
    act: ActCallSchema.optional(),
    inspect: InspectCallSchema.optional(),
    explore: ExploreCallSchema.optional(),
    assert: z.array(AssertionSchema).optional(),
    capture: z.string().optional(),
    delayMs: z.number().int().nonnegative().optional(),
    retryUntil: AssertionSchema.optional(),
    retryIntervalMs: z.number().int().positive().optional(),
    retryTimeoutMs: z.number().int().positive().optional(),
  })
  .strict()
  .refine(
    (s) => s.act || s.inspect || s.explore || (s.assert && s.assert.length > 0),
    { message: 'each step must have at least one of: act / inspect / explore / assert' },
  )
  .refine(
    (s) => !s.retryUntil || s.act || s.inspect || s.explore,
    { message: 'retryUntil requires act / inspect / explore on the same step (assert-only steps cannot retry)' },
  );

export const ScenarioSchema = z
  .object({
    name: z.string().min(1),
    description: z.string().optional(),
    requires: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    domain: z.string().optional(),
    serial: z.boolean().optional(),
    setup: z.array(SetupCallSchema).optional(),
    steps: z.array(StepSchema).min(1),
    teardown: z.array(SetupCallSchema).optional(),
  })
  .strict();

// ----------------------------------------------------------------------------
// Loader
// ----------------------------------------------------------------------------

export interface LoadOptions {
  /** Override scenario dirs (otherwise plugin-registered dirs are used). */
  dirs?: string[];
  /** Substring or "domain/sub" filter — at least one must match scenario file path. */
  filter?: string;
  /** Require all listed tags. */
  tags?: string[];
}

export interface LoadedScenario {
  scenario: Scenario;
  /** Absolute YAML path (used for grouping & error messages). */
  filePath: string;
  /** Path relative to the scenario dir root (used as scenario id). */
  relPath: string;
}

export function loadScenarios(opts: LoadOptions = {}): LoadedScenario[] {
  const dirs = opts.dirs?.length ? opts.dirs : getRegistry().scenarioDirsList();
  if (dirs.length === 0) {
    throw new Error('No scenario directories registered. Did your plugins call core.registerScenarioDir?');
  }

  const out: LoadedScenario[] = [];
  for (const dir of dirs) {
    walkYamlFiles(dir).forEach((filePath) => {
      const relPath = relative(dir, filePath);
      if (opts.filter && !matchesFilter(relPath, opts.filter)) return;

      const raw = readFileSync(filePath, 'utf-8');
      const parsed = yaml.load(raw);
      const result = ScenarioSchema.safeParse(parsed);
      if (!result.success) {
        const issues = result.error.issues
          .map((i) => `  ${i.path.join('.')}: ${i.message}`)
          .join('\n');
        throw new Error(`Invalid scenario ${filePath}\n${issues}`);
      }

      if (opts.tags && opts.tags.length > 0) {
        const scenarioTags = result.data.tags ?? [];
        if (!opts.tags.every((t) => scenarioTags.includes(t))) return;
      }

      out.push({ scenario: result.data, filePath, relPath });
    });
  }

  // Stable order across runs — sort by relPath then by name.
  out.sort((a, b) =>
    a.relPath.localeCompare(b.relPath) ||
    a.scenario.name.localeCompare(b.scenario.name),
  );
  return out;
}

function walkYamlFiles(dir: string): string[] {
  const acc: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return acc;
  }
  for (const entry of entries) {
    if (entry.startsWith('_') || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) acc.push(...walkYamlFiles(full));
    else if (entry.endsWith('.yaml') || entry.endsWith('.yml')) acc.push(full);
  }
  return acc;
}

function matchesFilter(relPath: string, filter: string): boolean {
  // Comma-separated OR semantics; substring match.
  return filter.split(',').some((f) => relPath.includes(f.trim()));
}

// ----------------------------------------------------------------------------
// Capability validation
// ----------------------------------------------------------------------------

export function validateRequiresAreSatisfied(
  scenarios: LoadedScenario[],
): { ok: boolean; missing: { scenario: string; capability: string }[] } {
  const registry = getRegistry();
  const missing: { scenario: string; capability: string }[] = [];

  for (const { scenario, relPath } of scenarios) {
    for (const cap of scenario.requires ?? []) {
      if (registry.findOwningCapability(cap).length === 0) {
        missing.push({ scenario: relPath, capability: cap });
      }
    }
  }
  return { ok: missing.length === 0, missing };
}
