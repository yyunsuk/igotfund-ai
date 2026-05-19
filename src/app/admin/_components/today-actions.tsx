// today-actions.tsx — 우측 4col 첫 카드.
// 'KVIC 신청 / IR 작성 / LP 후속 응대' 등 시뮬레이션 체크리스트.
// 동적 부분: 진짜 펀드명 + 현재 LP 카운트 일부 반영.

import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';

type Tone = 'danger' | 'warn' | 'lavender' | 'mute';

interface ActionRow {
  id: string;
  icon: string;
  tone: Tone;
  title: string;
  sub: string;
  cta: string;
}

const TONE_MAP: Record<Tone, { bg: string; color: string; border: string }> = {
  danger: {
    bg: 'rgba(229, 72, 77, 0.10)',
    color: 'var(--danger)',
    border: 'rgba(229, 72, 77, 0.30)',
  },
  warn: {
    bg: 'rgba(245, 166, 35, 0.10)',
    color: 'var(--warning)',
    border: 'rgba(245, 166, 35, 0.30)',
  },
  lavender: {
    bg: 'rgba(94, 106, 210, 0.12)',
    color: 'var(--primary)',
    border: 'rgba(94, 106, 210, 0.30)',
  },
  mute: {
    bg: 'var(--surface-2)',
    color: 'var(--ink-muted)',
    border: 'var(--hairline)',
  },
};

export function TodayActions({
  agentFundName = 'Agent Seed Fund 2026',
  pendingQa = 3,
  newDealName = 'AgentOS',
}: {
  agentFundName?: string;
  pendingQa?: number;
  newDealName?: string;
}) {
  const actions: ActionRow[] = [
    {
      id: 'kvic',
      icon: '⚐',
      tone: 'warn',
      title: 'KVIC 심사 진행 중',
      sub: `${agentFundName} 등록 심사 — 회신 D-3`,
      cta: '심사 자료',
    },
    {
      id: 'rewrite',
      icon: '✎',
      tone: 'danger',
      title: '청약권유 재작성 필요',
      sub: '"확정 수익률" 표현 자동 차단 — 1건 대기',
      cta: '재작성',
    },
    {
      id: 'qa',
      icon: '?',
      tone: 'mute',
      title: `LP Q&A 답변 ${pendingQa}건 대기`,
      sub: '김재현·박소영 외 1명 · 평균 대기 14h',
      cta: '답변',
    },
    {
      id: 'dd',
      icon: '▢',
      tone: 'lavender',
      title: `신규 매물 ${newDealName} DD 진행`,
      sub: 'Match 88% · LLM DD 노트 준비 완료',
      cta: 'DD 시작',
    },
    {
      id: 'ir',
      icon: '§',
      tone: 'mute',
      title: 'Q1 IR 보고서 송부 예정',
      sub: '5월 31일까지 LP 122명 자동 발송',
      cta: '미리보기',
    },
  ];

  return (
    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5">
      <div className="mb-3.5 flex items-end gap-3">
        <div>
          <div className="t-eyebrow">▤ 오늘의 액션</div>
          <div className="t-card-title mt-1 text-[var(--ink)]">지금 처리할 {actions.length}건</div>
        </div>
        <div className="flex-1" />
        <Pill tone="warn" dot className="text-[10px]">
          1건 긴급
        </Pill>
      </div>

      <div className="flex flex-col gap-2">
        {actions.map((a) => {
          const t = TONE_MAP[a.tone];
          return (
            <div
              key={a.id}
              className="flex items-center gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] px-3.5 py-3"
            >
              <div
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[14px]"
                style={{
                  background: t.bg,
                  border: `1px solid ${t.border}`,
                  color: t.color,
                }}
              >
                {a.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-medium text-[var(--ink)] truncate">
                  {a.title}
                </div>
                <div className="text-[11px] text-[var(--ink-subtle)] truncate mt-0.5">
                  {a.sub}
                </div>
              </div>
              <Button variant="secondary" size="sm" className="text-[11px] shrink-0">
                {a.cta} →
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
