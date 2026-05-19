// lp-match-alert.tsx — 우측 4col 세 번째 카드.
// 자동 LP 매칭 알림 — 다른 GP가 검증한 pre-qualified LP가 매칭됨.

import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';

export function LpMatchAlert() {
  const candidates = [
    { initial: '혜', name: '김혜원', tag: '의사 · 40대', domain: 'Vertical AI', kyc: true },
    { initial: '우', name: '강우진', tag: '반복 LP · 다른 GP', domain: 'Agent', kyc: true },
    { initial: '윤', name: '윤다은', tag: '신규 · 적격', domain: 'Agent', kyc: false },
  ];

  return (
    <div
      className="rounded-xl border p-5"
      style={{
        background: 'rgba(139, 92, 246, 0.05)',
        borderColor: 'rgba(139, 92, 246, 0.25)',
      }}
    >
      <div className="mb-3 flex items-center gap-2">
        <span
          className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[12px]"
          style={{
            background: 'rgba(139,92,246,0.18)',
            color: 'var(--gp-trust)',
            border: '1px solid rgba(139,92,246,0.30)',
          }}
        >
          ◔
        </span>
        <div className="t-eyebrow text-[var(--gp-trust)]">자동 LP 매칭</div>
        <div className="flex-1" />
        <span className="mono text-[11px] text-[var(--ink-tertiary)]">3 신규</span>
      </div>

      <div className="text-[12px] text-[var(--ink-muted)] mb-3 leading-[1.55]">
        다른 GP가 검증한 <span className="text-[var(--gp-trust)] font-medium">pre-qualified LP</span> 3명이
        Agent 도메인 thesis와 매칭. KYC 가속 가능.
      </div>

      <div className="flex flex-col gap-1.5 mb-3">
        {candidates.map((c) => (
          <div
            key={c.name}
            className="flex items-center gap-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] px-2.5 py-2"
          >
            <Avatar initials={c.initial} size={28} />
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-medium text-[var(--ink)] truncate">
                {c.name}
                <span className="text-[var(--ink-subtle)]"> · {c.tag}</span>
              </div>
              <div className="text-[10.5px] text-[var(--ink-tertiary)] truncate mt-0.5">
                {c.domain}
                {c.kyc ? ' · KYC ✓' : ' · KYC 진행 중'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button variant="secondary" size="sm" className="w-full justify-center">
        모두 메시지 보내기 →
      </Button>
    </div>
  );
}
