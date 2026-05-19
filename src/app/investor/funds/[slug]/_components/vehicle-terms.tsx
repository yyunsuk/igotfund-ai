// vehicle-terms.tsx — 비히클·조건 카드. minCheck/maxCheck, duration, maxLps, RBI cap.
import { fmtShortWon } from '@/lib/formatters';
import { trackLabel, type FundDetail } from '../_lib/fund-data';

function Row({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="grid grid-cols-[140px_1fr_minmax(0,1fr)] items-center gap-3 border-t border-[var(--hairline)] bg-[var(--surface-1)] px-5 py-3.5 first:border-t-0">
      <span className="text-[11px] uppercase tracking-[0.4px] text-[var(--ink-subtle)]">{k}</span>
      <span className="mono text-[14px] font-medium text-[var(--ink)]">{v}</span>
      {note && (
        <span className="text-right text-[12px] text-[var(--ink-tertiary)]">{note}</span>
      )}
    </div>
  );
}

export function VehicleTerms({ fund }: { fund: FundDetail }) {
  const years = (fund.durationMonths / 12).toFixed(
    fund.durationMonths % 12 === 0 ? 0 : 1,
  );
  const closeDate = new Date(fund.targetCloseAt);
  const maturity = new Date(closeDate);
  maturity.setMonth(maturity.getMonth() + fund.durationMonths);
  const maturityLabel = `${maturity.getFullYear()}-${String(maturity.getMonth() + 1).padStart(2, '0')}`;

  const minCheck = fmtShortWon(fund.minCheck);
  const maxCheck = fund.maxCheck ? fmtShortWon(fund.maxCheck) : '제한 없음';

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--hairline)]">
      <Row
        k="비히클 구조"
        v={trackLabel(fund.track)}
        note="청산우선 1x non-participating"
      />
      <Row
        k="체크 사이즈"
        v={`${minCheck} ~ ${maxCheck}`}
        note={`최대 ${fund.maxLps}명 (49인 한도)`}
      />
      <Row
        k="존속 기간"
        v={`${years}년`}
        note={`만기 ${maturityLabel}`}
      />
      <Row
        k="RBI default cap"
        v={`${fund.rbiCapMultiple.toFixed(1)}x`}
        note="모든 매물 실패 시에도 cap 회수"
      />
      <Row
        k="보수 / 캐리"
        v="관리 2% · 캐리 20%"
        note="hurdle 8% IRR (Blind Pool 표준)"
      />
    </div>
  );
}
