#!/usr/bin/env tsx
/**
 * Probe CLI — Universal LLM-driven test framework.
 *
 * Verbs:
 *   probe run [pattern]         single/pattern scenario(s)
 *   probe sweep                 entire registered scenario set
 *   probe fuzz <scenario>       LLM-generated variations of a scenario (USP)
 *   probe replay <run-id>       re-run a past sweep with the same seeds
 *   probe report [--run <id>]   re-render report from a stored run
 *   probe doctor                env diagnostics (DB / plugin load / scenarios)
 *   probe dry-run <scenario>    print step plan + driver/inspector targets, no calls
 *   probe list <plugins|capabilities|scenarios>
 *   probe generate <scenario|plugin>
 *
 * Global flags: --config, --target=local|production, --reporter=console,json,markdown
 *               --bail --watch --verbose --judge-model=<id> --concurrency=N
 *               --grep "<pattern>" --tag p0,scope
 */

import { join, isAbsolute } from 'path';
import { existsSync, mkdirSync } from 'fs';
import type { ProbePlugin, ProbeConfig, ScenarioContext } from './types';
import { getRegistry, resetRegistry } from './plugin';
import { loadScenarios, validateRequiresAreSatisfied } from './scenario';
import { sweep, runScenario, disconnectPrisma } from './runner';
import { consoleReporter, jsonReporter, markdownReporter, fanOut } from './reporter';
import { buildProbeConfig } from './config';
import logger from './lib/logger';

interface ProbeUserConfig {
  plugins: ProbePlugin[];
  judge?: Partial<ProbeConfig['judge']>;
  reporters?: ProbeConfig['reporters'];
  scenarioDir?: string;
}

export function defineConfig(c: ProbeUserConfig): ProbeUserConfig { return c; }

// ----------------------------------------------------------------------------
// Verb dispatcher
// ----------------------------------------------------------------------------

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const verb = argv[0] ?? 'help';
  const rest = argv.slice(1);

  switch (verb) {
    case 'run':
    case 'sweep':       return await cmdSweepOrRun(verb, rest);
    case 'doctor':      return await cmdDoctor();
    case 'list':        return await cmdList(rest[0] ?? 'scenarios');
    case 'dry-run':     return await cmdDryRun(rest);
    case 'fuzz':        return await cmdFuzz(rest);
    case 'replay':      return await cmdReplay(rest);
    case 'explain':     return await cmdExplain(rest);
    case 'report':      return await cmdReport(rest);
    case 'generate':    return await cmdGenerate(rest);
    case 'heal':        return await cmdHeal(rest);
    case 'help':
    case '--help':
    case '-h':
    case undefined:     return printHelp();
    default:
      process.stderr.write(`Unknown verb: ${verb}\n\n`);
      printHelp();
      process.exit(2);
  }
}

// ----------------------------------------------------------------------------
// run / sweep
// ----------------------------------------------------------------------------

