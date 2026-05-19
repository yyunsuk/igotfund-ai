// /investor/commitments — 약정 list + e-서명 + 캡콜 schedule + 신규 약정 form
import Link from 'next/link';
import { TopBar } from '@/components/shell/top-bar';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { fmtShortWon, fmtDateKo } from '@/lib/formatters';
import { TRACK_LABEL } from '@/lib/labels';
import {
  getCurrentLpCommitments,
  getFundBySlugForCommit,
  capcallStep,
  expectedRefund,
  groupByStatus,
  type LpCommitmentRow,
} from './_lib/data';
import {
  signFromForm,
  fundFromForm,
  cancelFromForm,
  createDraftCommitment,
} from './_lib/actions';

export const dynamic = 'force-dynamic';

const ERR_MSG: Record<string, string> = {
  lp: 'LP 인증이 필요합니다.',
  invalid: '약정액을 다시 확인해 주세요.',
  fund: '펀드를 찾을 수 없습니다.',
  closed: '결성이 종료된 펀드입니다.',
  min: '최소 약정액 미만입니다.',
  max: '최대 약정액 초과입니다.',
  dup: '이미 약정이 존재하는 펀드입니다.',
  limit49: '49인 출자자 한도에 도달한 펀드입니다. GP에게 문의해 주세요.',
};

export default async function CommitmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ fund?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const { lp, commitments } = await getCurrentLpCommitments();
  const newFundSlug = sp.fund;
  const errMsg = sp.err ? ERR_MSG[sp.err] : null;

  const newFund =
    newFundSlug && !commitments.some((c) => c.fund.slug === newFundSlug)
      ? await getFundBySlugForCommit(newFundSlug)
      : null;

  const groups = groupByStatus(commitments);
  const totalCommitted = commitments
    .filter((c) => c.status !== 'CANCELLED')
    .reduce((acc, c) => acc + c.amount, BigInt(0));
  const totalFunded = groups.FUNDED.reduce((acc, c) => acc + c.amount, BigInt(0));
  const totalRefund = commitments.reduce(
    (acc, c) => acc + expectedRefund(c.amount, lp?.lpTaxRate ?? null),
    BigInt(0),
  );

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '약정']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <div>
          <MemoNote>I5 — 펀드 약정 + e-서명</MemoNote>
          <h1 className="t-display-md mt-5">내 약정</h1>
          <p className="t-subhead mt-3">
            누계 약정 {fmtShortWon(totalCommitted)} · 입금 완료 {fmtShortWon(totalFunded)} · 예상 환급{' '}
            <span className="text-[var(--try-amber)] mono">{fmtShortWon(totalRefund)}</span>
          </p>

          {errMsg && (
            <Card className="mt-5 border-[var(--danger)] bg-[rgba(229,72,77,0.08)]">
              <div className="p-3.5 text-[13px] text-[var(--danger)]">✕ {errMsg}</div>
            </Card>
          )}

          {newFund && (
            <Card className="mt-6 p-6 border-[var(--gp-trust)]">
              <div className="t-eyebrow text-[var(--gp-trust)] mb-1">신규 약정 시작</div>
              <h2 className="t-card-title">{newFund.name}</h2>
              <p className="t-caption text-[var(--ink-subtle)] mt-1">
                {newFund.gp.name} GP · {newFund.domain} · 최소 {fmtShortWon(newFund.minCheck)}
                {newFund.maxCheck ? ` · 최대 ${fmtShortWon(newFund.maxCheck)}` : ''}
              </p>
              <form action={createDraftCommitment} className="mt-4 flex items-center gap-3">
                <input type="hidden" name="fundSlug" value={newFund.slug} />
                <input
                  name="amount"
                  type="text"
                  inputMode="numeric"
                  defaultValue={newFund.minCheck.toString()}
                  className="mono text-[14px] rounded-lg border border-[var(--hairline-strong)] bg-[var(--canvas)] px-3 py-2 min-w-[200px] focus:outline-none focus:border-[var(--gp-trust)]"
                />
                <Button type="submit" variant="primary" size="md">
                  약정 시작 (e-서명 발송)
                </Button>
              </form>
              <p className="t-caption text-[var(--ink-tertiary)] mt-3 leading-relaxed">
                약정 후 모두싸인 e-서명 → 가상계좌 발급 → 입금 확인 → 운용 시작 · 3년 lock-up · GP 운용 일임
              </p>
            </Card>
          )}

          <div className="mt-8 space-y-8">
            <StatusGroup
              title="DRAFT — e-서명 대기"
              tone="amber"
              items={groups.DRAFT}
              lpTaxRate={lp?.lpTaxRate ?? null}
              empty="e-서명 대기 중인 약정이 없습니다."
            />
            <StatusGroup
              title="SIGNED — 입금 대기"
              tone="lavender"
              items={groups.SIGNED}
              lpTaxRate={lp?.lpTaxRate ?? null}
              empty="입금 대기 중인 약정이 없습니다."
            />
            <StatusGroup
              title="FUNDED — 운용 중"
              tone="success"
              items={groups.FUNDED}
              lpTaxRate={lp?.lpTaxRate ?? null}
              empty="아직 운용 중인 약정이 없습니다."
            />
            {groups.CANCELLED.length > 0 && (
              <StatusGroup
                title="CANCELLED — 취소됨"
                tone="neutral"
                items={groups.CANCELLED}
                lpTaxRate={lp?.lpTaxRate ?? null}
                empty=""
              />
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-6 self-start space-y-4">
          {lp && !lp.lpKycPassed && (
            <Card className="p-5 border-[var(--warning)] bg-[rgba(245,159,0,0.06)]">
              <Pill tone="warn" dot>
                KYC 인증 필요
              </Pill>
              <h3 className="t-card-title mt-3">신원 확인 미완료</h3>
              <p className="text-[12.5px] text-[var(--ink-muted)] mt-2 leading-relaxed">
                자본시장법상 적격 LP 인증이 필요합니다. e-서명 진행 전 KYC를 완료해주세요.
              </p>
              <Button variant="primary" size="md" className="w-full justify-center mt-4">
                지금 인증 시작 →
              </Button>
            </Card>
          )}
          {lp && lp.lpKycPassed && (
            <Card className="p-5">
              <Pill tone="success" dot>
                KYC 인증 완료
              </Pill>
              <h3 className="t-card-title mt-3">{lp.name}</h3>
              <p className="t-caption text-[var(--ink-subtle)] mt-1">
                {lp.lpKycAt ? `${fmtDateKo(lp.lpKycAt)} 인증` : '인증일 미기록'}
              </p>
              <hr className="hr my-4" />
              <div className="space-y-2.5 text-[12.5px]">
                <Row k="약정 펀드" v={`${commitments.length}개`} />
                <Row k="누계 약정" v={fmtShortWon(totalCommitted)} />
                <Row k="입금 완료" v={fmtShortWon(totalFunded)} />
                <Row k="예상 환급" v={fmtShortWon(totalRefund)} />
                <Row k="한계세율" v={`${lp.lpTaxRate ?? 38.5}%`} />
              </div>
              <hr className="hr my-4" />
              <Button asChild variant="secondary" size="md" className="w-full justify-center">
                <Link href="/investor/funds">+ 새 펀드 약정</Link>
              </Button>
            </Card>
          )}
          {!lp && (
            <Card className="p-5 text-[13px] text-[var(--ink-subtle)]">
              LP 데이터 없음.
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

function StatusGroup({
  title,
  tone,
  items,
  lpTaxRate,
  empty,
}: {
  title: string;
  tone: 'amber' | 'lavender' | 'success' | 'neutral';
  items: LpCommitmentRow[];
  lpTaxRate: number | null;
  empty: string;
}) {
  if (items.length === 0 && !empty) return null;
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <Pill tone={tone} dot>
          {title}
        </Pill>
        <span className="t-caption mono text-[var(--ink-subtle)]">{items.length}건</span>
      </div>
      {items.length === 0 ? (
        <Card className="p-5 text-[13px] text-[var(--ink-subtle)] text-center">{empty}</Card>
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <CommitmentRow key={c.id} c={c} lpTaxRate={lpTaxRate} />
          ))}
        </div>
      )}
    </section>
  );
}

