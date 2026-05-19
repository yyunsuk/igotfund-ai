import { ExitChannel, ExitStage, ExitProspect } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import {
  EXIT_CHANNELS,
  STAGE_FLOW,
  STAGE_LABEL,
  STAGE_TONE,
  nextStage,
  prevStage,
} from '@/lib/exit/channels';
import { updateProspectStage, setAgreedPrice, deleteProspect } from '../_lib/prospect-actions';

type RowWithDeal = ExitProspect & {
  deal: { id: string; companyName: string; domain: string };
};

export function ProspectBoard({
  prospects,
  isAdmin,
}: {
  prospects: RowWithDeal[];
  isAdmin: boolean;
}) {
  // 4채 채널 × 6 stage 매트릭스. Stage 별 칼럼.
  return (
    <div className="space-y-6">
      {/* 채널 4채 요약 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {EXIT_CHANNELS.map((ch) => {
          const rows = prospects.filter((p) => p.channel === ch.key);
          const active = rows.filter((p) => p.stage !== 'PASSED' && p.stage !== 'CLOSED').length;
          const closed = rows.filter((p) => p.stage === 'CLOSED').length;
          return (
            <Card key={ch.key} className="p-4">
              <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">
                {ch.glyph} {ch.label}
              </div>
              <div className="mono text-[24px] font-semibold mt-1">
                {rows.length}
                <span className="text-[12px] text-[var(--ink-tertiary)] ml-1">건</span>
              </div>
              <div className="t-caption text-[var(--ink-subtle)] mt-1">
                진행 {active} · 체결 {closed}
              </div>
              <div className="t-caption text-[var(--gp-trust)] mt-1">{ch.arrMultipleHint}</div>
            </Card>
          );
        })}
      </div>

      {/* Stage 칼럼 (kanban) */}
      <div className="overflow-x-auto -mx-2 px-2">
        <div className="grid grid-flow-col auto-cols-[280px] gap-3">
          {[...STAGE_FLOW, 'PASSED' as ExitStage].map((stg) => {
            const rows = prospects.filter((p) => p.stage === stg);
            return (
              <div key={stg} className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Pill tone={STAGE_TONE[stg]}>{STAGE_LABEL[stg]}</Pill>
                  <span className="mono text-[12px] text-[var(--ink-tertiary)]">{rows.length}</span>
                </div>
                <div className="space-y-2">
                  {rows.map((p) => (
                    <ProspectCard key={p.id} p={p} isAdmin={isAdmin} />
                  ))}
                  {rows.length === 0 && (
                    <div className="t-caption text-[var(--ink-tertiary)] italic py-3 text-center">
                      —
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ProspectCard({ p, isAdmin }: { p: RowWithDeal; isAdmin: boolean }) {
  const chMeta = EXIT_CHANNELS.find((c) => c.key === p.channel);
  return (
    <div className="rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] p-3">
      <div className="flex items-center gap-1.5">
        <span className="text-[12px] text-[var(--gp-trust)]">{chMeta?.glyph}</span>
        <span className="text-[12px] font-medium text-[var(--ink)] truncate">{chMeta?.label}</span>
      </div>
      <div className="text-[12.5px] font-medium mt-1">{p.buyerName}</div>
      {p.buyerHint && (
        <div className="t-caption text-[var(--ink-tertiary)] mt-0.5 line-clamp-2">{p.buyerHint}</div>
      )}
      <div className="t-caption text-[var(--ink-subtle)] mt-1">
        매물: {p.deal.companyName}
      </div>
      {p.indicatedPriceKrw && (
        <div className="mono mt-1 text-[12px] text-[var(--ink-muted)]">
          인디 {fmtShortWon(p.indicatedPriceKrw)}
          {p.agreedPriceKrw && (
            <> · 합의 <span className="text-[var(--success)]">{fmtShortWon(p.agreedPriceKrw)}</span></>
          )}
        </div>
      )}
      {p.contactedAt && (
        <div className="t-caption text-[var(--ink-tertiary)] mt-0.5">
          컨택 {fmtDateKo(p.contactedAt)}
        </div>
      )}
      {isAdmin && (
        <div className="mt-2 flex items-center gap-1 flex-wrap">
          {prevStage(p.stage) && (
            <form action={updateProspectStage}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="stage" value={prevStage(p.stage)!} />
              <Button variant="ghost" size="sm" type="submit">← {STAGE_LABEL[prevStage(p.stage)!]}</Button>
            </form>
          )}
          {nextStage(p.stage) && (
            <form action={updateProspectStage}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="stage" value={nextStage(p.stage)!} />
              <Button variant="primary" size="sm" type="submit">{STAGE_LABEL[nextStage(p.stage)!]} →</Button>
            </form>
          )}
          {p.stage !== 'PASSED' && p.stage !== 'CLOSED' && (
            <form action={updateProspectStage}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="stage" value="PASSED" />
              <Button variant="ghost" size="sm" type="submit">거절</Button>
            </form>
          )}
          {p.stage === 'CLOSING' && (
            <form action={setAgreedPrice} className="flex items-center gap-1 mt-1 w-full">
              <input type="hidden" name="id" value={p.id} />
              <input
                name="agreedPriceKrw"
                placeholder="합의가 KRW"
                className="mono w-[140px] rounded border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 text-[11.5px]"
              />
              <Button variant="secondary" size="sm" type="submit">합의가 저장</Button>
            </form>
          )}
          <form action={deleteProspect}>
            <input type="hidden" name="id" value={p.id} />
            <Button variant="ghost" size="sm" type="submit">✕</Button>
          </form>
        </div>
      )}
    </div>
  );
}
