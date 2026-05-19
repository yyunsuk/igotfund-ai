// 페르소나별 페이지에서 공유하는 enum 라벨/색 매핑.
// 신규 enum 값이 추가될 때 단일 지점에서 갱신.

import { CommitmentStatus, DataRoomCategory, DealCase, DealStage, FundStatus, FundTrack, GPScenario } from '@prisma/client';

// ────────────────────────────────────────────────────────────────────────────
// GP scenario
// ────────────────────────────────────────────────────────────────────────────

export const SCENARIO_SHORT: Record<GPScenario, string> = {
  S1_ETF_MANAGER: 'S1 ETF',
  S2_THEME_FUND: 'S2 도메인',
  S3_SOLO_CAPITALIST: 'S3 Solo',
  S4_CO_GP: 'S4 Co-GP',
  S5_ANCHOR_LP: 'S5 Anchor',
  S6_FOUNDER_GP: 'S6 Founder',
  S7_DOMAIN_EXPERT: 'S7 Expert',
};

export const SCENARIO_FULL: Record<GPScenario, string> = {
  S1_ETF_MANAGER: 'VC 심사역 트랙',
  S2_THEME_FUND: '도메인 전문 GP',
  S3_SOLO_CAPITALIST: '전업 솔로 GP',
  S4_CO_GP: 'Co-GP 협력',
  S5_ANCHOR_LP: 'Anchor LP 동반',
  S6_FOUNDER_GP: 'Founder-GP',
  S7_DOMAIN_EXPERT: '도메인 전문가',
};

export const SCENARIO_AVATAR_COLOR: Record<GPScenario, string> = {
  S1_ETF_MANAGER: '#5e6ad2',
  S2_THEME_FUND: '#7a7fad',
  S3_SOLO_CAPITALIST: '#5e69d1',
  S4_CO_GP: '#828fff',
  S5_ANCHOR_LP: '#6b73c4',
  S6_FOUNDER_GP: '#8b5cf6',
  S7_DOMAIN_EXPERT: '#a78bfa',
};

export const AVATAR_COLOR_FALLBACK = '#7a7fad';

// ────────────────────────────────────────────────────────────────────────────
// Deal stage / case
// ────────────────────────────────────────────────────────────────────────────

export type StageTone = 'neutral' | 'lavender' | 'warn' | 'success' | 'gp';

export const STAGE_LABEL: Record<DealStage, string> = {
  SCREENING: '스크리닝',
  DD: '실사 중',
  NEGOTIATING: '협상',
  COMMITTED: '확정',
  PASSED: '거절',
};

export const STAGE_TONE: Record<DealStage, StageTone> = {
  SCREENING: 'neutral',
  DD: 'lavender',
  NEGOTIATING: 'warn',
  COMMITTED: 'success',
  PASSED: 'neutral',
};

export const CASE_LABEL: Record<DealCase, string> = {
  A_REVENUE_NO_CORP: 'Case A · 매출有',
  B_IDEA_TRACK: 'Case B · 아이디어',
  C_MVP_CORP: 'Case C · MVP',
  MATURE: 'Mature',
};

export const CASE_LABEL_SHORT: Record<DealCase, string> = {
  A_REVENUE_NO_CORP: 'Case A',
  B_IDEA_TRACK: 'Case B',
  C_MVP_CORP: 'Case C',
  MATURE: 'Mature',
};

// ────────────────────────────────────────────────────────────────────────────
// Fund status
// ────────────────────────────────────────────────────────────────────────────

export type FundStatusTone = 'lavender' | 'success' | 'gp' | 'warn' | 'neutral';

export const FUND_STATUS_LABEL: Record<FundStatus, string> = {
  // P1-1 — 11-state 결성 → 등록 → 운용 흐름
  DRAFT: '결성계획 작성',
  PLAN_SUBMITTED: '결성계획 제출',
  PLAN_APPROVED: '결성계획 승인',
  RAISING: '모집 중',
  FUNDED: '출자 완료',
  REGISTERING: '등록 신청',
  CLOSED: '결성 완료',
  INVESTING: '운용 중',
  WINDING_DOWN: '청산 중',
  CLOSED_OUT: '종료',
};

export const FUND_STATUS_TONE: Record<FundStatus, FundStatusTone> = {
  DRAFT: 'neutral',
  PLAN_SUBMITTED: 'lavender',
  PLAN_APPROVED: 'lavender',
  RAISING: 'lavender',
  FUNDED: 'gp',
  REGISTERING: 'warn',
  CLOSED: 'gp',
  INVESTING: 'success',
  WINDING_DOWN: 'warn',
  CLOSED_OUT: 'neutral',
};

// ────────────────────────────────────────────────────────────────────────────
// Fund track
// ────────────────────────────────────────────────────────────────────────────

export const TRACK_LABEL: Record<FundTrack, string> = {
  A_BLIND_POOL: 'Blind Pool',
  B_PER_DEAL: 'Per-Deal SPV',
  C_HYBRID: 'Core + Side SPV',
};

// ────────────────────────────────────────────────────────────────────────────
// Commitment status
// ────────────────────────────────────────────────────────────────────────────

export type CommitStatusTone = 'warn' | 'lavender' | 'success' | 'neutral';

export const COMMIT_STATUS_LABEL: Record<CommitmentStatus, string> = {
  DRAFT: '검토 중',
  SIGNED: 'e-서명',
  FUNDED: '입금 완료',
  CANCELLED: '취소',
};

export const COMMIT_STATUS_TONE: Record<CommitmentStatus, CommitStatusTone> = {
  DRAFT: 'warn',
  SIGNED: 'lavender',
  FUNDED: 'success',
  CANCELLED: 'neutral',
};

// ────────────────────────────────────────────────────────────────────────────
// Validators
// ────────────────────────────────────────────────────────────────────────────

const VALID_DEAL_CASES = new Set<string>(Object.values(DealCase));
const VALID_GP_SCENARIOS = new Set<string>(Object.values(GPScenario));
const VALID_DATA_ROOM_CATEGORIES = new Set<string>(Object.values(DataRoomCategory));

export function parseDealCase(s: string | undefined | null): DealCase | null {
  if (s && VALID_DEAL_CASES.has(s)) return s as DealCase;
  return null;
}

export function parseGpScenario(s: string | undefined | null): GPScenario | null {
  if (s && VALID_GP_SCENARIOS.has(s)) return s as GPScenario;
  return null;
}

export function parseDataRoomCategory(s: string | undefined | null): DataRoomCategory | null {
  if (s && VALID_DATA_ROOM_CATEGORIES.has(s)) return s as DataRoomCategory;
  return null;
}
