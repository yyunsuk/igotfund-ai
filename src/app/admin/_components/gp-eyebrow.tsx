// gp-eyebrow.tsx — 'GP 워크스페이스' 헤더 위에 뜨는 1줄 신뢰 stripe.
// 시나리오 · K-AC ✓ · LP NPS · 응답 SLA 를 한 줄로.

import { Pill } from '@/components/ui/pill';

const SCENARIO_LABEL: Record<string, string> = {
  S1_ETF_MANAGER: 'S1 ETF',
  S2_THEME_FUND: 'S2 Theme',
  S3_SOLO_CAPITALIST: 'S3 Solo',
  S4_CO_GP: 'S4 Co-GP',
  S5_ANCHOR_LP: 'S5 Anchor',
  S6_FOUNDER_GP: 'S6 Founder',
  S7_DOMAIN_EXPERT: 'S7 Domain',
};

export function GPEyebrow({
  name,
  scenario,
  kacVerified,
  lpNps,
  responseSlaHours,
  priorExits,
  yearsExp,
}: {
  name: string;
  scenario?: string | null;
  kacVerified: boolean;
  lpNps?: number | null;
  responseSlaHours?: number | null;
  priorExits?: number | null;
  yearsExp?: number | null;
}) {
  const sLabel = scenario ? SCENARIO_LABEL[scenario] ?? scenario : null;
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--ink-subtle)]">
      <span className="text-[var(--ink-muted)] font-medium">{name} GP</span>
      {sLabel && (
        <>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
          <span className="mono text-[var(--gp-trust)]">{sLabel}</span>
        </>
      )}
      {kacVerified && (
        <>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
          <Pill tone="success" className="text-[10px]">
            K-AC ✓
          </Pill>
        </>
      )}
      {yearsExp && (
        <>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
          <span>
            <span className="mono text-[var(--ink-muted)]">{yearsExp}</span>년 트랙
          </span>
        </>
      )}
      {priorExits != null && priorExits > 0 && (
        <>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
          <span>
            <span className="mono text-[var(--ink-muted)]">{priorExits}</span> EXIT
          </span>
        </>
      )}
      {lpNps != null && (
        <>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
          <span>
            LP NPS <span className="mono text-[var(--ink-muted)]">{Math.round(lpNps)}</span>
          </span>
        </>
      )}
      {responseSlaHours && (
        <>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-tertiary)]" />
          <span>
            응답 SLA <span className="mono text-[var(--ink-muted)]">{responseSlaHours}h</span>
          </span>
        </>
      )}
    </div>
  );
}