async function cmdSweepOrRun(verb: 'run' | 'sweep', positional: string[]): Promise<void> {
  const config = buildProbeConfig();
  if (verb === 'run' && positional[0]) {
    config.filter = positional[0];
  }
  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);
  const scenarios = loadScenarios({
    dirs: userConfig.scenarioDir ? [resolvePath(userConfig.scenarioDir)] : undefined,
    filter: config.filter,
    tags: config.tags,
  });
  if (scenarios.length === 0) {
    process.stderr.write(`No scenarios matched (filter='${config.filter ?? '*'}', tags=${JSON.stringify(config.tags ?? [])})\n`);
    process.exit(1);
  }

  const validation = validateRequiresAreSatisfied(scenarios);
  if (!validation.ok) {
    process.stderr.write('Missing capabilities required by scenarios:\n');
    for (const m of validation.missing) {
      process.stderr.write(`  ${m.scenario} requires '${m.capability}' but no plugin provides it\n`);
    }
    process.exit(2);
  }

  // Optional baseline injection — when --baseline-run=<id> is set, load the
  // stored captures and pass them through ProbeConfig so pairwise asserts can
  // resolve `$baseline.X` against the prior run.
  const baselineId = getArg('baseline-run');
  if (baselineId) {
    const baselineCaptures = await loadBaselineCaptures(baselineId);
    config.baselineCaptures = baselineCaptures;
    process.stdout.write(`baseline: loaded captures for ${Object.keys(baselineCaptures).length} scenario(s) from run ${baselineId}\n`);
  }

  const manifest: import('./reporter').JsonReporterManifest = {
    relPaths: scenarios.map((s) => s.relPath),
    filter: config.filter,
    tags: config.tags,
    concurrency: config.concurrency,
  };
  const { reporters } = await buildReporters(config, manifest);
  const fan = fanOut(reporters);

  // Wire reporter calls into runner via plugin onScenarioEnd hook.
  const reporterPlugin: ProbePlugin = {
    name: '__probe_reporter',
    capabilities: ['__internal'],
    onScenarioStart: (_ctx: ScenarioContext, scenario) => fan.onScenarioStart(scenario),
    onScenarioEnd: (_ctx: ScenarioContext, result) => fan.onScenarioEnd(result),
  };
  await getRegistry().register([reporterPlugin]);

  const summary = verb === 'run' && scenarios.length === 1
    ? { results: [await runScenario(scenarios[0].scenario, config)] }
    : await sweep(scenarios, config, [] as never);

  // Build a SweepSummary even for `run` so reporters can summarize.
  const startedAt = new Date(summary.results[0]?.startedAt ?? Date.now()).toISOString();
  const completedAt = new Date().toISOString();
  const sweepSummary = {
    results: summary.results,
    totalScenarios: summary.results.length,
    passed: summary.results.filter((r) => r.passed).length,
    failed: summary.results.filter((r) => !r.passed && !r.error).length,
    errored: summary.results.filter((r) => !!r.error).length,
    durationMs: summary.results.reduce((s, r) => s + r.durationMs, 0),
    startedAt, completedAt,
  };
  fan.onSweepEnd(sweepSummary);

  await disconnectPrisma();
  process.exit(sweepSummary.passed === sweepSummary.totalScenarios ? 0 : 1);
}

// ----------------------------------------------------------------------------
// doctor — env diagnostics
// ----------------------------------------------------------------------------

async function cmdDoctor(): Promise<void> {
  process.stdout.write('Probe doctor\n');
  process.stdout.write('============\n\n');

  const config = buildProbeConfig();
  process.stdout.write(`baseUrl    : ${config.baseUrl}\n`);
  process.stdout.write(`creator    : ${config.creatorEmail}\n`);
  process.stdout.write(`judgeModel : ${config.judge.model}\n`);

  // DB
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    const result = await prisma.$queryRawUnsafe<{ ok: number }[]>('SELECT 1 as ok');
    await prisma.$disconnect();
    process.stdout.write(`DB         : OK (${result.length} row)\n`);
  } catch (err) {
    process.stdout.write(`DB         : FAIL — ${err instanceof Error ? err.message : String(err)}\n`);
  }

  // Plugins
  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);
  process.stdout.write(`Plugins    : ${getRegistry().list().length}\n`);
  for (const p of getRegistry().list()) {
    process.stdout.write(`  - ${p.name}@${p.version ?? '0.0.0'}  caps: [${p.capabilities.join(', ')}]\n`);
  }

  // Scenarios
  const scenarios = loadScenarios({});
  process.stdout.write(`Scenarios  : ${scenarios.length}\n`);

  // Capability coverage
  const cov = validateRequiresAreSatisfied(scenarios);
  if (cov.ok) process.stdout.write(`Coverage   : OK (all required capabilities provided)\n`);
  else {
    process.stdout.write(`Coverage   : MISSING\n`);
    for (const m of cov.missing) process.stdout.write(`  ! ${m.scenario} → ${m.capability}\n`);
  }

  await disconnectPrisma();
  process.exit(cov.ok ? 0 : 3);
}

// ----------------------------------------------------------------------------
// list
// ----------------------------------------------------------------------------

async function cmdList(target: string): Promise<void> {
  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);

  if (target === 'plugins') {
    for (const p of getRegistry().list()) process.stdout.write(`${p.name}\t${p.capabilities.join(',')}\n`);
  } else if (target === 'capabilities') {
    const caps = new Set<string>();
    for (const p of getRegistry().list()) p.capabilities.forEach((c) => caps.add(c));
    [...caps].sort().forEach((c) => process.stdout.write(`${c}\n`));
  } else if (target === 'scenarios') {
    for (const s of loadScenarios({})) {
      process.stdout.write(`${s.relPath}\t${s.scenario.name}\t[${(s.scenario.tags ?? []).join(',')}]\n`);
    }
  } else {
    process.stderr.write(`Unknown list target: ${target} (try plugins / capabilities / scenarios)\n`);
    process.exit(2);
  }
}

