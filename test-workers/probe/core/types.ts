/**
 * Probe — Core Types
 *
 * Domain-agnostic test framework primitives. Plugins extend this with
 * domain-specific drivers / inspectors / scorers / seeders.
 *
 * Design references:
 * - Inspect AI (UK AISI): Task / Solver / Scorer separation
 * - Promptfoo: assertion array + weighted threshold
 * - OpenAI Evals: registry of scenarios + fixtures
 * - Anthropic "Building Effective Agents": evaluator-optimizer (judge ≠ driver)
 * - Vite plugin: lifecycle hooks + capability declaration
 */

import type { z } from 'zod';

// ============================================================================
// Scenario shape (domain-agnostic, validated by Zod schema in scenario.ts)
// ============================================================================

export interface Scenario {
  /** Human-readable name (one line, used as report title). */
  name: string;
  /** Why this scenario exists; what regression it guards. */
  description?: string;
  /** Capability tags this scenario requires from plugins (e.g. ["knowledge-ingest","scope-isolation"]). */
  requires?: string[];
  /** Free-form labels for filtering (e.g. ["p0","scope","regression"]). */
  tags?: string[];
  /** Domain hint when capability matching is ambiguous (often inferred from file path). */
  domain?: string;
  /**
   * When true, this scenario acquires a sweep-wide serial slot — only one
   * `serial: true` scenario executes at a time, regardless of `concurrency`.
   * Non-serial scenarios continue to run in parallel up to `concurrency`.
   * Use for LLM-bound ingestion E2E flows that share API rate limits.
   */
  serial?: boolean;
  /** Pre-step seeders. Each entry is dispatched to a plugin's seeder. */
  setup?: SetupCall[];
  /** Sequential test steps (acts → asserts). */
  steps: ScenarioStep[];
  /** Optional teardown calls (run even on failure). */
  teardown?: SetupCall[];
}

export interface SetupCall {
  /** Plugin that owns this seeder. */
  plugin: string;
  /** Seeder name within the plugin's seeders map. */
  type: string;
  /** Free-form payload forwarded to the seeder. */
  config?: Record<string, unknown>;
  /** If set, store the seeder return value into ctx.captures[<as>]. */
  as?: string;
}

export interface ScenarioStep {
  /** Optional human label for trace output. */
  label?: string;
  /** Conditional: skip step when this expression is falsy (`$captures.foo` style). */
  when?: string;
  /** Action invocation (delegated to a plugin's driver). */
  act?: ActCall;
  /** Inspector invocation (snapshot system state into capture). */
  inspect?: InspectCall;
  /**
   * ReAct-style autonomous exploration. Instead of a fixed driver call, the LLM
   * picks tools from the allowed set and decides payloads/order until the goal
   * is met or maxSteps is reached. Result captured as ExploreOutcome.
   */
  explore?: ExploreCall;
  /** Assertions evaluated against captures + previous act/inspect output. */
  assert?: Assertion[];
  /** Capture the result of `act` / `inspect` into ctx.captures[<capture>]. */
  capture?: string;
  /** Wait this many ms before running the step. */
  delayMs?: number;
  /**
   * Polling: re-run the step's act/inspect/explore until this assertion
   * passes (or `retryTimeoutMs` elapses). Replaces blind `delayMs` for
   * eventually-consistent state checks (e.g. waiting for an async worker
   * to populate a row). The assertion is evaluated against the latest
   * call output. The driver/inspector MUST be idempotent — typically used
   * with inspectors only.
   */
  retryUntil?: Assertion;
  /** Polling interval in ms (default 2000). */
  retryIntervalMs?: number;
  /** Polling hard timeout in ms (default 60000). */
  retryTimeoutMs?: number;
}

