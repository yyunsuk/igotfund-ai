/**
 * Scenario Runner — domain-agnostic execution loop.
 *
 * For each scenario:
 *   1. Fire plugin onScenarioStart hooks (per-scenario isolation).
 *   2. Run setup[]  (each delegated to a plugin's seeder).
 *   3. Run steps[]: act/inspect → capture → assert (deterministic gate → LLM).
 *   4. Run teardown[] (best-effort, even on failure).
 *   5. Fire plugin onScenarioEnd hooks.
 *
 * Sweep mode runs N scenarios with `concurrency` workers. Bidirectional judge
 * calls and SQL asserts are intentionally serialized inside a single scenario
 * (Promise sequence) to keep state captures predictable.
 */

import type {
  Scenario, ScenarioContext, ScenarioRunResult, StepRunResult,
  SweepSummary, ProbeConfig, AssertionResult, Driver, Inspector, Scorer, Seeder,
} from './types';
import { evaluateAssertions } from './judge';
import { getRegistry } from './plugin';
import { scopedLogger } from './lib/logger';
import { exploreLoop } from './agent/explorer';
import type { LoadedScenario } from './scenario';

// ----------------------------------------------------------------------------
// Sweep — run many scenarios with optional parallelism
// ----------------------------------------------------------------------------

export async function sweep(
  scenarios: LoadedScenario[],
  config: ProbeConfig,
  _reporters: unknown,
): Promise<SweepSummary> {
  const startedAt = new Date();

  let bailed = false;
  const queue = [...scenarios];
  const results: ScenarioRunResult[] = new Array(scenarios.length);
  const indexOf = new Map(scenarios.map((s, i) => [s, i]));
  // Single-slot mutex used by `serial: true` scenarios. Non-serial scenarios
  // skip it entirely. Effect: only one serial scenario executes at a time
  // across all workers, while non-serial scenarios continue to parallelise.
  const serialMutex = new SerialMutex();

  async function worker(): Promise<void> {
    while (queue.length > 0) {
      const next = queue.shift();
      if (!next) return;
      const i = indexOf.get(next)!;
      if (bailed) {
        results[i] = makeSkippedResult(next.scenario, 'sweep bailed earlier');
        continue;
      }
      const isSerial = next.scenario.serial === true;
      if (isSerial) await serialMutex.acquire();
      try {
        results[i] = await runScenario(next.scenario, config);
      } finally {
        if (isSerial) serialMutex.release();
      }
      if (config.bail && !results[i].passed) bailed = true;
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, config.concurrency) }, worker));

  const completedAt = new Date();
  const summary: SweepSummary = {
    results,
    totalScenarios: results.length,
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed && !r.error).length,
    errored: results.filter((r) => !!r.error).length,
    durationMs: completedAt.getTime() - startedAt.getTime(),
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
  };

  // Plugin-level onSweepEnd hooks.
  for (const plugin of getRegistry().list()) {
    await plugin.onSweepEnd?.(results);
  }
  return summary;
}

// ----------------------------------------------------------------------------
// Single-scenario execution
// ----------------------------------------------------------------------------

