'use client';

import { Pill } from '@/components/ui/pill';
import { fmtShortWon } from '@/lib/formatters';
import { useFundForm } from '../use-fund-form';
import { Term } from '../wizard-atoms';
import { TRACKS } from '../wizard-constants';

export function Step5Terms() {
  const { state, context } = useFundForm();
  const { name, domain, thesis, track, targetSize, minCheck, maxCheck, durationMonths, rbiCapMultiple, maxLps } = state;
  const trackLabel = TRACKS.find((t) => t.key === track)?.label ?? track;
  const docs = [
    { icon: '◇', title: '정관 (조합 계약서)', desc: 'GP 권한, LP 의결 사항, 분배 우선순위 자동 채움.' },
    { icon: '◈', title: '투자 약정서', desc: 'LP 약정 의무, 캡콜 일정, 미납 시 처분.' },
    { icon: '₩', title: '보수약정서', desc: '관리 2% + 성과 20% / hurdle 8% / catch-up 100%. 분기 후취·청산 정산.' },
    { icon: '▦', title: '투자 방침서', desc: `Domain: ${domain} · Track: ${trackLabel} 명시.` },
    { icon: '✎', title: '결성 신고서 (KVIC)', desc: '49인 한도, 6개월 합산 자동 검증.' },
  ];
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-5">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">자동 생성된 펀드 ID</div>
        <div className="mono text-[13px] text-[var(--ink-muted)]">
          {name || '(이름 미입력)'} · {trackLabel}
        </div>
      </div>

      <div className="space-y-2.5">
        {docs.map((d) => (
          <div
            key={d.title}
            className="flex items-start gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4"
          >
            <span className="mt-0.5 text-[16px] text-[var(--gp-trust)]">{d.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium">{d.title}</div>
              <p className="t-caption text-[var(--ink-subtle)] mt-0.5">{d.desc}</p>
            </div>
            <Pill tone="success" dot>
              자동
            </Pill>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-5">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">핵심 조건</div>
        <dl className="grid grid-cols-2 gap-3 text-[12.5px]">
          <Term k="GP" v={context.gpName} />
          <Term k="비히클" v={trackLabel} />
          <Term k="목표 결성액" v={fmtShortWon(targetSize)} />
          <Term k="LP 한도" v={`${maxLps}명`} />
          <Term k="약정 단위" v={`${fmtShortWon(minCheck)} ~ ${fmtShortWon(maxCheck)}`} />
          <Term k="존속기간" v={`${durationMonths}개월`} />
          <Term k="RBI cap" v={`${rbiCapMultiple.toFixed(1)}x`} />
          <Term k="관리보수" v="2.0% / yr" />
          <Term k="성과보수" v="20% (hurdle 8%)" />
          <Term k="배당 우선순위" v="LP 원금 → RBI cap → GP carry" />
        </dl>
      </div>

      <details className="rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] p-4">
        <summary className="cursor-pointer text-[13px] font-medium text-[var(--ink)]">
          📄 약정서 미리보기 (요약)
        </summary>
        <pre className="mt-3 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[var(--ink-muted)] font-mono">
{`【 조합 계약서 — 발췌 】

제1조 (목적)
본 조합은 ${name || '(미입력)'} (이하 "본 조합")이라 칭하며,
${domain} 도메인의 AI 1인 창업가에 분산투자할 목적으로 결성한다.

제2조 (총 결성액·약정)
1. 총 결성액: ${fmtShortWon(targetSize)}
2. LP 1인당 최소 약정: ${fmtShortWon(minCheck)}
3. LP 1인당 최대 약정: ${fmtShortWon(maxCheck)}
4. 총 LP 수: ${maxLps}인 이하 (자본시장법 49인 준수)

제3조 (존속기간)
본 조합은 결성일로부터 ${durationMonths}개월 (${Math.round(durationMonths / 12)}년) 이내에
청산을 완료한다.

제4조 (분배 우선순위)
1. 1순위: LP 출자원금 회수
2. 2순위: RBI 분배 ${rbiCapMultiple.toFixed(1)}x cap (출자액의 ${rbiCapMultiple.toFixed(1)}배까지)
3. 3순위: GP 관리보수 (총 결성액 × 2.0% × ${Math.round(durationMonths / 12)}년)
4. 4순위: GP 성과보수 (잔여이익 × 20%, hurdle 8% IRR 적용)

제5조 (Thesis)
${thesis || '(thesis 미입력)'}

— 이하 생략 (정관 전문은 결성 완료 후 다운로드 가능) —`}
        </pre>
      </details>

      <p className="t-caption text-[var(--ink-tertiary)]">
        ✦ 약정서는 모두싸인 e-서명으로 LP에게 자동 발송됩니다 (다음 단계 진행 후).
      </p>
    </div>
  );
}