// ----------------------------------------------------------------------------
// dry-run — print plan only
// ----------------------------------------------------------------------------

async function cmdDryRun(positional: string[]): Promise<void> {
  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);
  const scenarios = loadScenarios({ filter: positional[0] });
  for (const { scenario, relPath } of scenarios) {
    process.stdout.write(`\n# ${scenario.name}  (${relPath})\n`);
    process.stdout.write(`  requires: ${(scenario.requires ?? []).join(', ') || '(none)'}\n`);
    for (const setup of scenario.setup ?? []) {
      process.stdout.write(`  setup: ${setup.plugin}/${setup.type}\n`);
    }
    scenario.steps.forEach((step, i) => {
      const target = step.act
        ? `act ${step.act.plugin}/${step.act.driver}`
        : step.inspect
          ? `inspect ${step.inspect.plugin}/${step.inspect.inspector}`
          : 'assert-only';
      process.stdout.write(`  step ${i + 1}: ${target}  (${step.assert?.length ?? 0} asserts)\n`);
    });
  }
}

// ----------------------------------------------------------------------------
// Stubs (fuzz / replay / report / generate) — minimal scaffolds
// ----------------------------------------------------------------------------

async function cmdFuzz(positional: string[]): Promise<void> {
  const target = positional[0];
  const variations = Number(getArg('variations') || 5);
  const repeatMode = hasFlag('repeat');
  const healOnFail = hasFlag('heal');
  const applyHeal = hasFlag('apply');
  if (!target) {
    process.stderr.write('usage: probe fuzz <scenario> [--variations=N] [--repeat] [--heal [--apply]]\n');
    process.stderr.write('  default: LLM rewrites the scenario into N boundary-value variants\n');
    process.stderr.write('  --repeat: re-run the same scenario N times (variance / flakiness check)\n');
    process.stderr.write('  --heal:   for each fail, run healer to produce patch proposals\n');
    process.stderr.write('  --apply:  with --heal, apply the patches and re-run the failing variants\n');
    process.exit(2);
  }
  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);
  const scenarios = loadScenarios({ filter: target });
  if (scenarios.length === 0) { process.stderr.write('no matching scenario\n'); process.exit(1); }
  const source = scenarios[0];
  const config = buildProbeConfig();

  // ---- Repeat mode: legacy behavior preserved for variance / flakiness work.
  if (repeatMode) {
    process.stdout.write(`fuzz --repeat: ${variations} runs of ${source.scenario.name}\n`);
    let pass = 0;
    for (let i = 0; i < variations; i++) {
      const r = await runScenario(source.scenario, config);
      if (r.passed) pass++;
      process.stdout.write(`  run ${i + 1}: ${r.passed ? 'PASS' : 'FAIL'} (${r.weightedScore.toFixed(2)})\n`);
    }
    process.stdout.write(`pass-rate: ${pass}/${variations} (${(pass / variations * 100).toFixed(0)}%)\n`);
    await disconnectPrisma();
    return;
  }

  // ---- Default: LLM-driven boundary fuzz.
  const { readFileSync } = await import('fs');
  const sourceYaml = readFileSync(source.filePath, 'utf-8');

  process.stdout.write(`fuzz: asking ${config.judge.model} for ${variations} variants of ${source.relPath}…\n`);
  const { fuzzScenario } = await import('./agent/fuzzer');
  const variants = await fuzzScenario({
    source: { relPath: source.relPath, yaml: sourceYaml },
    variations,
    judge: config.judge,
  });

  const valid = variants.filter((v) => !!v.scenario);
  const invalid = variants.filter((v) => !v.scenario);

  process.stdout.write(`fuzz: got ${variants.length} variant(s) — ${valid.length} schema-valid, ${invalid.length} rejected\n`);
  for (const inv of invalid) {
    process.stdout.write(`  ⏭ rejected ${inv.label}: ${(inv.schemaIssues ?? []).slice(0, 2).join('; ')}\n`);
  }

  if (valid.length === 0) {
    process.stderr.write('fuzz: no valid variants — LLM output likely malformed. Try --judge-model=<other> or re-run.\n');
    await disconnectPrisma();
    process.exit(1);
  }

  process.stdout.write(`\n━━ Fuzz run (${valid.length} valid variant(s)) ━━\n`);
  let pass = 0;
  let fail = 0;
  // Keep the failing run-results so we can hand them to healer afterwards.
  const failedRuns: { variant: typeof valid[number]; result: Awaited<ReturnType<typeof runScenario>> }[] = [];
  for (const v of valid) {
    const r = await runScenario(v.scenario!, config);
    const tag = r.passed ? '✅ PASS' : '❌ FAIL';
    if (r.passed) pass++; else { fail++; failedRuns.push({ variant: v, result: r }); }
    process.stdout.write(`  ${tag} ${v.label}\n`);
    if (!r.passed) {
      process.stdout.write(`        rationale: ${v.rationale}\n`);
      const failedAssert = r.steps.find((s) => !s.passed && !s.skipped)?.assertions.find((a) => !a.passed);
      if (failedAssert) {
        process.stdout.write(`        failed:    ${failedAssert.label}\n`);
        if (failedAssert.message) process.stdout.write(`        why:       ${failedAssert.message}\n`);
      }
    }
  }
  process.stdout.write(`\nfuzz summary: pass=${pass} fail=${fail} valid=${valid.length} rejected=${invalid.length}\n`);

  // ---- --heal: dispatch each failure to the healer agent.
  if (healOnFail && failedRuns.length > 0) {
    process.stdout.write(`\n━━ Healer dispatch (${failedRuns.length} failure(s))${applyHeal ? ' · auto-apply ON' : ''} ━━\n`);
    const { buildHealProposal, applyPatch } = await import('./agent/healer');
    const repoRoot = process.cwd();
    type ToReverify = { variant: typeof valid[number] };
    const toReverify: ToReverify[] = [];

    for (const { variant, result } of failedRuns) {
      process.stdout.write(`\n## 🔬 ${variant.label}\n`);
      try {
        const proposal = await buildHealProposal(result, config.judge, repoRoot);
        process.stdout.write(`severity: ${proposal.investigation.severity} · confidence: ${proposal.confidence}\n`);
        if (proposal.patches.length === 0) {
          process.stdout.write('(LLM declined to propose a patch — likely a *real* bug worth manual investigation.)\n');
          continue;
        }
        process.stdout.write(`patches (${proposal.patches.length}):\n`);
        let appliedAny = false;
        for (const patch of proposal.patches) {
          process.stdout.write(`  • ${patch.file} — ${patch.rationale}\n`);
          if (applyHeal) {
            const ar = applyPatch(patch, repoRoot);
            if (ar.status === 'applied') {
              process.stdout.write(`    ✅ applied\n`);
              appliedAny = true;
            } else {
              process.stdout.write(`    ⏭ skipped (${ar.reason ?? 'unknown'})\n`);
            }
          }
        }
        if (applyHeal && appliedAny) toReverify.push({ variant });
      } catch (err) {
        process.stdout.write(`(heal call failed: ${err instanceof Error ? err.message : String(err)})\n`);
      }
    }

    // ---- Re-run the variants we patched, so the operator sees pass/fail confirmation.
    if (applyHeal && toReverify.length > 0) {
      process.stdout.write(`\n━━ Re-run after apply (${toReverify.length} variant(s)) ━━\n`);
      let stillFailing = 0;
      for (const { variant } of toReverify) {
        const re = await runScenario(variant.scenario!, config);
        const tag = re.passed ? '✅ PASS' : '❌ STILL FAIL';
        process.stdout.write(`  ${tag} ${variant.label} (${re.passedAssertions}/${re.totalAssertions})\n`);
        if (!re.passed) stillFailing++;
      }
      process.stdout.write(`\n${stillFailing === 0 ? '🎉 all healed' : `${stillFailing} still failing — manual review needed`}\n`);
    } else if (applyHeal) {
      process.stdout.write(`\n(no patches applied — nothing to re-verify)\n`);
    }
  } else {
    process.stdout.write(
      fail > 0
        ? `🔬 ${fail} variant(s) failed — re-run with --heal to dispatch to the healer agent.\n`
        : `(no fails — either input validation is solid, or the LLM picked tame variants. Try --variations=10.)\n`,
    );
  }

  await disconnectPrisma();
  process.exit(fail > 0 ? 1 : 0);
}

