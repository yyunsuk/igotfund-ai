import { GPScenario } from '@prisma/client';
import type { GpFundHistory, GpReview } from './types';

const MOCK_LP_NAMES = [
  ['김재현', '김'],
  ['박서연', '박'],
  ['이도윤', '이'],
  ['정유진', '정'],
  ['최민수', '최'],
  ['조하늘', '조'],
] as const;

const REVIEW_TEMPLATES_HIGH = [
  '분기 리포트가 진짜 detail해요. 매물 1개씩 thesis fit 코멘트까지 달아주는 GP는 처음.',
  '약정 후에도 계속 LP 미팅 invitation. 신뢰감이 다릅니다.',
  '도메인 리서치 노트가 무료 컨설팅 수준. 내 펀드 외 영역까지 배워요.',
  '응답 속도 진심 빠름. 24시간 안에 답변 오는 GP는 흔치 않아요.',
];
const REVIEW_TEMPLATES_MID = [
  '괜찮은 thesis. 분배는 아직이라 평가하기 이름.',
  '매물 큐레이션은 좋은데 분기 보고가 조금 늦는 편.',
  'AUM 관리 안정적. 혁신적이진 않지만 신뢰감 있음.',
];
const REVIEW_TEMPLATES_LOW = [
  '분기 보고 한 번 빠진 적 있어 마이너스. 그 외엔 양호.',
  '매물 thesis fit이 들쭉날쭉. 도메인 좀 더 좁히면 좋겠음.',
];

export function generateMockReviews(
  gpId: string,
  npsBase: number,
  history: GpFundHistory[],
): GpReview[] {
  if (history.length === 0) return [];
  const seed = gpId.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  const count = Math.min(4, Math.max(1, history.length + 1));
  const out: GpReview[] = [];
  for (let i = 0; i < count; i++) {
    const lpIdx = (seed + i * 7) % MOCK_LP_NAMES.length;
    const lpName = MOCK_LP_NAMES[lpIdx][0];
    const lpInitial = MOCK_LP_NAMES[lpIdx][1];
    const fund = history[i % history.length];
    const variation = ((seed + i * 11) % 20) - 10;
    const rating = Math.max(2, Math.min(5, Math.round((npsBase + variation) / 20)));
    const pool =
      rating >= 5
        ? REVIEW_TEMPLATES_HIGH
        : rating >= 4
          ? REVIEW_TEMPLATES_MID
          : REVIEW_TEMPLATES_LOW;
    out.push({
      id: `rev_${gpId.slice(-4)}_${i}`,
      lpName,
      lpInitial,
      rating,
      fundName: fund.name,
      text: pool[(seed + i) % pool.length],
      daysAgo: 5 + ((seed + i * 17) % 90),
    });
  }
  return out;
}

const SCENARIO_THESIS_EXTENSION: Record<GPScenario, string> = {
  S1_ETF_MANAGER:
    '심사역 트랙 8년+ 동안 200건 이상 deal sourcing. 쉽게 흥분하지 않고 데이터로 판단합니다. 분기 8~12개 분산투자, 단위 체크 ₩2~5억 권장.',
  S2_THEME_FUND:
    '도메인 컨퍼런스 키노트 발표·포럼 운영으로 thesis 동조 LP 풀 확보. 분기 5~8개 집중투자, 단위 체크 ₩3~7억.',
  S3_SOLO_CAPITALIST:
    '전업 GP. 매주 deal screening 4~5건, 분기 10~15개 투자. 빠른 의사결정 + 가벼운 DD가 강점.',
  S4_CO_GP:
    'Co-GP 2~3인 역할 분담. tech/biz/operations 멀티 perspective DD. 분기 8~10개.',
  S5_ANCHOR_LP:
    'Anchor LP가 펀드의 30~50% 수권. 친밀 LP 5~10명만 모집하는 작은 펀드.',
  S6_FOUNDER_GP:
    '본인 EXIT 경험 기반. 창업가 페인을 직접 안다는 점이 강점. 후속 라운드 founder-friendly 협상.',
  S7_DOMAIN_EXPERT:
    '도메인 임상 경험·전문직 자격 보유. 동종 전문직 풀이 LP 베이스. 의료/법무/세무/연구 등.',
};

export function expandThesisMock(thesis: string, scenario: GPScenario | null): string {
  if (!scenario) return thesis;
  const extension = SCENARIO_THESIS_EXTENSION[scenario];
  if (!thesis) return extension;
  return `${thesis}\n\n${extension}`;
}
