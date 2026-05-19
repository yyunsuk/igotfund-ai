// 구조화 LLM 생성 래퍼 — PRD v3 V3-1
// Claude Opus 4.7 + adaptive thinking + JSON Schema 구조화 출력 + prompt caching.
// API 미설정·장애 시 결정적 mock 으로 graceful fallback (기능은 계속 동작).
import Anthropic from '@anthropic-ai/sdk';
import { LLM_MODEL, isLlmConfigured } from './config';
import { recordLlmCall } from './audit';

export interface GenerateArgs<T> {
  /** 감사·라우팅용 기능 식별자 ('dd_note' 등) */
  feature: string;
  /** 안정적 system 프롬프트 — prompt caching 대상 */
  system: string;
  /** 가변 user 프롬프트 */
  prompt: string;
  /** 출력 JSON Schema (구조화 출력 제약) */
  schema: Record<string, unknown>;
  /** API 미설정·오류 시 사용할 결정적 mock */
  mock: T;
  ref?: { type: string; id: string };
  maxTokens?: number;
}

export interface GenerateResult<T> {
  data: T;
  source: 'llm' | 'mock';
}

export async function generateStructured<T>(args: GenerateArgs<T>): Promise<GenerateResult<T>> {
  const started = Date.now();

  // API 키 없음 → mock 경로 (dev·빌드 환경에서 항상 동작)
  if (!isLlmConfigured) {
    await recordLlmCall({
      feature: args.feature,
      model: 'mock',
      status: 'mock',
      input: args.prompt,
      output: JSON.stringify(args.mock),
      latencyMs: Date.now() - started,
      ref: args.ref,
    });
    return { data: args.mock, source: 'mock' };
  }

  try {
    const client = new Anthropic();
    const res = await client.messages.create({
      model: LLM_MODEL,
      max_tokens: args.maxTokens ?? 4000,
      thinking: { type: 'adaptive' },
      output_config: {
        effort: 'high',
        format: { type: 'json_schema', schema: args.schema },
      },
      // system 은 안정적 — prompt caching breakpoint
      system: [
        { type: 'text', text: args.system, cache_control: { type: 'ephemeral' } },
      ],
      messages: [{ role: 'user', content: args.prompt }],
    });

    const textBlock = res.content.find((b) => b.type === 'text');
    const raw = textBlock && textBlock.type === 'text' ? textBlock.text : '';
    const data = JSON.parse(raw) as T;

    await recordLlmCall({
      feature: args.feature,
      model: LLM_MODEL,
      status: 'ok',
      input: args.prompt,
      output: raw,
      inputTokens: res.usage.input_tokens,
      outputTokens: res.usage.output_tokens,
      latencyMs: Date.now() - started,
      ref: args.ref,
    });
    return { data, source: 'llm' };
  } catch (err) {
    // LLM 장애·파싱 실패 → mock fallback (기능은 계속 동작)
    await recordLlmCall({
      feature: args.feature,
      model: LLM_MODEL,
      status: 'error',
      input: args.prompt,
      output: '',
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
      ref: args.ref,
    });
    return { data: args.mock, source: 'mock' };
  }
}
