/**
 * Founder 진단 — 5문항 분류기(classifyFounder) drivers.
 *
 * 순수 함수라서 DB seed가 없고, scenario는 입력 → Case 매핑이 PRD v0.3
 * 분류표대로 떨어지는지만 확인한다.
 */
import type { Driver } from '../../core/types';
import { classifyFounder, type DiagnoseAnswers } from '../../../../src/app/founder/diagnose/_lib/classify';

export const classify: Driver<{ answers: DiagnoseAnswers }> = async (_ctx, p) => {
  const result = classifyFounder(p.answers);
  // recommendedScenarios는 enum 배열이라 어차피 직렬화 OK
  return {
    case: result.case,
    caseLabel: result.caseLabel,
    fitScore: result.fitScore,
    recommendedRoundType: result.recommendedRoundType,
    reasoningCount: result.reasoning.length,
    scenarioCount: result.recommendedScenarios.length,
    firstScenario: result.recommendedScenarios[0] ?? null,
  };
};

export const drivers = {
  'classify-founder': classify,
};
