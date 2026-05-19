// PRD v3 V3-10 — EXIT 4채 채널 메타데이터.
import { ExitChannel, ExitStage } from '@prisma/client';

export const EXIT_CHANNELS: {
  key: ExitChannel;
  label: string;
  glyph: string;
  desc: string;
  arrMultipleHint: string;
}[] = [
  {
    key: 'ACQUIRE',
    label: 'Acquire.com',
    glyph: '◇',
    desc: '글로벌 SaaS 매물 마켓플레이스. 90일 평균 클로징.',
    arrMultipleHint: 'ARR 4~6x',
  },
  {
    key: 'FELLO',
    label: 'Fello',
    glyph: '◈',
    desc: '한국·아시아 SaaS 전문 M&A 매칭.',
    arrMultipleHint: 'ARR 3~5x',
  },
  {
    key: 'THRIVE',
    label: 'Thrive Capital',
    glyph: '▦',
    desc: 'AI Agent / Vertical AI 전략적 매수자 네트워크.',
    arrMultipleHint: 'ARR 8~15x',
  },
  {
    key: 'GC',
    label: 'General Catalyst (Roll-up)',
    glyph: '✦',
    desc: 'AI 매물 적극 매수 + Roll-up. 대형 deal.',
    arrMultipleHint: 'ARR 10~20x',
  },
];

export const STAGE_FLOW: ExitStage[] = [
  'SCREENING',
  'DUE_DILIGENCE',
  'TERM_SHEET',
  'CLOSING',
  'CLOSED',
];

export const STAGE_LABEL: Record<ExitStage, string> = {
  SCREENING: '스크리닝',
  DUE_DILIGENCE: '실사',
  TERM_SHEET: 'Term Sheet',
  CLOSING: '클로징',
  CLOSED: '체결 완료',
  PASSED: '거절',
};

export const STAGE_TONE: Record<ExitStage, 'neutral' | 'warn' | 'lavender' | 'gp' | 'success' | 'danger'> = {
  SCREENING: 'neutral',
  DUE_DILIGENCE: 'warn',
  TERM_SHEET: 'lavender',
  CLOSING: 'gp',
  CLOSED: 'success',
  PASSED: 'danger',
};

export function nextStage(s: ExitStage): ExitStage | null {
  const i = STAGE_FLOW.indexOf(s);
  if (i < 0 || i >= STAGE_FLOW.length - 1) return null;
  return STAGE_FLOW[i + 1];
}

export function prevStage(s: ExitStage): ExitStage | null {
  const i = STAGE_FLOW.indexOf(s);
  if (i <= 0) return null;
  return STAGE_FLOW[i - 1];
}
