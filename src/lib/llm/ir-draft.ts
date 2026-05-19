// LLM 자동 IR draft 생성 — PRD v3 V3-3
// 창업가 분기 raw data → GP-facing IR draft 4축 (summary·highlights·risks·nextPlan).
import type { Deal } from '@prisma/client';
import { generateStructured, type GenerateResult } from './generate';

export interface IrDraftContent {
  summary: string;
  highlights: string;
  risks: string;
  nextPlan: string;
}

const IR_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: '한 단락 executive summary (LP가 가장 먼저 읽음)' },
    highlights: { type: 'string', description: '이번 분기 성과·트랙션 핵심 1~2 단락' },
    risks: { type: 'string', description: '리스크·도전 과제 1단락' },
    nextPlan: { type: 'string', description: '다음 분기 plan·필요 도움 1단락' },
  },
  required: ['summary', 'highlights', 'risks', 'nextPlan'],
  additionalProperties: false,
};

const SYSTEM = `당신은 한국 마이크로 벤처투자 GP의 분기 IR 작성 보조 AI다.
창업가가 제공한 raw data를 받아 LP-facing 분기 IR draft를 작성한다.
- 각 항목은 2~4문장의 한국어, 데이터를 인용하며 과장 없이 사실 기반.
- summary는 LP가 가장 먼저 읽는 한 단락 — 분기 핵심을 압축.
- highlights는 트랙션·매출·이벤트.
- risks는 도전·우려·헤지 계획.
- nextPlan은 다음 분기 plan과 GP·LP에게 요청할 도움.
- 이 draft는 GP가 검토·수정 후 LP에게 발송한다. 너는 보조만, 최종 결정은 GP.`;

interface IrInput {
  deal: Deal;
  founderName: string;
  quarter: string;
  mrrText: string;
  paidUsersText: string;
  highlight: string;
  comment: string;
}

function buildPrompt(i: IrInput): string {
  return [
    `## 매물 / 창업가`,
    `회사명: ${i.deal.companyName}`,
    `창업가: ${i.founderName}`,
    `한 줄 소개: ${i.deal.oneLiner}`,
    `도메인: ${i.deal.domain}`,
    ``,
    `## 분기 raw data — ${i.quarter}`,
    `MRR / ARR: ${i.mrrText || '미입력'}`,
    `유료 사용자 증감: ${i.paidUsersText || '미입력'}`,
    `이번 분기 하이라이트 (창업가 1줄): ${i.highlight || '미입력'}`,
    `GP에게 코멘트: ${i.comment || '미입력'}`,
    ``,
    `위 raw data를 LP-facing IR draft 4축(summary·highlights·risks·nextPlan)으로 작성하라.`,
  ].join('\n');
}

function buildMock(i: IrInput): IrDraftContent {
  const company = i.deal.companyName;
  const quarter = i.quarter;
  return {
    summary: `${quarter} ${company}는 ${i.deal.domain} 영역에서 ${i.mrrText ? `MRR ${i.mrrText} 수준의 매출 흐름과 함께` : '제품·시장 적합성 검증과 함께'} 분기를 마감했다. 단일 창구 GP를 통한 운영으로 창업가는 제품·고객에 집중했다.`,
    highlights: i.highlight
      ? `${i.highlight}. ${i.paidUsersText ? `유료 사용자 변동: ${i.paidUsersText}. ` : ''}분기 중 핵심 트랙션 신호로 GP가 추가 검증 중이다.`
      : `이번 분기 raw data가 부족해 트랙션 하이라이트는 GP가 추가 데이터 수집 후 보강한다.${i.paidUsersText ? ` 유료 사용자 변동: ${i.paidUsersText}.` : ''}`,
    risks: i.comment
      ? `창업가 코멘트: "${i.comment}". GP는 ${i.deal.caseType} 단계 매물의 통상적 리스크(트랙션 지속성·경쟁 강도)와 함께 본 코멘트의 신호를 함께 점검한다.`
      : `${i.deal.caseType} 단계 매물의 통상적 리스크(트랙션 지속성·경쟁 강도)를 GP가 다음 분기 동안 추가 검증한다.`,
    nextPlan: `다음 분기에는 ${i.deal.domain} 시장 검증을 가속하고, GP가 LP에게 분기 보고를 발송한다. 필요 시 GP가 LP 49명을 backstage로 응대해 창업가의 시간을 보호한다.`,
  };
}

export async function generateIrDraftContent(
  i: IrInput,
): Promise<GenerateResult<IrDraftContent>> {
  return generateStructured<IrDraftContent>({
    feature: 'ir_draft',
    system: SYSTEM,
    prompt: buildPrompt(i),
    schema: IR_SCHEMA,
    mock: buildMock(i),
    ref: { type: 'deal', id: i.deal.id },
    maxTokens: 4000,
  });
}
