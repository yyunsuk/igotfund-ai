import { FundTrack } from '@prisma/client';

// PRD v3 V3-5 — 9-step 위저드
// 기존 7-step에서 정관·약정서·**보수약정서**·투자방침서 LLM 자동생성 step(④)과 e-서명 step(⑦)을 신규 분리.
// estimatedDays/manualFallback은 PRD wireframe W10 — 각 step 예상 소요·실패 시 대안 경로.
export const STEPS = [
  {
    n: 1,
    label: 'Track',
    desc: 'Blind / SPV / Hybrid',
    estimatedDays: '5분',
    manualFallback: '의사결정 보류 시 Blind Pool 추천 (전체 결성의 70%).',
  },
  {
    n: 2,
    label: 'Thesis',
    desc: '이름 · 도메인 · 명제',
    estimatedDays: '15~30분',
    manualFallback: '도메인은 GP 추천 5개 중 1개 또는 직접 입력 (수정 가능).',
  },
  {
    n: 3,
    label: 'Sizing',
    desc: '결성액 · 약정단위',
    estimatedDays: '10분',
    manualFallback: '기본값 (₩20억 / 4년 / RBI 1.5x) 그대로 진행 가능.',
  },
  {
    n: 4,
    label: 'Docs (AI)',
    desc: '정관·약정·보수·방침 4종',
    estimatedDays: '30초~2분 (LLM)',
    manualFallback: 'LLM 장애 시 결정적 mock template 자동 적용 (계속 진행 가능).',
  },
  {
    n: 5,
    label: 'Terms',
    desc: '약정서 미리보기',
    estimatedDays: '10~20분',
    manualFallback: 'Step 4 docs 그대로 진행. 법무 검토는 결성 후 동시 진행 가능.',
  },
  {
    n: 6,
    label: 'LP 모집 (3채널)',
    desc: '49인 실시간 + 청약권유 검수',
    estimatedDays: '1~5일',
    manualFallback: '자기 LP풀 부족 시 GP 매칭 + K-AC 외부 풀 자동 활성.',
  },
  {
    n: 7,
    label: 'e-서명',
    desc: 'GP·LP 모두싸인 일괄',
    estimatedDays: '1~3일',
    manualFallback: '모두싸인 prod 미설정 시 stub provider로 즉시 SIGNED 시뮬레이션.',
  },
  {
    n: 8,
    label: 'KVIC',
    desc: 'e-제출 패키지',
    estimatedDays: '3~5영업일 (수리)',
    manualFallback: 'e-나라도움 OAuth 장애 시 패키지 다운로드 → KVIC 담당자 수동 제출.',
  },
  {
    n: 9,
    label: '결성 완료',
    desc: '활성화 + 출자확인서 발급',
    estimatedDays: '즉시',
    manualFallback: '출자확인서·KVIC 제출은 결성 후 비동기로 진행. 펀드는 즉시 RAISING.',
  },
] as const;

export const TOTAL_STEPS = STEPS.length;

export const TRACKS: {
  key: FundTrack;
  label: string;
  weight: string;
  size: string;
  desc: string;
  recommended?: boolean;
}[] = [
  {
    key: 'A_BLIND_POOL',
    label: '◇ Blind Pool 70%',
    weight: '주력',
    size: '₩20~50억',
    desc: '도메인 + thesis 기반 8~15개 분산. 가장 안정적·정형화된 트랙.',
    recommended: true,
  },
  {
    key: 'B_PER_DEAL',
    label: '◈ Per-Deal SPV 20%',
    weight: '보조',
    size: '₩5~10억',
    desc: '특정 매물 1개 + 5~10명 SPV. Co-GP가 thesis 깊은 deal에 집중.',
  },
  {
    key: 'C_HYBRID',
    label: '▦ Hybrid 10%',
    weight: '실험',
    size: '₩15~30억',
    desc: '50% Blind + 50% SPV slot. 운영 복잡도 높지만 LP 자율도 ↑.',
  },
];

export const KVIC_ITEMS = [
  { key: 'articles', label: '정관 (조합 계약서) 첨부', desc: 'Step 4 LLM Docs에서 자동 생성됨' },
  { key: 'agreement', label: '투자 약정서 첨부', desc: 'Step 4 LLM Docs에서 자동 생성됨' },
  { key: 'feeAgreement', label: '보수약정서 첨부', desc: 'Step 4 LLM Docs — 관리보수 2% + 성과 20% / hurdle 8%' },
  { key: 'investmentPlan', label: '투자 방침서 첨부', desc: 'Step 4 LLM Docs에서 자동 생성됨' },
  { key: 'lpList', label: 'LP 명부 첨부', desc: 'Step 6 모집 결과' },
  { key: 'gpAuth', label: 'GP 권한 위임 서명', desc: 'Step 7 e-서명 완료 (모두싸인)' },
  { key: 'kacFiles', label: 'K-AC 인증 첨부 (선택)', desc: '모든 LP가 K-AC 보유 시 의무 완화' },
] as const;

// PRD v0.3 — LP 모집 3채널 (Step 6 라벨)
export const LP_RECRUIT_CHANNELS = [
  {
    key: 'self',
    label: '자기 LP 풀',
    hint: 'GP가 직접 보유한 LP 네트워크. 청약권유 SMS·이메일로 즉시 발송.',
  },
  {
    key: 'match',
    label: 'GP 매칭',
    hint: '플랫폼이 thesis embedding으로 추천한 외부 K-AC LP (Try Before Invest 통과 우선).',
  },
  {
    key: 'kac',
    label: 'K-AC 외부 풀',
    hint: '한국엔젤투자협회 전문개인투자자 LP 풀. K-AC 자격 자동 확인.',
  },
] as const;
