/**
 * Robust JSON parser for LLM responses.
 * Handles: ```json``` code-block wrapper, truncated JSON, leading/trailing prose.
 *
 * (Mirrored from test-workers/cwt/agent/json-parser.ts to keep probe/core
 * dependency-free of cwt/. The two copies must stay in sync; if cwt/ is
 * eventually deleted, this becomes the SSoT.)
 */

export function parseLLMJson<T = Record<string, unknown>>(text: string): T | null {
  try {
    let cleaned = text;
    const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) cleaned = codeBlockMatch[1].trim();

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    let jsonStr = jsonMatch[0];
    const openBraces = (jsonStr.match(/\{/g) || []).length;
    const closeBraces = (jsonStr.match(/\}/g) || []).length;
    const openBrackets = (jsonStr.match(/\[/g) || []).length;
    const closeBrackets = (jsonStr.match(/\]/g) || []).length;

    if (openBraces > closeBraces || openBrackets > closeBrackets) {
      jsonStr = jsonStr.replace(/,\s*"[^"]*"?\s*$/, '').replace(/,\s*$/, '');
      for (let i = 0; i < openBrackets - closeBrackets; i++) jsonStr += ']';
      for (let i = 0; i < openBraces - closeBraces; i++) jsonStr += '}';
    }
    return JSON.parse(jsonStr) as T;
  } catch {
    return null;
  }
}
