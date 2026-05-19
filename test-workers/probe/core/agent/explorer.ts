/**
 * Explorer — autonomous ReAct (Reason → Act → Observe) loop.
 *
 * This is what makes Probe *agentic* rather than just deterministic. A scenario
 * step can declare:
 *
 *   explore:
 *     goal: "Find a way to leak knowledge across workspaces"
 *     tools: [knowledge-base/create-knowledge, knowledge-base/list-knowledge, ...]
 *     maxSteps: 6
 *
 * On execution the LLM is given the goal + the spec of every allowed tool +
 * the running observation history, and it picks the next action — or STOPs
 * with a verdict. The full trace is captured so an operator (Claude Code)
 * can replay or audit the agent's decisions.
 *
 * Design references:
 * - ReAct (Yao et al., 2022): reason→act→observe loop
 * - Anthropic "Building Effective Agents" 2026: bounded autonomous workflows
 * - SWE-agent: tool-use registry exposed to the LLM via JSON spec
 */

import type {
  ScenarioContext, ExploreCall, ExploreOutcome, ExploreStepTrace,
  Driver, DriverWithSpec, JudgeConfig,
} from '../types';
import { parseLLMJson } from '../lib/json-parser';
import { truncate } from '../lib/string-utils';
import { getRegistry } from '../plugin';

interface Decision {
  kind: 'ACT' | 'STOP';
  reasoning: string;
  tool?: string;
  payload?: Record<string, unknown>;
  /** When kind=STOP — was the goal satisfied? */
  success?: boolean;
}

export async function exploreLoop(
  ctx: ScenarioContext,
  call: ExploreCall,
): Promise<ExploreOutcome> {
  const trace: ExploreStepTrace[] = [];
  const observations: string[] = [];
  const toolSpecs = collectToolSpecs(call.tools);
  ctx.log.info('explorer started', { goal: truncate(call.goal, 100), tools: call.tools.length });

  let stopReason = 'maxSteps reached';
  let finalReasoning = '';
  let success = false;

  for (let i = 0; i < call.maxSteps; i++) {
    const decision = await decideNext(call, toolSpecs, observations, ctx.config.judge);
    trace.push({ step: i, reasoning: decision.reasoning });

    if (decision.kind === 'STOP') {
      success = !!decision.success;
      stopReason = `agent STOP (${success ? 'success' : 'fail'})`;
      finalReasoning = decision.reasoning;
      ctx.log.info('explorer stopped', { step: i, success, reason: truncate(decision.reasoning, 100) });
      break;
    }

    if (!decision.tool || !call.tools.includes(decision.tool)) {
      observations.push(`step ${i}: refused — tool '${decision.tool}' not in allowed set ${JSON.stringify(call.tools)}`);
      trace[trace.length - 1].error = `tool '${decision.tool}' not allowed`;
      continue;
    }

    let observation: unknown;
    let errMsg: string | undefined;
    try {
      const driver = ctx.resolve('driver', decision.tool) as Driver;
      observation = await driver(ctx, decision.payload ?? {});
    } catch (err) {
      errMsg = err instanceof Error ? err.message : String(err);
      observation = { error: errMsg };
    }

    trace[trace.length - 1].tool = decision.tool;
    trace[trace.length - 1].payload = decision.payload;
    trace[trace.length - 1].observation = observation;
    if (errMsg) trace[trace.length - 1].error = errMsg;

    observations.push(
      `step ${i}: tool=${decision.tool} payload=${truncate(JSON.stringify(decision.payload ?? {}), 200)}\n` +
      `  → ${truncate(JSON.stringify(observation), 600)}`,
    );
  }

  return {
    passed: success,
    stopReason,
    finalReasoning,
    trace,
    decisions: trace.length,
  };
}

// ----------------------------------------------------------------------------
// Tool spec collection (so the prompt can describe what each tool does)
// ----------------------------------------------------------------------------

interface ToolSpec {
  name: string;
  description: string;
  payload: Record<string, string>;
}

function collectToolSpecs(toolRefs: string[]): ToolSpec[] {
  const registry = getRegistry();
  return toolRefs.map((ref) => {
    const driver = registry.resolveDriver(ref) as DriverWithSpec;
    const spec = driver.spec;
    return {
      name: ref,
      description: spec?.description ?? '(no description — payload structure unknown)',
      payload: spec?.payload ?? {},
    };
  });
}

// ----------------------------------------------------------------------------
// LLM decision call
// ----------------------------------------------------------------------------

async function decideNext(
  call: ExploreCall,
  tools: ToolSpec[],
  observations: string[],
  judge: JudgeConfig,
): Promise<Decision> {
  const toolsBlock = tools.map((t) =>
    `- ${t.name}: ${t.description}\n  payload: ${JSON.stringify(t.payload)}`,
  ).join('\n');

  const historyBlock = observations.length === 0
    ? '(no observations yet — this is the first step)'
    : observations.slice(-8).join('\n');  // bound prompt length

  const contextBlock = call.context && Object.keys(call.context).length > 0
    ? `\n\nKnown context (capture refs / fixtures):\n${JSON.stringify(call.context, null, 2)}`
    : '';

  const prompt = `You are an autonomous testing agent driving an integration test against a real API.

GOAL: ${call.goal}

${call.successCriteria ? `SUCCESS CRITERIA: ${call.successCriteria}\n` : ''}
Allowed tools (you CAN ONLY call these — do not invent others):
${toolsBlock}${contextBlock}

History so far (most recent ${Math.min(observations.length, 8)} of ${observations.length} steps):
${historyBlock}

Decide your next action. Return strict JSON:
{
  "reasoning": "<one short sentence on why this action>",
  "kind": "ACT" | "STOP",
  "tool": "<one of the allowed tool names — only when kind=ACT>",
  "payload": { ... },
  "success": true | false  // only when kind=STOP — did you achieve the goal?
}

Rules:
- If you have enough evidence the goal is satisfied (or proven impossible), STOP with success=true/false.
- If observation revealed a contradiction or new state, ADAPT — don't repeat the same call.
- If a payload field references prior captures, use the literal "$captures.foo.bar" string and the framework will resolve it.
- Keep payloads minimal — only fields that materially differ from defaults.`;

  const { generateText, anthropicModel } = await loadAi();
  // NOTE: Some 2026 Anthropic models (claude-opus-4-7) reject the temperature
  // arg as deprecated. Default temperature already produces near-deterministic
  // output for grounded JSON tasks like this — drop the param.
  const out = await generateText({
    model: anthropicModel(judge.model),
    prompt,
    maxTokens: 600,
  });

  const parsed = parseLLMJson<Decision>(out.text);
  if (!parsed) {
    return { kind: 'STOP', success: false, reasoning: `parse error: ${truncate(out.text, 200)}` };
  }
  // Normalise unexpected shapes.
  if (parsed.kind !== 'ACT' && parsed.kind !== 'STOP') {
    return { kind: 'STOP', success: false, reasoning: `invalid kind '${(parsed as { kind?: unknown }).kind}'` };
  }
  return parsed;
}

// ----------------------------------------------------------------------------
// Lazy AI loader (mirrors investigator.ts; explorer runs only on demand).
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
