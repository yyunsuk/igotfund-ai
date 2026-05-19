import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EXIT_CHANNELS } from '@/lib/exit/channels';
import { createProspect } from '../_lib/prospect-actions';

export function AddProspectForm({
  deals,
}: {
  deals: { id: string; companyName: string }[];
}) {
  if (deals.length === 0) {
    return (
      <Card className="p-4 text-[12.5px] text-[var(--ink-tertiary)]">
        등재된 매물이 없습니다. 먼저 매물을 등재하세요.
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">매수자 후보 추가</div>
      <form action={createProspect} className="grid sm:grid-cols-3 gap-3">
        <select
          name="dealId"
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px]"
          defaultValue={deals[0]?.id}
          required
        >
          {deals.map((d) => (
            <option key={d.id} value={d.id}>
              {d.companyName}
            </option>
          ))}
        </select>
        <select
          name="channel"
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px]"
          defaultValue="ACQUIRE"
          required
        >
          {EXIT_CHANNELS.map((ch) => (
            <option key={ch.key} value={ch.key}>
              {ch.glyph} {ch.label}
            </option>
          ))}
        </select>
        <input
          name="buyerName"
          required
          placeholder="매수자명 (또는 가명)"
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px]"
        />
        <input
          name="buyerHint"
          placeholder="익명 hint (예: 글로벌 SaaS 인수자)"
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px] sm:col-span-2"
        />
        <input
          name="indicatedPriceKrw"
          inputMode="numeric"
          placeholder="인디케이션 가격 (KRW)"
          className="mono rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px]"
        />
        <input
          name="buyerContact"
          placeholder="연락처/이메일 (선택)"
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px] sm:col-span-2"
        />
        <textarea
          name="notes"
          rows={2}
          placeholder="메모 (선택)"
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-[13px] sm:col-span-3 resize-none"
        />
        <div className="sm:col-span-3">
          <Button type="submit" variant="primary" size="sm">
            ✚ 후보 추가
          </Button>
        </div>
      </form>
    </Card>
  );
}