export async function runScenario(
  scenario: Scenario,
  config: ProbeConfig,
): Promise<ScenarioRunResult> {
  const startedAt = new Date();
  const ctx = await buildContext(scenario, config);
  const stepResults: StepRunResult[] = [];
  let scenarioError: string | undefined;

  // Plugin onScenarioStart
  for (const plugin of getRegistry().list()) {
    try {
      await plugin.onScenarioStart?.(ctx, scenario);
    } catch (err) {
      ctx.log.warn(`onScenarioStart failed for ${plugin.name}`, { error: String(err) });
    }
  }

  try {
    // Setup
    for (const setup of scenario.setup ?? []) {
      const seeder = getRegistry().resolveSeeder(`${setup.plugin}/${setup.type}`) as Seeder;
      const out = await seeder(ctx, setup.config ?? {});
      if (setup.as) ctx.captures[setup.as] = out;
    }

    // Steps
    for (const step of scenario.steps) {
      const stepResult = await runStep(ctx, step);
      stepResults.push(stepResult);
      if (config.bail && !stepResult.passed && !stepResult.skipped) {
        ctx.log.info('bail flag set — stopping scenario after first failure');
        break;
      }
    }
  } catch (err) {
    scenarioError = err instanceof Error ? err.message : String(err);
    ctx.log.error('scenario aborted', { error: scenarioError });
  } finally {
    // Teardown — always runs
    for (const teardown of scenario.teardown ?? []) {
      try {
        const seeder = getRegistry().resolveSeeder(`${teardown.plugin}/${teardown.type}`) as Seeder;
        await seeder(ctx, teardown.config ?? {});
      } catch (err) {
        ctx.log.warn(`teardown ${teardown.plugin}/${teardown.type} failed`, { error: String(err) });
      }
    }
  }

  const completedAt = new Date();
  const aggregated = aggregateAssertions(stepResults);
  // Filter `_baseline` out of the captured snapshot — it was injected by the
  // current run's --baseline-run option and shouldn't propagate into the next
  // run's baseline (which would create a recursive baseline-of-baseline).
  const capturesSnapshot = { ...ctx.captures };
  delete capturesSnapshot._baseline;
  const result: ScenarioRunResult = {
    scenario,
    steps: stepResults,
    passed: !scenarioError && aggregated.allPassed,
    weightedScore: aggregated.weightedScore,
    totalAssertions: aggregated.total,
    passedAssertions: aggregated.passed,
    failedAssertions: aggregated.failed,
    durationMs: completedAt.getTime() - startedAt.getTime(),
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    error: scenarioError,
    captures: capturesSnapshot,
  };

  for (const plugin of getRegistry().list()) {
    try {
      await plugin.onScenarioEnd?.(ctx, result);
    } catch (err) {
      ctx.log.warn(`onScenarioEnd failed for ${plugin.name}`, { error: String(err) });
    }
  }
  return result;
}

// ----------------------------------------------------------------------------
// Step execution
// ----------------------------------------------------------------------------

async function runStep(ctx: ScenarioContext, step: import('./types').ScenarioStep): Promise<StepRunResult> {
  const label = step.label ?? deriveStepLabel(step);
  const startedAt = Date.now();

  // Conditional `when:` (truthy expression on captures)
  if (step.when && !truthy(resolveWhen(ctx, step.when))) {
    return {
      label, capture: step.capture, assertions: [], passed: true,
      durationMs: 0, skipped: true,
      output: undefined,
    };
  }

  if (step.delayMs && step.delayMs > 0) {
    await sleep(step.delayMs);
  }

  let output: unknown;
  let stepError: string | undefined;

  const invoke = async (): Promise<unknown> => {
    if (step.act) {
      const driver = getRegistry().resolveDriver(`${step.act.plugin}/${step.act.driver}`) as Driver;
      return await driver(ctx, step.act.payload ?? {});
    } else if (step.inspect) {
      const inspector = getRegistry().resolveInspector(`${step.inspect.plugin}/${step.inspect.inspector}`) as Inspector;
      return await inspector(ctx, step.inspect.payload ?? {});
    } else if (step.explore) {
      return await exploreLoop(ctx, step.explore);
    }
    return undefined;
  };

  try {
    output = await invoke();
    if (step.capture) ctx.captures[step.capture] = output;

    // Polling — re-run until retryUntil passes or hard timeout. Driver must be
    // idempotent (typically only used with inspectors).
    if (step.retryUntil) {
      const intervalMs = step.retryIntervalMs ?? 2000;
      const timeoutMs = step.retryTimeoutMs ?? 60000;
      const pollStart = Date.now();
      let attempts = 1;

      // Evaluate after the eager first call.
      let [check] = await evaluateAssertions(ctx, output, [step.retryUntil]);
      while (!check.passed) {
        const elapsed = Date.now() - pollStart;
        if (elapsed >= timeoutMs) {
          ctx.log.warn(`retryUntil timeout — proceeding to assertions`, {
            elapsed, attempts, label,
          });
          break;
        }
        await sleep(Math.min(intervalMs, timeoutMs - elapsed));
        attempts++;
        output = await invoke();
        if (step.capture) ctx.captures[step.capture] = output;
        [check] = await evaluateAssertions(ctx, output, [step.retryUntil]);
      }
      if (check.passed) {
        ctx.log.debug(`retryUntil satisfied`, {
          attempts, elapsedMs: Date.now() - pollStart, label,
        });
      }
    }
  } catch (err) {
    stepError = err instanceof Error ? err.message : String(err);
    ctx.log.warn(`step '${label}' failed before assertions`, { error: stepError });
  }

  const assertions: AssertionResult[] = step.assert
    ? await evaluateAssertions(ctx, output, step.assert)
    : [];

  const allPassed = !stepError && assertions.every((a) => a.weight === 0 || a.passed);

  return {
    label, capture: step.capture, output, assertions,
    passed: allPassed, durationMs: Date.now() - startedAt, skipped: false,
    error: stepError,
  };
}