function CommitmentRow({ c, lpTaxRate }: { c: LpCommitmentRow; lpTaxRate: number | null }) {
  const step = capcallStep(c);
  const refund = expectedRefund(c.amount, lpTaxRate);
  return (
    <Card className="p-5">
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Pill tone="lavender">{TRACK_LABEL[c.fund.track]}</Pill>
            <Pill tone="neutral">{c.fund.domain}</Pill>
            <Pill tone={step.tone} dot>
              {step.label}
            </Pill>
          </div>
          <Link
            href={`/investor/funds/${c.fund.slug}`}
            className="t-card-title hover:text-[var(--gp-trust)] transition-colors"
          >
            {c.fund.name}
          </Link>
          <p className="t-caption text-[var(--ink-subtle)] mt-1">
            {c.fund.gp.name} GP · {step.detail}
            {step.dDay != null && (
              <span className="ml-2 mono text-[var(--warning)]">D-{step.dDay}</span>
            )}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="t-eyebrow text-[var(--ink-tertiary)]">약정액</div>
          <div className="mono text-[20px] font-semibold mt-1">{fmtShortWon(c.amount)}</div>
          <div className="t-caption text-[var(--try-amber)] mt-0.5 mono">
            환급 +{fmtShortWon(refund)}
          </div>
        </div>
      </div>

      <hr className="hr my-4" />

      <div className="flex items-center gap-3 text-[12px] text-[var(--ink-muted)]">
        <span>
          서명일{' '}
          <span className="mono">{c.signedAt ? fmtDateKo(c.signedAt) : '—'}</span>
        </span>
        <span className="text-[var(--ink-tertiary)]">·</span>
        <span>
          입금일{' '}
          <span className="mono">{c.fundedAt ? fmtDateKo(c.fundedAt) : '—'}</span>
        </span>
        <div className="flex-1" />
        {c.status === 'DRAFT' && (
          <>
            <form action={signFromForm}>
              <input type="hidden" name="commitmentId" value={c.id} />
              <Button type="submit" variant="primary" size="sm">
                e-서명 완료 처리
              </Button>
            </form>
            <form action={cancelFromForm}>
              <input type="hidden" name="commitmentId" value={c.id} />
              <Button type="submit" variant="ghost" size="sm">
                취소
              </Button>
            </form>
          </>
        )}
        {c.status === 'SIGNED' && (
          <form action={fundFromForm}>
            <input type="hidden" name="commitmentId" value={c.id} />
            <Button type="submit" variant="primary" size="sm">
              입금 확인 처리
            </Button>
          </form>
        )}
        {/* P1-2 후속 — LP 본인 출자증표 PDF 다운로드 */}
        {c.status === 'FUNDED' && (
          <a
            href={`/investor/commitments/${c.id}/receipt.pdf`}
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--gp-trust)] bg-[var(--gp-trust-soft)] px-3 py-1.5 text-[12.5px] text-[var(--gp-trust)] font-medium hover:bg-[var(--gp-trust)] hover:text-white"
          >
            ⤓ 출자증표 PDF
          </a>
        )}
      </div>
    </Card>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[var(--ink-subtle)]">{k}</span>
      <span className="mono text-[var(--ink)]">{v}</span>
    </div>
  );
}
