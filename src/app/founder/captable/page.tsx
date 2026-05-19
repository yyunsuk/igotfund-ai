// /founder/captable — 펀드 단위 캡테이블 + dilution 시뮬레이터 + EXIT waterfall preview
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon } from '@/lib/formatters';
import { getCurrentFounderWithDeals } from '../_lib/founder';
import { CaptableDilutionSim } from './_components/dilution-sim';

export const dynamic = 'force-dynamic';

const FOUNDER_DEFAULT_SHARES = 70; // % (founder + 공동창업가)

export default async function FounderCaptablePage() {
  const founder = await getCurrentFounderWithDeals();
  if (!founder) {
    return (
      <>
        <TopBar workspace="founder" breadcrumbs={['founder', '캡테이블']} />
        <div className="flex-1 px-8 py-12 text-center text-[var(--ink-subtle)]">
          창업가 데이터 없음
        </div>
      </>
    );
  }

  const deal = founder.foundedDeals[0];
  const valuation = deal?.valuation ?? BigInt(5_000_000_000);

  // 펀드 단위 holdings — investedAmount 기반 지분 산출
  const fundHoldings = (deal?.fundDeals ?? [])
    .filter((fd) => fd.investedAmount && fd.investedAmount > 0)
    .map((fd) => {
      const invested = fd.investedAmount!;
      const pct = (Number(invested) / Number(valuation)) * 100;
      return {
        id: fd.id,
        fundName: fd.fund.name,
        gpName: fd.fund.gp.name,
        invested,
        pct,
      };
    });
  const totalFundPct = fundHoldings.reduce((acc, f) => acc + f.pct, 0);
  const founderPct = Math.max(0, FOUNDER_DEFAULT_SHARES - totalFundPct * 0.25);
  const teamPct = 100 - founderPct - totalFundPct;

  const totalShares = 10_000_000; // 1천만주 mock
  const founderValue = BigInt(Math.round((Number(valuation) * founderPct) / 100));

  // Client용 직렬화
  const dilutionRows = [
    { name: founder.name, role: '창업자', sharesPct: founderPct, value: founderValue.toString(), tone: 'founder' as const },
    { name: '팀 (옵션 풀)', role: 'ESOP', sharesPct: teamPct, value: BigInt(Math.round((Number(valuation) * teamPct) / 100)).toString(), tone: 'team' as const },
    ...fundHoldings.map((f) => ({
      name: f.fundName,
      role: `${f.gpName} GP`,
      sharesPct: f.pct,
      value: f.invested.toString(),
      tone: 'fund' as const,
    })),
  ];

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '캡테이블']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>F9 — 펀드 단위 캡테이블</MemoNote>
        <h1 className="t-display-md mt-5">캡테이블</h1>
        <p className="t-subhead mt-3 max-w-[720px]">
          LP 개별 표시 X. 펀드 단위로 holdings 표시. 다음 라운드 dilution 시뮬 + EXIT waterfall preview.
        </p>

        {/* KPI */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="포스트 밸류" value={fmtShortWon(valuation)} />
          <KpiCard label="총 발행 주식" value={`${(totalShares / 10_000).toLocaleString()}만 주`} />
          <KpiCard label="펀드 지분" value={`${totalFundPct.toFixed(1)}%`} tone="gp" />
          <KpiCard label="창업자 지분" value={`${founderPct.toFixed(1)}%`} tone="founder" />
        </div>

        {/* 현재 캡테이블 */}
        <Card className="mt-6 overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--hairline)]">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">CURRENT CAP TABLE</div>
            <h2 className="t-card-title mt-1">현 캡테이블 ({deal?.companyName ?? '미등재'})</h2>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-[var(--canvas)]">
                <th className="text-left py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">주주</th>
                <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">유형</th>
                <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">주식 수 (추정)</th>
                <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)]">지분 %</th>
                <th className="text-right py-2.5 px-6 t-eyebrow text-[var(--ink-tertiary)]">가치</th>
              </tr>
            </thead>
            <tbody>
              {dilutionRows.map((r, i) => {
                const shares = Math.round((totalShares * r.sharesPct) / 100);
                const tone =
                  r.tone === 'founder'
                    ? { bg: 'rgba(255,184,0,0.05)', label: '보통주', dot: 'var(--try-amber)' }
                    : r.tone === 'fund'
                    ? { bg: 'rgba(139,92,246,0.05)', label: '우선주 (LP)', dot: 'var(--gp-trust)' }
                    : { bg: 'transparent', label: 'ESOP 옵션', dot: 'var(--ink-tertiary)' };
                return (
                  <tr
                    key={`${r.name}-${i}`}
                    className="border-t border-[var(--hairline)]"
                    style={{ background: tone.bg }}
                  >
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: tone.dot }} />
                        <div>
                          <div className="text-[var(--ink)] font-medium">{r.name}</div>
                          <div className="t-caption text-[var(--ink-subtle)]">{r.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <Pill tone={r.tone === 'founder' ? 'amber' : r.tone === 'fund' ? 'gp' : 'neutral'}>
                        {tone.label}
                      </Pill>
                    </td>
                    <td className="py-3 px-3 mono text-right">{shares.toLocaleString('ko-KR')}</td>
                    <td className="py-3 px-3 mono text-right font-medium">
                      {r.sharesPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-6 mono text-right font-medium">
                      {fmtShortWon(BigInt(r.value))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-[var(--hairline-strong)] bg-[var(--surface-1)]">
                <td colSpan={2} className="py-3 px-6 t-eyebrow text-[var(--ink-tertiary)]">
                  총계
                </td>
                <td className="py-3 px-3 mono text-right font-semibold">
                  {totalShares.toLocaleString('ko-KR')}
                </td>
                <td className="py-3 px-3 mono text-right font-semibold">100.0%</td>
                <td className="py-3 px-6 mono text-right font-semibold">{fmtShortWon(valuation)}</td>
              </tr>
            </tfoot>
          </table>
        </Card>

        {/* Dilution + Waterfall Client */}
        <CaptableDilutionSim
          currentValuation={valuation.toString()}
          rows={dilutionRows}
          totalFundPct={totalFundPct}
        />
      </div>
    </>
  );
}

function KpiCard({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'gp' | 'founder';
}) {
  const color =
    tone === 'gp' ? 'var(--gp-trust)' : tone === 'founder' ? 'var(--try-amber)' : 'var(--ink)';
  return (
    <Card className="p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)]">{label}</div>
      <div className="mono text-[24px] font-bold mt-2" style={{ color }}>
        {value}
      </div>
    </Card>
  );
}
