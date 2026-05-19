// LLM DD 노트 생성 — PRD v3 V3-2
// 매물 데이터 → 강점·약점 분석(thesis/market/product/team/risks + 추천).
import type { Deal } from '@prisma/client';
import { fmtShortWon } from '@/lib/formatters';
import { generateStructured, type GenerateResult } from './generate';

export interface DdNoteContent {
  thesis: string;
  market: string;
  product: string;
  team: string;
  risks: string;
  recommendation: 'INVEST' | 'PASS' | 'MORE_DATA';
}

const DD_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    thesis: { type: 'string', description: 'GP thesis와의 정합성 분석 (2~3문장)' },
    market: { type: 'string', description: '시장 규모·성장성·경쟁 구도 (2~3문장)' },
    product: { type: 'string', description: '제품·기술·트랙션 평가 (2~3문장)' },
    team: { type: 'string', description: '창업가·팀 역량 평가 (2~3문장)' },
    risks: { type: 'string', description: '핵심 리스크와 검증 질문 (2~3문장)' },
    recommendation: { type: 'string', enum: ['INVEST', 'PASS', 'MORE_DATA'] },
  },
  required: ['thesis', 'market', 'product', 'team', 'risks', 'recommendation'],
  additionalProperties: false,
};

const SYSTEM = `당신은 한국 마이크로 벤처투자 GP(전문개인투자자)의 투자심사 보조 AI다.
AI 1인 창업자 매물을 GP의 thesis 관점에서 냉정하게 분석한다.
- 각 항목은 2~3문장의 한국어로, 데이터 근거를 들어 구체적으로 작성한다.
- 과장 없이 강점과 약점을 균형 있게 짚는다.
- recommendation 은 데이터가 충분하고 정합성이 높으면 INVEST, 부적합하면 PASS, 추가 검증이 필요하면 MORE_DATA.
- 최종 투자 결정은 GP가 한다. 너는 screening 보조 분석만 제공한다.`;

function buildPrompt(deal: Deal, gpName: string, gpThesis: string | null): string {
  return [
    `## GP`,
    `이름: ${gpName} GP`,
    `Thesis: ${gpThesis ?? '(미입력)'}`,
    ``,
    `## 매물`,
    `회사명: ${deal.companyName}`,
    `한 줄 소개: ${deal.oneLiner}`,
    `도메인: ${deal.domain}`,
    `단계(Case): ${deal.caseType}`,
    `라운드: ${deal.roundType}`,
    `목표 사이즈: ${deal.roundSize ? fmtShortWon(deal.roundSize) : '미정'}`,
    `밸류에이션: ${deal.valuation ? fmtShortWon(deal.valuation) : '미정'}`,
    `MRR: ${deal.mrrKrw ? fmtShortWon(deal.mrrKrw) : '미공개'}`,
    `ARR: ${deal.arrKrw ? fmtShortWon(deal.arrKrw) : '미공개'}`,
    `30일 성장률: ${deal.mrrGrowth30d != null ? `${deal.mrrGrowth30d}%` : '미공개'}`,
    `유료 사용자: ${deal.paidUsers ?? '미공개'}`,
    `익명 요약: ${deal.blurb}`,
    ``,
    `위 매물에 대한 DD 노트를 JSON 으로 작성하라.`,
  ].join('\n');
}

// API 미설정·장애 시 사용할 결정적 mock — 매물 데이터 기반.
function buildMock(deal: Deal, gpName: string): DdNoteContent {
  const hasRevenue = !!deal.mrrKrw && deal.mrrKrw > BigInt(0);
  const mrrLabel = deal.mrrKrw ? fmtShortWon(deal.mrrKrw) : '미공개';
  return {
    thesis: `${gpName} GP의 thesis와 ${deal.domain} 도메인의 정합성을 검토해야 한다. ${deal.caseType} 단계 매물로, thesis fit 판단을 위해 GP의 도메인 우선순위와 대조가 필요하다.`,
    market: `${deal.domain} 시장은 AI 1인 SaaS 트렌드의 수혜 영역이다. 경쟁 강도와 TAM 추정 자료가 데이터룸에 보강되면 시장 매력도를 정량 평가할 수 있다.`,
    product: hasRevenue
      ? `MRR ${mrrLabel} 로 유료 검증이 진행된 제품이다. 1분 데모와 트랙션 추이를 통해 PMF 신호를 추가 확인할 수 있다.`
      : `아직 매출 데이터가 공개되지 않았다. 1분 데모와 초기 사용자 지표로 제품 완성도를 확인해야 한다.`,
    team: `${deal.companyName} 창업가의 도메인 경험과 실행 이력 검증이 필요하다. 단일 창구 GP 체제이므로 창업가-GP 협업 적합성도 함께 본다.`,
    risks: `${deal.caseType} 단계 특유의 리스크(법인·트랙션·자본금)를 점검해야 한다. 핵심 검증 질문: 현재 성장률의 지속 가능성과 경쟁 우위의 방어력은?`,
    recommendation: hasRevenue ? 'MORE_DATA' : 'MORE_DATA',
  };
}

export async function generateDdNoteContent(
  deal: Deal,
  gp: { name: string; gpThesis: string | null },
): Promise<GenerateResult<DdNoteContent>> {
  return generateStructured<DdNoteContent>({
    feature: 'dd_note',
    system: SYSTEM,
    prompt: buildPrompt(deal, gp.name, gp.gpThesis),
    schema: DD_SCHEMA,
    mock: buildMock(deal, gp.name),
    ref: { type: 'deal', id: deal.id },
  });
}