async function cmdReplay(positional: string[]): Promise<void> {
  const { readFileSync, readdirSync, existsSync } = await import('fs');
  const resultsRoot = join(process.cwd(), 'test-workers', 'probe', 'results');
  const target = positional[0];

  // No id → pick the most recent run.
  let runId: string;
  if (target) {
    runId = target;
  } else {
    if (!existsSync(resultsRoot)) {
      process.stderr.write(`replay: no results directory at ${resultsRoot}\n`);
      process.exit(1);
    }
    // Pick the most recent dir that actually has a sweep.json — empty
    // result dirs created by aborted runs would otherwise win.
    const ids = readdirSync(resultsRoot)
      .filter((d) => !d.startsWith('.') && existsSync(join(resultsRoot, d, 'sweep.json')))
      .sort();
    if (ids.length === 0) {
      process.stderr.write('replay: no past runs with sweep.json found\n');
      process.exit(1);
    }
    runId = ids[ids.length - 1];
    process.stdout.write(`replay: no run-id given → using latest (${runId})\n`);
  }

  const sweepFile = join(resultsRoot, runId, 'sweep.json');
  if (!existsSync(sweepFile)) {
    process.stderr.write(`replay: sweep.json missing at ${sweepFile}\n`);
    process.exit(1);
  }
  const stored = JSON.parse(readFileSync(sweepFile, 'utf-8')) as {
    manifest?: import('./reporter').JsonReporterManifest;
    results?: { scenario: { name: string } }[];
  };

  if (!stored.manifest?.relPaths || stored.manifest.relPaths.length === 0) {
    process.stderr.write(
      `replay: sweep.json has no manifest — this run predates replay support.\n` +
      `(Run a fresh sweep to make a replayable artifact.)\n`,
    );
    process.exit(1);
  }

  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);

  // Use exact relPaths as the filter — comma-separated OR semantics already
  // works in matchesFilter.
  const allScenarios = loadScenarios({
    dirs: userConfig.scenarioDir ? [resolvePath(userConfig.scenarioDir)] : undefined,
  });
  const wanted = new Set(stored.manifest.relPaths);
  const scenarios = allScenarios.filter((s) => wanted.has(s.relPath));

  const missing = [...wanted].filter((p) => !scenarios.some((s) => s.relPath === p));
  if (missing.length > 0) {
    process.stderr.write(
      `replay: ${missing.length} scenario(s) from the manifest no longer exist:\n` +
      missing.map((m) => `  - ${m}`).join('\n') + '\n',
    );
  }

  if (scenarios.length === 0) {
    process.stderr.write('replay: nothing left to run after manifest resolution\n');
    process.exit(1);
  }

  const config = buildProbeConfig();
  if (stored.manifest.concurrency !== undefined) config.concurrency = stored.manifest.concurrency;

  process.stdout.write(`replay ${runId}: ${scenarios.length} scenario(s)${stored.manifest.filter ? ` filter=${stored.manifest.filter}` : ''}\n`);

  // Same wiring as cmdSweepOrRun — manifest captures *this* run too.
  const replayManifest: import('./reporter').JsonReporterManifest = {
    relPaths: scenarios.map((s) => s.relPath),
    filter: stored.manifest.filter,
    tags: stored.manifest.tags,
    concurrency: config.concurrency,
  };
  const { reporters } = await buildReporters(config, replayManifest);
  const fan = fanOut(reporters);

  const reporterPlugin: ProbePlugin = {
    name: '__probe_reporter',
    capabilities: ['__internal'],
    onScenarioStart: (_ctx, scenario) => fan.onScenarioStart(scenario),
    onScenarioEnd: (_ctx, result) => fan.onScenarioEnd(result),
  };
  await getRegistry().register([reporterPlugin]);

  const summary = await sweep(scenarios, config, [] as never);

  const startedAt = new Date(summary.results[0]?.startedAt ?? Date.now()).toISOString();
  const completedAt = new Date().toISOString();
  const sweepSummary = {
    results: summary.results,
    totalScenarios: summary.results.length,
    passed: summary.results.filter((r) => r.passed).length,
    failed: summary.results.filter((r) => !r.passed && !r.error).length,
    errored: summary.results.filter((r) => !!r.error).length,
    durationMs: summary.results.reduce((s, r) => s + r.durationMs, 0),
    startedAt, completedAt,
  };
  fan.onSweepEnd(sweepSummary);

  await disconnectPrisma();
  process.exit(sweepSummary.passed === sweepSummary.totalScenarios ? 0 : 1);
}