export interface ExploreCall {
  /** Natural-language goal — LLM tries to satisfy it via the listed tools. */
  goal: string;
  /** Allowed tools, formatted as `plugin/driver-name`. Explorer cannot call others. */
  tools: string[];
  /** Hard ceiling on tool calls (LLM may stop earlier). */
  maxSteps: number;
  /** Optional natural-language definition of "success". */
  successCriteria?: string;
  /** Per-step natural-language hints / pre-known fixture refs. */
  context?: Record<string, unknown>;
}

export interface ExploreStepTrace {
  step: number;
  reasoning: string;
  tool?: string;
  payload?: Record<string, unknown>;
  observation?: unknown;
  error?: string;
}

export interface ExploreOutcome {
  /** Did the agent claim success? */
  passed: boolean;
  /** Why the loop stopped (stop reason / max-steps / parse-error). */
  stopReason: string;
  /** Final reasoning emitted by the agent on STOP. */
  finalReasoning: string;
  /** Full ReAct trace for replay/debugging. */
  trace: ExploreStepTrace[];
  /** Number of LLM decisions made. */
  decisions: number;
}

export interface ActCall {
  plugin: string;
  driver: string;
  payload?: Record<string, unknown>;
}

export interface InspectCall {
  plugin: string;
  inspector: string;
  payload?: Record<string, unknown>;
}

// ============================================================================
// Assertions (Promptfoo-style array; weighted scoring with deterministic gating)
// ============================================================================

export type AssertionType =
  | 'contains'
  | 'contains_any'
  | 'not_contains'
  | 'regex'
  | 'jsonpath'
  | 'jsonpath_not_contains'
  | 'sql'
  | 'equals'
  | 'not_equals'
  | 'gt'
  | 'lt'
  | 'gte'
  | 'lte'
  | 'min_length'
  | 'max_length'
  | 'exists'
  | 'not_exists'
  | 'llm_rubric'
  | 'llm_pairwise'
  | 'plugin_scorer';

export interface Assertion {
  type: AssertionType;
  /** Source expression to evaluate (`$captures.result.body` etc.). Defaults to last captured value. */
  source?: string;
  /** For contains/not_contains/regex/equals — the literal value to compare. */
  value?: string | number | boolean | null;
  /** For contains_any — an array of acceptable values. */
  values?: (string | number)[];
  /** For jsonpath — the JSONPath expression. */
  path?: string;
  /** For sql — the SQL query (must return one row). */
  query?: string;
  /** For sql — expected single-cell value. */
  equals?: string | number | boolean | null;
  /** For llm_rubric / llm_pairwise — natural-language criteria. */
  criteria?: string;
  /** For llm_pairwise — baseline output to compare against (often `$baseline.responseText`). */
  baseline?: string;
  /** For llm_rubric — pass threshold (0.0~1.0, default 0.7). */
  threshold?: number;
  /** For plugin_scorer — `{plugin}/{scorer}` reference. */
  scorer?: string;
  /** For plugin_scorer — payload forwarded to the scorer. */
  payload?: Record<string, unknown>;
  /** Weight in the final pass calculation (default 1.0). 0 = informational only. */
  weight?: number;
  /** Friendly label for the report (auto-derived if absent). */
  label?: string;
}

export interface AssertionResult {
  type: AssertionType;
  label: string;
  passed: boolean;
  weight: number;
  /** 0.0~1.0; deterministic asserts are 1.0/0.0; rubric is the score. */
  score: number;
  /** Threshold used (if applicable). */
  threshold?: number;
  expected?: unknown;
  actual?: unknown;
  message?: string;
  /** For llm_rubric/pairwise — judge reasoning. */
  reasoning?: string;
}

// ============================================================================
// Plugin SPI (Vite-style lifecycle hooks + capability matching)
// ============================================================================

export interface ProbePlugin<Options = unknown> {
  /** Unique plugin name (matches `plugin:` field in scenarios). */
  name: string;
  version?: string;
  /** Capabilities this plugin provides. Scenarios match via `requires:`. */
  capabilities: string[];
  options?: Options;

