/**
 * Probe expression / serialization helpers shared by drivers + inspectors.
 */
import type { ScenarioContext } from './types';
import { resolveExpression } from './judge';

/**
 * `$captures.X` 표현을 string으로 안전 해소.
 * resolveExpression은 unknown을 반환하므로 driver/inspector는 직접 string-coerce
 * 해야 한다. 이 함수가 그 boilerplate를 한 곳에 가둔다.
 */
export function resolveString(ctx: ScenarioContext, raw: string): string {
  const v = resolveExpression(ctx, raw, raw);
  return typeof v === 'string' ? v : String(v);
}

/**
 * BigInt → number (probe runner의 JSON-serializer는 BigInt를 못 다룸).
 * null/undefined는 보존하여 "0 → null" 같은 정규화 의도를 검증할 수 있게 한다.
 */
export function bigIntToNum(b: bigint | null | undefined): number | null {
  if (b === null || b === undefined) return null;
  return Number(b);
}