// ----------------------------------------------------------------------------
// heal — sweep + per-failure LLM healer (fix proposals for the operator)
// ----------------------------------------------------------------------------

async function cmdHeal(positional: string[]): Promise<void> {
  const config = buildProbeConfig();
  if (positional[0]) config.filter = positional[0];
  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);

  const scenarios = loadScenarios({
    dirs: userConfig.scenarioDir ? [resolvePath(userConfig.scenarioDir)] : undefined,
    filter: config.filter,
    tags: config.tags,
  });
  if (scenarios.length === 0) {
    process.stderr.write('heal: no scenarios matched\n');
    process.exit(1);
  }

  process.stdout.write(`heal: running ${scenarios.length} scenario(s) → diagnosing failures…\n\n`);
  const { sweep } = await import('./runner');
  const summary = await sweep(scenarios, config, [] as never);

  const failures = summary.results.filter((r) => !r.passed);
  if (failures.length === 0) {
    process.stdout.write('✅ All scenarios passed — nothing to heal.\n');
    await disconnectPrisma();
    process.exit(0);
  }

  const { buildHealProposal, applyPatch } = await import('./agent/healer');
  const repoRoot = process.cwd();
  const apply = hasFlag('apply');

  process.stdout.write(`\n━━ Heal proposals (${failures.length} failure(s))${apply ? ' · auto-apply ON' : ''} ━━\n`);

  type AppliedTarget = { scenario: import('./types').Scenario; failureId: string };
  const appliedTargets: AppliedTarget[] = [];

  for (const result of failures) {
    process.stdout.write(`\n## ❌ ${result.scenario.name}\n`);
    try {
      const proposal = await buildHealProposal(result, config.judge, repoRoot);
      process.stdout.write(`severity: ${proposal.investigation.severity} · confidence: ${proposal.confidence}\n\n`);
      process.stdout.write(`### Hypotheses\n`);
      for (const h of proposal.investigation.hypotheses) process.stdout.write(`- ${h}\n`);
      if (proposal.patches.length === 0) {
        process.stdout.write(`\n### Patches\n(LLM declined — see suspect areas in the markdown finding for manual investigation)\n`);
      } else {
        process.stdout.write(`\n### Patch proposals (${proposal.patches.length})\n`);
        for (const patch of proposal.patches) {
          process.stdout.write(`\n**${patch.file}** — ${patch.rationale}\n\n`);
          process.stdout.write('```\n' + patch.diffOrSnippet + '\n```\n');
          if (apply) {
            const ar = applyPatch(patch, repoRoot);
            if (ar.status === 'applied') {
              process.stdout.write(`  ✅ applied to ${ar.file}\n`);
            } else {
              process.stdout.write(`  ⏭ skipped (${ar.reason ?? 'unknown'})\n`);
            }
          }
        }
        if (apply && proposal.patches.some((p) => !!p.oldString)) {
          appliedTargets.push({ scenario: result.scenario, failureId: result.scenario.name });
        }
      }
      process.stdout.write(`\n### Verify\n\`${proposal.verifyCommand}\`\n`);
    } catch (err) {
      process.stdout.write(`heal failed: ${err instanceof Error ? err.message : String(err)}\n`);
    }
  }

  // Auto re-run scenarios we touched, so the operator sees pass/fail confirmation.
  let exitCode = failures.length > 0 ? 1 : 0;
  if (apply && appliedTargets.length > 0) {
    process.stdout.write(`\n━━ Re-run after apply (${appliedTargets.length} scenario(s)) ━━\n`);
    const { runScenario } = await import('./runner');
    let stillFailing = 0;
    for (const target of appliedTargets) {
      const re = await runScenario(target.scenario, config);
      const tag = re.passed ? '✅ PASS' : '❌ STILL FAIL';
      process.stdout.write(`  ${tag}  ${target.scenario.name}  (${re.passedAssertions}/${re.totalAssertions})\n`);
      if (!re.passed) stillFailing++;
    }
    exitCode = stillFailing > 0 ? 1 : 0;
    process.stdout.write(`\n${stillFailing === 0 ? '🎉 all healed' : `${stillFailing} still failing — manual review needed`}\n`);
  } else if (apply) {
    process.stdout.write(`\n(no patches applied — nothing to re-verify)\n`);
  }

  await disconnectPrisma();
  process.exit(exitCode);
}