  // --- Lifecycle hooks (all optional) ---
  /** Called once at framework boot. Plugin should register scenario dirs / SQL helpers. */
  onRegister?: (core: PluginCoreApi) => Promise<void> | void;
  /** Called before each scenario; per-scenario isolation goes here. */
  onScenarioStart?: (ctx: ScenarioContext, scenario: Scenario) => Promise<void> | void;
  /** Called after each scenario (always, even on failure). */
  onScenarioEnd?: (ctx: ScenarioContext, result: ScenarioRunResult) => Promise<void> | void;
  /** Called after a sweep (run of multiple scenarios) finishes. */
  onSweepEnd?: (results: ScenarioRunResult[]) => Promise<void> | void;

  // --- SPI registries ---
  // `any` here is intentional: plugin authors strongly type each driver/inspector/scorer
  // independently (`Driver<{ workspaceId: number }, ApiResponse>`), and TS' contravariant
  // `P` parameter would otherwise reject any concrete shape when assigning into a
  // `Record<string, Driver<Record<string, unknown>>>` slot. The runtime resolver
  // re-tags the value with a more specific type before invocation.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  drivers?: Record<string, Driver<any, any>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  inspectors?: Record<string, Inspector<any, any>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scorers?: Record<string, Scorer<any>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  seeders?: Record<string, Seeder<any, any>>;
  reporters?: Record<string, Reporter>;
}

export interface PluginCoreApi {
  /** Register a directory containing this plugin's scenarios. */
  registerScenarioDir(absDir: string): void;
  /** Get a shared service (e.g. PrismaClient) cached at the framework level. */
  service<T>(key: string, factory: () => Promise<T> | T): Promise<T>;
}

export type Driver<P = Record<string, unknown>, R = unknown> = (
  ctx: ScenarioContext,
  payload: P,
) => Promise<R>;

/**
 * Optional metadata that lets the ReAct explorer (`agent/explorer.ts`)
 * understand a driver's payload shape without inspecting source. Plugin
 * authors attach this to drivers they want exposed to autonomous testing:
 *
 *   const create: Driver<...> = ...;
 *   (create as DriverWithSpec).spec = {
 *     description: 'Create a knowledge row',
 *     payload: { workspaceRef: '$captures.<ws>.id', kind: '"FAQ" | "POLICY" | ...', body: 'string' },
 *   };
 */
export interface DriverSpec {
  description: string;
  /** Field name → human readable type / example. */
  payload: Record<string, string>;
  /**
   * One-line description of the value the driver returns. The LLM uses this
   * to write `jsonpath` assertions correctly — a missing return shape was the
   * top cause of LLM-authored scenarios producing wrong paths.
   */
  returns?: string;
}

export type DriverWithSpec<P = Record<string, unknown>, R = unknown> = Driver<P, R> & { spec?: DriverSpec };

export type Inspector<P = Record<string, unknown>, R = unknown> = (
  ctx: ScenarioContext,
  payload: P,
) => Promise<R>;

export type Scorer<P = Record<string, unknown>> = (
  ctx: ScenarioContext,
  subject: unknown,
  payload: P,
) => Promise<AssertionResult>;

export type Seeder<P = Record<string, unknown>, R = unknown> = (
  ctx: ScenarioContext,
  payload: P,
) => Promise<R>;

export interface Reporter {
  onScenarioStart?(scenario: Scenario): void;
  onAssertionResult?(scenario: Scenario, step: ScenarioStep, result: AssertionResult): void;
  onScenarioEnd?(result: ScenarioRunResult): void;
  onSweepEnd?(summary: SweepSummary): void;
}

// ============================================================================
// Runtime context (shared across hooks within a single scenario)
// ============================================================================

export interface ScenarioContext {
  scenario: Scenario;
  /** Mutable key/value bag for inter-step communication ($captures.foo). */
  captures: Record<string, unknown>;
  /** Per-scenario services (Prisma, HTTP client, judge model client). */
  services: Map<string, unknown>;
  /** Scenario start timestamp. */
  startedAt: Date;
  /** Per-scenario logger (prefixed with scenario name). */
  log: ProbeLogger;
  /** Configuration snapshot. */
  config: ProbeConfig;
  /** Resolve a plugin component by reference. */
  resolve(kind: 'driver' | 'inspector' | 'scorer' | 'seeder', ref: string): Driver | Inspector | Scorer | Seeder;
}

