/**
 * Probe configuration for igotfund-ai-solo.
 *
 * Run:
 *   pnpm probe:doctor
 *   pnpm probe:run fund-formation/01-blind-pool-happy
 *   pnpm probe:sweep --concurrency=2
 */

import { defineConfig } from './probe/core';
import { fundFormationPlugin } from './probe/plugins/fund-formation';
import { kacPlugin } from './probe/plugins/kac';
import { founderDiagnosePlugin } from './probe/plugins/founder-diagnose';
import { financePlugin } from './probe/plugins/finance';
import { esignPlugin } from './probe/plugins/esign';
import { amlPlugin } from './probe/plugins/aml';
import { commitmentsPlugin } from './probe/plugins/commitments';

export default defineConfig({
  plugins: [
    fundFormationPlugin,
    kacPlugin,
    founderDiagnosePlugin,
    financePlugin,
    esignPlugin,
    amlPlugin,
    commitmentsPlugin,
  ],
  judge: {
    // 결정적 assertion 우선. LLM 판정이 필요한 시나리오가 생기면
    // 여기서 --judge-model 또는 PROBE_JUDGE_MODEL 로 override.
  },
  reporters: ['console', 'json'],
});
