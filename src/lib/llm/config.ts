// LLM 설정 — PRD v3 V3-1
// ANTHROPIC_API_KEY 미설정 시 모든 호출은 mock fallback 으로 동작한다.

export const LLM_MODEL = 'claude-opus-4-7';

/** API 키가 설정돼 실제 LLM 호출이 가능한가. 미설정이면 mock 경로. */
export const isLlmConfigured = !!process.env.ANTHROPIC_API_KEY;