async function cmdExplain(positional: string[]): Promise<void> {
  const { readFileSync, readdirSync, existsSync, writeFileSync } = await import('fs');
  const resultsRoot = join(process.cwd(), 'test-workers', 'probe', 'results');
  const target = positional[0];

  let runId: string;
  if (target) {
    runId = target;
  } else {
    if (!existsSync(resultsRoot)) {
      process.stderr.write(`explain: no results directory at ${resultsRoot}\n`);
      process.exit(1);
    }
    const ids = readdirSync(resultsRoot)
      .filter((d) => !d.startsWith('.') && existsSync(join(resultsRoot, d, 'sweep.json')))
      .sort();
    if (ids.length === 0) {
      process.stderr.write('explain: no past runs with sweep.json found\n');
      process.exit(1);
    }
    runId = ids[ids.length - 1];
    process.stdout.write(`explain: no run-id given → using latest (${runId})\n\n`);
  }

  const sweepFile = join(resultsRoot, runId, 'sweep.json');
  if (!existsSync(sweepFile)) {
    process.stderr.write(`explain: sweep.json missing at ${sweepFile}\n`);
    process.exit(1);
  }
  const stored = JSON.parse(readFileSync(sweepFile, 'utf-8')) as {
    summary?: import('./types').SweepSummary;
    results?: import('./types').ScenarioRunResult[];
    manifest?: import('./reporter').JsonReporterManifest;
  };

  if (!stored.summary || !stored.results) {
    process.stderr.write(`explain: sweep.json missing summary/results sections\n`);
    process.exit(1);
  }

  const config = buildProbeConfig();
  const { explainSweep } = await import('./agent/explainer');
  const markdown = await explainSweep({
    summary: stored.summary,
    results: stored.results,
    judge: config.judge,
    filter: stored.manifest?.filter,
    tags: stored.manifest?.tags,
  });

  // Persist alongside the run for re-reading.
  const outFile = join(resultsRoot, runId, 'explain.md');
  writeFileSync(outFile, markdown + '\n');

  process.stdout.write(markdown + '\n\n');
  process.stdout.write(`(saved to ${outFile})\n`);
}

