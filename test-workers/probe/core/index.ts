/**
 * Probe — public API surface for plugin authors and config files.
 *
 * Plugins import from this single entry point:
 *   import { definePlugin, type Driver, type Inspector, type Scorer } from '@probe/core';
 *
 * (Path-aliased via tsconfig once the framework is extracted to its own package.
 * For now plugins use the relative path test-workers/probe/core.)
 */

export { definePlugin, getRegistry, resetRegistry } from './plugin';
export { ScenarioSchema, loadScenarios, validateRequiresAreSatisfied } from './scenario';
export { evaluateAssertions, resolveExpression } from './judge';
export { resolveString, bigIntToNum } from './expr';
export { prisma } from './prisma';
export { userFixture } from './fixtures';
export { runScenario, sweep, disconnectPrisma } from './runner';
export { consoleReporter, jsonReporter, markdownReporter, fanOut } from './reporter';
export { buildProbeConfig, fastModeApplied } from './config';
export { defineConfig } from './cli';

export type {
  Scenario, ScenarioStep, ActCall, InspectCall, SetupCall,
  Assertion, AssertionType, AssertionResult,
  ProbePlugin, PluginCoreApi,
  Driver, Inspector, Scorer, Seeder, Reporter,
  ScenarioContext, ProbeLogger, ProbeConfig, JudgeConfig,
  StepRunResult, ScenarioRunResult, SweepSummary,
} from './types';
