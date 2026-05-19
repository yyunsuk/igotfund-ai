import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { KpiCard } from '@/components/ui/kpi-card';
import { fmtDateKo, fmtRelativeKo } from '@/lib/formatters';
import { LegalDocCategory, LegalDocStatus } from '@prisma/client';
import {
  getLegalData,
  LEGAL_CATEGORY_LABEL,
  LEGAL_STATUS_PILL,
  ORDERED_CATEGORIES,
  shouldShowFundName,
} from './_lib/data';
import { requestSignature } from './_lib/actions';
import { esign } from '@/lib/esign';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { docs, audits, totalSizeKb } = await getLegalData();
  const totalDocs = docs.length;
  const signingDocs = docs.filter((d) => d.status === LegalDocStatus.SIGNING).length;
  const completedDocs = docs.filter((d) => d.status === LegalDocStatus.COMPLETED).length;

  // 카테고리별 그룹
  const byCategory = docs.reduce<Record<LegalDocCategory, typeof docs>>(
    (acc, d) => {
      (acc[d.category] ??= []).push(d);
      return acc;
    },
    {} as Record<LegalDocCategory, typeof docs>,
  );

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '법무·약관']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1280px] mx-auto w-full">
        <MemoNote>법무·약관 라이브러리</MemoNote>
        <div className="mt-5 flex items-baseline gap-4 flex-wrap">
          <h1 className="t-display-md">정관·약정서 e-서명 보관소</h1>
          <Pill tone="success" dot>
            7년 immutable 보관
          </Pill>
        </div>
        <p className="t-subhead mt-3 max-w-[760px]">
          모든 법적 문서는 hash chain으로 변경 불가능하게 보관. 자본시장법 / 벤촉법 / 조특법 16조 / 개인정보보호법 표준 약관 자동 동기화.
        </p>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="전체 문서" value={`${totalDocs}건`} sub="모든 카테고리" />
          <KpiCard label="서명 진행" value={`${signingDocs}건`} sub="LP 응답 대기" tone="lavender" />
          <KpiCard label="서명 완료" value={`${completedDocs}건`} sub="법적 효력 발생" tone="success" />
          <KpiCard
            label="저장 용량"
            value={
              totalSizeKb >= 1024
                ? `${(totalSizeKb / 1024).toFixed(1)} MB`
                : `${totalSizeKb.toFixed(0)} KB`
            }
            sub="hash chain audit"
          />
        </div>

        {/* 카테고리별 문서 트리 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-4">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">DOCUMENT LIBRARY</div>
            <h2 className="t-card-title">카테고리별 문서</h2>
            <div className="flex-1" />
            <Button variant="primary" size="sm" disabled>
              + 신규 문서 업로드
            </Button>
          </div>

          <div className="space-y-6">
            {ORDERED_CATEGORIES.map((cat) => {
              const list = byCategory[cat] ?? [];
              if (list.length === 0) return null;
              return (
                <div key={cat}>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="mono text-[12px] text-[var(--primary)]">▦</span>
                    <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                      {LEGAL_CATEGORY_LABEL[cat]}
                    </h3>
                    <span className="t-caption text-[var(--ink-tertiary)]">{list.length}건</span>
                  </div>
                  <Card className="overflow-hidden">
                    <table className="w-full text-[13px]">
                      <thead>
                        <tr className="bg-[var(--canvas)]">
                          <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                            문서명
                          </th>
                          <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[80px]">
                            버전
                          </th>
                          <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[120px]">
                            서명 진척
                          </th>
                          <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[110px]">
                            상태
                          </th>
                          <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[140px]">
                            hash
                          </th>
                          <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)] w-[140px]">
                            업로드
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((d) => {
                          const status = LEGAL_STATUS_PILL[d.status];
                          const pct =
                            d.totalRequired > 0
                              ? Math.round((d.signedCount / d.totalRequired) * 100)
                              : 100;
                          return (
                            <tr
                              key={d.id}
                              className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                            >
                              <td className="py-3 px-5">
                                <div className="text-[13px] text-[var(--ink)] font-medium">
                                  {d.name}
                                </div>
                                <div className="t-caption text-[var(--ink-subtle)] mt-0.5">
                                  {d.fileSize}
                                  {d.fundName && shouldShowFundName(d.category) && (
                                    <> · {d.fundName}</>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-3 mono text-[12px] text-[var(--ink-muted)]">
                                {d.version}
                              </td>
                              <td className="py-3 px-3">
                                {d.totalRequired > 0 ? (
                                  <div>
                                    <div className="mono text-[12px] text-[var(--ink)]">
                                      {d.signedCount} / {d.totalRequired}
                                    </div>
                                    <div className="mt-1 h-1 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
                                      <div
                                        className="h-full bg-[var(--primary)]"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <span className="t-caption text-[var(--ink-tertiary)]">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                <Pill tone={status.tone} dot>
                                  {status.label}
                                </Pill>
                                {(d.status === 'DRAFT' || d.status === 'SIGNING') && (
                                  <form action={requestSignature} className="mt-1.5">
                                    <input type="hidden" name="docId" value={d.id} />
                                    <button
                                      type="submit"
                                      className="text-[10.5px] text-[var(--primary)] hover:underline cursor-pointer"
                                    >
                                      {esign.autoCompletes ? '+1 서명 (stub)' : '서명 요청 발송'}
                                    </button>
                                  </form>
                                )}
                              </td>
                              <td className="py-3 px-3 mono text-[11px] text-[var(--ink-subtle)]">
                                {d.hash}
                              </td>
                              <td className="py-3 px-5 text-right">
                                <div className="mono text-[12px] text-[var(--ink-muted)]">
                                  {fmtDateKo(d.uploadedAt)}
                                </div>
                                {d.signedAt && (
                                  <div className="t-caption text-[var(--success)] mt-0.5">
                                    완료 {fmtRelativeKo(d.signedAt)}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </Card>
                </div>
              );
            })}
          </div>
        </section>

        {/* hash chain audit log */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-4">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">HASH CHAIN · IMMUTABLE</div>
            <h2 className="t-card-title">audit log</h2>
            <span className="t-caption text-[var(--ink-subtle)]">
              모든 항목은 SHA-256 chain으로 연결 — 위변조 즉시 감지
            </span>
          </div>
          <Card className="p-2">
            <ul className="divide-y divide-[var(--hairline)]">
              {audits.map((log) => (
                <li key={log.id} className="px-4 py-3 flex items-start gap-3">
                  <span className="mono text-[12px] text-[var(--gp-trust)] mt-0.5">◆</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[13px] font-medium text-[var(--ink)]">
                        {log.actor}
                      </span>
                      <span className="text-[13px] text-[var(--ink-muted)]">{log.action}</span>
                      <span className="text-[13px] text-[var(--ink-subtle)]">
                        — {log.doc.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 t-caption text-[var(--ink-tertiary)] mono">
                      <span>{fmtRelativeKo(log.at)}</span>
                      <span>·</span>
                      <span>prev {log.prevHash}</span>
                      <span>→</span>
                      <span className="text-[var(--success)]">curr {log.hash}</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    검증
                  </Button>
                </li>
              ))}
              {audits.length === 0 && (
                <li className="px-4 py-8 text-center text-[13px] text-[var(--ink-subtle)]">
                  audit log가 없습니다.
                </li>
              )}
            </ul>
          </Card>

          <p className="mt-4 t-caption text-[var(--ink-tertiary)] leading-relaxed max-w-[800px]">
            ※ 모든 문서는 업로드·열람·서명·다운로드 시점에 hash chain entry 생성. 자본시장법 시행령에 따라 7년간 보관 의무. 클라우드 다중 리전 백업 + 분기별 무결성 자동 검증.
          </p>
        </section>
      </div>
    </>
  );
}
