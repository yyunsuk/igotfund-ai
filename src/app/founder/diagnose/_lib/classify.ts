// Founder 진단 분류기 — 5개 질문 → Case A/B/C/Mature 판정

import { DealCase, GPScenario } from '@prisma/client';

export interface DiagnoseAnswers {
  hasRevenue: boolean;
  monthlyRevenueKrw: number; // 0이면 매출無
  hasCorp: boolean;
  hasMvp: boolean;
  hasTrackRecord: boolean;
  domain: string;
  neededFundingKrw: number;
}

export interface DiagnoseResult {
  case: DealCase;
  caseLabel: string;
  caseDescription: string;
  caseColor: string;
  reasoning: string[];
  recommendedScenarios: GPScenario[];
  recommendedRoundType: string; // "Pre-Seed" / "Seed" / "Pre-A" / "Series A"
  fitScore: number; // 0..100, conviction this is the right case
}

const CASE_META: Record<DealCase, {
  label: string;
  description: string;
  color: string;
  scenarios: GPScenario[];
}> = {
  A_REVENUE_NO_CORP: {
    label: 'Case A · 매출 有 + 法人 無',
    description:
      '매출이 있는 1인 창업가. 법인 없는 상태로 GP가 매출쉐어(RBI) 또는 SAFE 형태 투자.',
    color: 'var(--success)',
    scenarios: [
      'S2_THEME_FUND', // 도메인 thesis 기반
      'S3_SOLO_CAPITALIST',
      'S6_FOUNDER_GP', // founder-friendly
    ],
  },
  B_IDEA_TRACK: {
    label: 'Case B · 아이디어 + 트랙레코드',
    description: '실행 트랙 있는 베테랑 창업자의 새 아이디어. GP conviction이 가장 중요.',
    color: 'var(--gp-trust)',
    scenarios: [
      'S1_ETF_MANAGER', // 트랙 기반 평가
      'S6_FOUNDER_GP', // 창업 페인 이해
      'S5_ANCHOR_LP',
    ],
  },
  C_MVP_CORP: {
    label: 'Case C · MVP + 法人 + 자본금 낮음',
    description: 'MVP·법인 보유, 자본금 충원 필요. 가장 표준적인 Seed 라운드.',
    color: 'var(--primary)',
    scenarios: [
      'S1_ETF_MANAGER',
      'S2_THEME_FUND',
      'S3_SOLO_CAPITALIST',
    ],
  },
  MATURE: {
    label: 'Mature · 매출 + 法人 + 자본금 충분',
    description:
      'PMF 검증된 성장 단계. Seed 보다는 Pre-A / Series A 수준. AUM 큰 GP 또는 Anchor LP 대상.',
    color: 'var(--try-amber)',
    scenarios: [
      'S1_ETF_MANAGER',
      'S5_ANCHOR_LP',
      'S4_CO_GP',
    ],
  },
};

export function classifyFounder(a: DiagnoseAnswers): DiagnoseResult {
  const reasoning: string[] = [];
  let kase: DealCase;
  let fitScore = 70;

  // Mature: revenue + corp + (proxy: monthly > 5M)
  if (a.hasRevenue && a.hasCorp && a.monthlyRevenueKrw >= 5_000_000) {
    kase = 'MATURE';
    fitScore = 92;
    reasoning.push(`월매출 ₩${(a.monthlyRevenueKrw / 1_000_000).toFixed(1)}M + 법인 보유 → 성장 단계`);
    if (a.hasMvp) reasoning.push('MVP 보유 — 제품 검증 완료');
  }
  // Case A: revenue but no corp
  else if (a.hasRevenue && !a.hasCorp) {
    kase = 'A_REVENUE_NO_CORP';
    fitScore = 90;
    reasoning.push('매출 있으나 법인 없음 → RBI/SAFE 적합');
    reasoning.push('GP는 법인 설립 페이즈를 함께 진행 가능');
  }
  // Case B: idea + track, no corp, no MVP
  else if (!a.hasRevenue && !a.hasCorp && a.hasTrackRecord && !a.hasMvp) {
    kase = 'B_IDEA_TRACK';
    fitScore = 78;
    reasoning.push('아이디어 단계, 트랙레코드 보유 → GP conviction 매칭 필요');
  }
  // Case C: MVP + corp
  else if (a.hasMvp && a.hasCorp) {
    kase = 'C_MVP_CORP';
    fitScore = 85;
    reasoning.push('MVP + 법인 보유 → 표준 Seed 라운드 적합');
    if (a.hasTrackRecord) reasoning.push('트랙레코드 추가 → conviction +');
  }
  // Fallback heuristics
  else if (a.hasRevenue) {
    kase = 'A_REVENUE_NO_CORP';
    fitScore = 60;
    reasoning.push('매출 단서 → Case A 유사 패턴');
  } else if (a.hasMvp) {
    kase = 'C_MVP_CORP';
    fitScore = 55;
    reasoning.push('MVP 단서 → Case C 유사 패턴');
  } else {
    kase = 'B_IDEA_TRACK';
    fitScore = 45;
    reasoning.push('아이디어 단계로 분류 — 정보 추가 필요');
  }

  // Round type heuristic
  let recommendedRoundType: string;
  if (kase === 'MATURE') recommendedRoundType = a.neededFundingKrw >= 1_000_000_000 ? 'Series A' : 'Pre-A';
  else if (kase === 'A_REVENUE_NO_CORP') recommendedRoundType = 'Seed';
  else if (kase === 'C_MVP_CORP') recommendedRoundType = 'Seed';
  else recommendedRoundType = 'Pre-Seed';

  const meta = CASE_META[kase];

  return {
    case: kase,
    caseLabel: meta.label,
    caseDescription: meta.description,
    caseColor: meta.color,
    reasoning,
    recommendedScenarios: meta.scenarios,
    recommendedRoundType,
    fitScore,
  };
}

export const DOMAIN_OPTIONS = [
  'AI Agent',
  'B2B SaaS',
  'Vertical AI',
  'Cross-domain',
  'Solo SaaS',
  'Healthcare AI',
  'FinTech',
  'Creator Tool',
] as const;

export const FUNDING_PRESETS = [
  { value: 50_000_000, label: '₩5천만 (Pre-Seed)' },
  { value: 200_000_000, label: '₩2억 (Seed)' },
  { value: 500_000_000, label: '₩5억 (Pre-A)' },
  { value: 1_500_000_000, label: '₩15억 (Series A)' },
] as const;