async function cmdReport(_positional: string[]): Promise<void> {
  process.stderr.write('report: results live under test-workers/probe/results/ — open the markdown there\n');
  process.exit(64);
}

async function cmdGenerate(positional: string[]): Promise<void> {
  const target = positional[0];
  if (target !== 'scenario') {
    process.stderr.write('usage: probe generate scenario --domain=<plugin> --intent="..." [--out=path] [--tags=p0,scope]\n');
    process.exit(2);
  }
  const domain = getArg('domain');
  const intent = getArg('intent');
  if (!domain || !intent) {
    process.stderr.write('--domain and --intent are required\n');
    process.exit(2);
  }
  const out = getArg('out');
  const tags = getArg('tags')?.split(',').map((t) => t.trim());

  const userConfig = await loadProbeConfig();
  await registerPlugins(userConfig);
  const config = buildProbeConfig();

  process.stdout.write(`generate: domain=${domain} judge=${config.judge.model}\n`);
  const { generateScenario } = await import('./agent/generator');
  const result = await generateScenario({ domain, intent, tags, judge: config.judge });

  if (!result.valid) {
    process.stderr.write(`\n⚠️  Generated YAML did NOT validate against ScenarioSchema:\n`);
    for (const issue of result.issues) process.stderr.write(`${issue}\n`);
    process.stderr.write(`\n--- raw output ---\n${result.yaml}\n`);
    process.exit(1);
  }

  if (out) {
    const { writeFileSync, mkdirSync } = await import('fs');
    const { dirname } = await import('path');
    const absOut = resolvePath(out);
    mkdirSync(dirname(absOut), { recursive: true });
    writeFileSync(absOut, result.yaml + '\n');
    process.stdout.write(`✅ wrote ${absOut}\n`);
  } else {
    process.stdout.write(`\n--- generated YAML ---\n${result.yaml}\n`);
    process.stdout.write(`\n💡 Tip: rerun with --out=<path> to save it.\n`);
  }
}

// ----------------------------------------------------------------------------
// Help
// ----------------------------------------------------------------------------