function deriveStepLabel(step: import('./types').ScenarioStep): string {
  if (step.act) return `act ${step.act.plugin}/${step.act.driver}`;
  if (step.inspect) return `inspect ${step.inspect.plugin}/${step.inspect.inspector}`;
  if (step.explore) return `explore goal="${step.explore.goal.slice(0, 60)}…"`;
  return 'assert-only';
}

// ----------------------------------------------------------------------------
// Context construction
// ----------------------------------------------------------------------------

async function buildContext(scenario: Scenario, config: ProbeConfig): Promise<ScenarioContext> {
  const services = new Map<string, unknown>();
  // Lazily expose Prisma; plugins may also call core.service('prisma', ...) at register time.
  services.set('prisma', await loadPrisma());

  // Seed `_baseline` from the configured baseline run (if any). `judge.ts`
  // resolves `$baseline.X` references against `ctx.captures._baseline`, so
  // injecting it here is enough to make pairwise asserts work across runs.
  const baselineForThis = config.baselineCaptures?.[scenario.name];
  const initialCaptures: Record<string, unknown> = baselineForThis
    ? { _baseline: baselineForThis }
    : {};

  const ctx: ScenarioContext = {
    scenario,
    captures: initialCaptures,
    services,
    startedAt: new Date(),
    log: scopedLogger(scenario.name),
    config,
    resolve: (kind, ref) => {
      switch (kind) {
        case 'driver':    return getRegistry().resolveDriver(ref) as Driver;
        case 'inspector': return getRegistry().resolveInspector(ref) as Inspector;
        case 'scorer':    return getRegistry().resolveScorer(ref) as Scorer;
        case 'seeder':    return getRegistry().resolveSeeder(ref) as Seeder;
      }
    },
  };
  return ctx;
}

let _prisma: unknown = null;
async function loadPrisma(): Promise<unknown> {
  if (_prisma) return _prisma;
  const { PrismaClient } = await import('@prisma/client');
  _prisma = new PrismaClient();
  return _prisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (_prisma) {
    await (_prisma as { $disconnect: () => Promise<void> }).$disconnect();
    _prisma = null;
  }
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function aggregateAssertions(steps: StepRunResult[]): {
  total: number; passed: number; failed: number; allPassed: boolean; weightedScore: number;
} {
  let total = 0, passed = 0, failed = 0, weightSum = 0, scoreSum = 0;
  for (const step of steps) {
    if (step.error) { failed++; total++; continue; }
    for (const a of step.assertions) {
      total++;
      if (a.passed) passed++; else failed++;
      if (a.weight > 0) {
        weightSum += a.weight;
        scoreSum += a.score * a.weight;
      }
    }
  }
  return {
    total, passed, failed,
    allPassed: failed === 0,
    weightedScore: weightSum > 0 ? scoreSum / weightSum : 1,
  };
}

function makeSkippedResult(scenario: Scenario, reason: string): ScenarioRunResult {
  const now = new Date().toISOString();
  return {
    scenario, steps: [], passed: false, weightedScore: 0,
    totalAssertions: 0, passedAssertions: 0, failedAssertions: 0,
    durationMs: 0, startedAt: now, completedAt: now, error: reason,
  };
}

function resolveWhen(ctx: ScenarioContext, expr: string): unknown {
  if (!expr.startsWith('$captures.')) return expr;
  const path = expr.slice('$captures.'.length).split('.');
  let cursor: unknown = ctx.captures;
  for (const key of path) {
    if (cursor == null) return undefined;
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return cursor;
}

function truthy(v: unknown): boolean {
  if (v == null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0 && v !== 'false' && v !== '0';
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

class SerialMutex {
  private locked = false;
  private waiters: Array<() => void> = [];

  async acquire(): Promise<void> {
    if (!this.locked) {
      this.locked = true;
      return;
    }
    await new Promise<void>((resolve) => this.waiters.push(resolve));
  }

  release(): void {
    const next = this.waiters.shift();
    if (next) next();
    else this.locked = false;
  }
}