export interface ProbeLogger {
  debug(msg: string, meta?: Record<string, unknown>): void;
  info(msg: string, meta?: Record<string, unknown>): void;
  warn(msg: string, meta?: Record<string, unknown>): void;
  error(msg: string, meta?: Record<string, unknown>): void;
}

export interface ProbeConfig {
  /** SUT base URL (defaults to local Next.js). */
  baseUrl: string;
  /** Tenant for the test creator (resolved at boot, may be empty until then). */
  tenantId: number;
  /** Resolved creator (email, cookie). */
  creatorEmail: string;
  creatorCookie: string;
  /** Judge configuration. */
  judge: JudgeConfig;
  /** Reporters to enable (defaults to ['console']). */
  reporters: string[];
  /** Scenario filter pattern (substring or glob). */
  filter?: string;
  /** Scenario directory hint (overrides plugin-registered dirs). */
  scenarioDir?: string;
  /** Concurrency for sweep mode (default 1). */
  concurrency: number;
  /** Tags to require (`--tag p0,scope`). */
  tags?: string[];
  /** Bail after first failure (`--bail`). */
  bail: boolean;
  /** Verbose logging. */
  verbose: boolean;
  /**
   * Optional baseline run captures, keyed by scenario name. When set, each
   * scenario's ctx.captures is seeded with `_baseline` from the matching entry,
   * making `$baseline.X` references resolvable inside llm_pairwise asserts.
   * Wired by `--baseline-run=<id>` on the CLI.
   */
  baselineCaptures?: Record<string, Record<string, unknown>>;
}

export interface JudgeConfig {
  /** LLM model id used for llm_rubric / llm_pairwise. */
  model: string;
  /** When true, llm_pairwise compares both A-then-B and B-then-A and keeps verdict only on agreement. */
  bidirectional: boolean;
  /** When true, randomise option ordering inside rubric prompts to mitigate position bias. */
  positionPermutation: boolean;
  /** When true, add explicit "ignore length" hint to rubric prompts. */
  lengthNormalize: boolean;
  /** Hard ceiling for judge calls per sweep (cost guard). */
  maxCalls: number;
}

// ============================================================================
// Run results
// ============================================================================

export interface StepRunResult {
  label: string;
  capture?: string;
  /** Result returned by the act/inspect call (if any). */
  output?: unknown;
  assertions: AssertionResult[];
  passed: boolean;
  durationMs: number;
  skipped: boolean;
  /** Set only when an act/inspect throws (vs assertion fail). */
  error?: string;
}

export interface ScenarioRunResult {
  scenario: Scenario;
  steps: StepRunResult[];
  passed: boolean;
  /** Sum of assertion scores * weights / total weight (0.0~1.0). */
  weightedScore: number;
  totalAssertions: number;
  passedAssertions: number;
  failedAssertions: number;
  durationMs: number;
  startedAt: string;
  completedAt: string;
  /** Unhandled error (driver/inspector throw) — sets passed=false even if no asserts failed. */
  error?: string;
  /**
   * Snapshot of `ctx.captures` at scenario completion. Used by `--baseline-run`
   * to feed `$baseline.X` references in llm_pairwise assertions across runs.
   * Optional: only populated when the runner is asked to preserve them.
   */
  captures?: Record<string, unknown>;
}

export interface SweepSummary {
  results: ScenarioRunResult[];
  totalScenarios: number;
  passed: number;
  failed: number;
  errored: number;
  durationMs: number;
  startedAt: string;
  completedAt: string;
}

// ============================================================================
// Util re-export type for plugin authors
// ============================================================================

export type ZodInfer<S extends z.ZodTypeAny> = z.infer<S>;