function printHelp(): void {
  process.stdout.write(`Probe — universal LLM-driven test framework

usage: probe <verb> [args]

verbs:
  run [pattern]         run a single scenario or filtered set
  sweep                 run the entire registered scenario set
  fuzz <scenario>       LLM-driven boundary-value fuzz (--heal [--apply] for self-heal)
  heal [pattern] [--apply]   sweep + per-failure LLM healer; --apply mutates files + re-runs
  replay [run-id]       re-run a stored sweep (default: latest run)
  explain [run-id]      LLM natural-language summary of a stored sweep
  report                (todo) re-render report from stored run
  doctor                diagnose env (DB / plugins / scenarios / coverage)
  dry-run [pattern]     print step plan, no calls
  list <plugins|capabilities|scenarios>
  generate scenario --domain=<plugin> --intent="..." [--out=path]    LLM-author a scenario

flags:
  --config=path         override probe.config.ts location
  --target=local|production
  --creator=email
  --judge-model=<id>    default: claude-opus-4-7
  --reporter=console,json,markdown
  --concurrency=N       default 1, max 8
  --grep "<pattern>"    same as positional in 'run'
  --tag p0,scope
  --bail                stop after first failure
  --verbose
  --baseline-run=<id>   inject prior run's captures so $baseline.X resolves (regression mode)
`);
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function getArg(prefix: string): string | undefined {
  const arg = process.argv.slice(2).find((a) => a.startsWith(`--${prefix}=`));
  return arg?.split('=').slice(1).join('=');
}

function hasFlag(flag: string): boolean {
  return process.argv.slice(2).includes(`--${flag}`);
}

function resolvePath(p: string): string {
  return isAbsolute(p) ? p : join(process.cwd(), p);
}

/**
 * Read `results/<runId>/sweep.json` and project each scenario's captures
 * into a `{ [scenario.name]: captures }` map. Used by `--baseline-run` so
 * `$baseline.X` references resolve against the prior run.
 */
async function loadBaselineCaptures(
  runId: string,
): Promise<Record<string, Record<string, unknown>>> {
  const { readFileSync, existsSync } = await import('fs');
  const sweepFile = join(process.cwd(), 'test-workers', 'probe', 'results', runId, 'sweep.json');
  if (!existsSync(sweepFile)) {
    process.stderr.write(`baseline: sweep.json missing at ${sweepFile}\n`);
    process.exit(1);
  }
  const stored = JSON.parse(readFileSync(sweepFile, 'utf-8')) as {
    results?: { scenario?: { name?: string }; captures?: Record<string, unknown> }[];
  };
  const out: Record<string, Record<string, unknown>> = {};
  for (const r of stored.results ?? []) {
    if (r.scenario?.name && r.captures) out[r.scenario.name] = r.captures;
  }
  return out;
}

async function loadProbeConfig(): Promise<ProbeUserConfig> {
  const explicit = getArg('config');
  const candidates = [
    explicit,
    'test-workers/probe.config.ts',
    'test-workers/probe.config.js',
    'probe.config.ts',
  ].filter(Boolean) as string[];
  for (const candidate of candidates) {
    const abs = resolvePath(candidate);
    if (existsSync(abs)) {
      const mod = await import(abs);
      const config: ProbeUserConfig = mod.default ?? mod;
      if (!config?.plugins) throw new Error(`probe.config at ${abs} must export { plugins: [...] }`);
      return config;
    }
  }
  throw new Error(`No probe.config.ts found (tried: ${candidates.join(', ')})`);
}

async function registerPlugins(userConfig: ProbeUserConfig): Promise<void> {
  resetRegistry();
  await getRegistry().register(userConfig.plugins);
}

async function buildReporters(
  config: ProbeConfig,
  manifest?: import('./reporter').JsonReporterManifest,
): Promise<{ reporters: import('./types').Reporter[]; outDir: string; runId: string }> {
  const out: import('./types').Reporter[] = [];
  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = join(process.cwd(), 'test-workers', 'probe', 'results', runId);
  mkdirSync(outDir, { recursive: true });

  for (const name of config.reporters) {
    if (name === 'console') out.push(consoleReporter());
    else if (name === 'json') out.push(jsonReporter(outDir, manifest));
    else if (name === 'markdown') out.push(markdownReporter(outDir, {
      useLlmInvestigator: hasFlag('investigate'),
      judge: config.judge,
    }));
    else logger.warn(`Unknown reporter: ${name} (skipped)`);
  }
  if (out.length === 0) out.push(consoleReporter());
  return { reporters: out, outDir, runId };
}

main().catch((err) => {
  logger.error('probe CLI failed', { error: err instanceof Error ? err.stack : String(err) });
  process.exit(1);
});
