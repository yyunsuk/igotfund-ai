// LLM 호출 감사 로그 — PRD v3 V3-1
// 모든 AI 호출(성공·실패·mock)을 LlmCall 테이블에 기록한다.
import { prisma } from '@/lib/prisma';

export interface LlmCallRecord {
  feature: string;
  model: string;
  status: 'ok' | 'error' | 'mock';
  input: string;
  output: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  error?: string;
  ref?: { type: string; id: string };
}

/** 감사 기록 — 기록 자체가 실패해도 AI 기능은 계속 동작해야 하므로 예외를 삼킨다. */
export async function recordLlmCall(r: LlmCallRecord): Promise<void> {
  try {
    await prisma.llmCall.create({
      data: {
        feature: r.feature,
        model: r.model,
        status: r.status,
        inputChars: r.input.length,
        outputChars: r.output.length,
        inputTokens: r.inputTokens ?? null,
        outputTokens: r.outputTokens ?? null,
        latencyMs: r.latencyMs,
        error: r.error ?? null,
        refType: r.ref?.type ?? null,
        refId: r.ref?.id ?? null,
      },
    });
  } catch {
    // 감사 실패는 무시 — AI 기능 자체는 계속 동작.
  }
}
