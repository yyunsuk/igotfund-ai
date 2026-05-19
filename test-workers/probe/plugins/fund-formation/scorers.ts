/**
 * fund-formation scorers — currently none (deterministic assertions are sufficient).
 * Adding a scorer here would let scenarios use `assert: [{ type: scorer, scorer: 'foo' }]`.
 */
import type { Scorer } from '../../core/types';

export const scorers: Record<string, Scorer> = {};
