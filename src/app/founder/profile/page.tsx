import { TopBar } from '@/components/shell/top-bar';
import { EmptyShell } from '@/components/shell/empty-shell';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import { KpiCard } from '@/components/ui/kpi-card';
import { fmtShortWon, fmtRelativeKo } from '@/lib/formatters';
import { CASE_LABEL } from '@/lib/labels';
import {
  getFounderProfileData,
  DR_CATEGORY_LABEL,
  ROLE_PILL,
} from './_lib/data';
import { toggleShared, uploadDataRoomFile, saveFounderProfile } from './_lib/actions';
import { RepeatableField } from '@/components/ui/repeatable-field';
import { storage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function FounderProfilePage() {
  const data = await getFounderProfileData();
  if (!data) {
    return (
      <EmptyShell
        workspace="founder"
        breadcrumbs={['founder', '회사 프로필']}
        message="founder 데이터가 없습니다."
      />
    );
  }
  const { founder, files, viewers } = data;

  // 멀티아이템 온보딩 — 저장된 팀원·제품 행 (PRD v2 AC-MULTI-4)
  const teamRows = Array.isArray(founder.founderTeam)
    ? (founder.founderTeam as Record<string, string>[])
    : [];
  const productRows = Array.isArray(founder.founderProducts)
    ? (founder.founderProducts as Record<string, string>[])
    : [];

  const myDeal = founder.foundedDeals[0];
  const totalCommitted = founder.foundedDeals
    .flatMap((d) => d.fundDeals)
    .flatMap((fd) => fd.fund.commitments)
    .filter((c) => c.status === 'FUNDED')
    .reduce((acc, c) => acc + c.amount, BigInt(0));

  let lpViews = 0;
  let externalViews = 0;
  for (const v of viewers) {
    if (v.viewerRole === 'LP_COMMITTED') lpViews += 1;
    else if (v.viewerRole === 'LP_EXTERNAL') externalViews += 1;
  }

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '회사 프로필']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[1200px] mx-auto w-full">
        <MemoNote>회사 프로필 + 데이터룸</MemoNote>

        {/* 회사 hero */}
        <Card className="mt-6 p-8">
          <div className="flex items-start gap-6 flex-wrap">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--gp-trust)] flex items-center justify-center text-[28px] font-bold text-white shrink-0">
              {(myDeal?.companyName ?? founder.name).charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-3 flex-wrap">
                <h1 className="t-display-md">{myDeal?.companyName ?? founder.name}</h1>
                {myDeal && (
                  <Pill tone="lavender">
                    {CASE_LABEL[myDeal.caseType]}
                  </Pill>
                )}
              </div>
              <p className="t-subhead mt-3">{myDeal?.oneLiner ?? '제품 한줄 소개'}</p>
              <div className="mt-4 flex items-center gap-4 flex-wrap text-[12px] text-[var(--ink-tertiary)] mono">
                <span>{myDeal?.domain ?? '—'}</span>
                <span>·</span>
                <span>{myDeal?.roundType ?? '—'}</span>
                {myDeal?.mrrKrw && (
                  <>
                    <span>·</span>
                    <span>MRR {fmtShortWon(myDeal.mrrKrw)}</span>
                  </>
                )}
              </div>
            </div>
            <Button variant="secondary" size="md">
              ✎ 회사 정보 편집
            </Button>
          </div>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            <KpiCard label="누적 출자" value={fmtShortWon(totalCommitted)} sub="FUNDED 기준" />
            <KpiCard
              label="펀드 매칭"
              value={`${founder.foundedDeals.flatMap((d) => d.fundDeals).length}건`}
              sub="Active deal"
            />
            <KpiCard label="LP 열람" value={`${lpViews}회`} sub="자기 펀드 LP" tone="lavender" />
            <KpiCard label="외부 노출" value={`${externalViews}회`} sub="익명 LP" />
          </div>
        </Card>

        {/* 팀 구성 · 제품 — 멀티아이템 온보딩 (PRD v2 AC-MULTI-4) */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">TEAM & PRODUCT</div>
            <h2 className="t-card-title">팀 구성 · 제품</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              팀원·제품이 여러 개면 + 버튼으로 계속 추가하세요
            </span>
          </div>
          <Card className="p-6">
            <form action={saveFounderProfile} className="space-y-6">
              <div>
                <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">팀원</div>
                <RepeatableField
                  name="founderTeam"
                  unit="팀원"
                  accent="var(--try-amber)"
                  addLabel="팀원 추가"
                  initial={teamRows}
                  columns={[
                    { key: 'name', placeholder: '이름', grow: 1 },
                    { key: 'role', placeholder: '역할 (예: CEO·개발·디자인)', grow: 2 },
                  ]}
                />
              </div>
              <div>
                <div className="t-eyebrow text-[var(--ink-tertiary)] mb-2">제품 / 서비스</div>
                <RepeatableField
                  name="founderProducts"
                  unit="제품"
                  accent="var(--try-amber)"
                  addLabel="제품 추가"
                  initial={productRows}
                  columns={[
                    { key: 'name', placeholder: '제품명', grow: 1 },
                    { key: 'summary', placeholder: '한 줄 설명', grow: 2 },
                  ]}
                />
              </div>
              <Button type="submit" variant="primary" size="md">
                팀·제품 저장
              </Button>
            </form>
          </Card>
        </section>

        {/* 데이터룸 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">DATA ROOM</div>
            <h2 className="t-card-title">데이터룸</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              공유 ON → 자기 펀드 LP 열람 가능 · GP는 항상 full · 외부 LP는 익명 요약
            </span>
            <div className="flex-1" />
          </div>

          {/* 업로드 폼 */}
          <Card className="p-4 mb-3">
            {storage.isConfigured ? (
              <form action={uploadDataRoomFile} className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[260px]">
                  <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">파일</div>
                  <input
                    type="file"
                    name="file"
                    required
                    className="block w-full text-[12px] text-[var(--ink-muted)] file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-[12px] file:font-medium file:bg-[var(--surface-2)] file:text-[var(--ink)] hover:file:bg-[var(--surface-3)]"
                  />
                </div>
                <div>
                  <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">카테고리</div>
                  <select
                    name="category"
                    defaultValue="PITCH"
                    className="px-2.5 py-1.5 text-[12px] bg-[var(--canvas)] border border-[var(--hairline)] rounded text-[var(--ink)]"
                  >
                    {Object.entries(DR_CATEGORY_LABEL).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1.5">버전</div>
                  <input
                    type="text"
                    name="version"
                    defaultValue="v1.0"
                    maxLength={20}
                    className="w-[80px] px-2 py-1.5 text-[12px] mono bg-[var(--canvas)] border border-[var(--hairline)] rounded text-[var(--ink)]"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)] pb-2">
                  <input type="checkbox" name="shared" />
                  LP 공유
                </label>
                <Button type="submit" variant="primary" size="sm">
                  업로드
                </Button>
              </form>
            ) : (
              <div className="text-[12px] text-[var(--ink-subtle)] py-2">
                ⚠ R2 스토리지 미설정 — <code className="mono text-[var(--ink-muted)]">.env</code>에{' '}
                <code className="mono text-[var(--ink-muted)]">R2_ACCESS_KEY_ID</code>,{' '}
                <code className="mono text-[var(--ink-muted)]">R2_SECRET_ACCESS_KEY</code>,{' '}
                <code className="mono text-[var(--ink-muted)]">R2_ACCOUNT_ID</code>,{' '}
                <code className="mono text-[var(--ink-muted)]">R2_BUCKET</code>을 추가하면 활성화됩니다.
              </div>
            )}
          </Card>
          <Card className="overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-[var(--canvas)]">
                  <th className="text-left py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)]">
                    파일
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[100px]">
                    분류
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[100px]">
                    버전
                  </th>
                  <th className="text-left py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[160px]">
                    공유
                  </th>
                  <th className="text-right py-2.5 px-3 t-eyebrow text-[var(--ink-tertiary)] w-[100px]">
                    크기
                  </th>
                  <th className="text-right py-2.5 px-5 t-eyebrow text-[var(--ink-tertiary)] w-[140px]">
                    갱신
                  </th>
                </tr>
              </thead>
              <tbody>
                {files.map((f) => (
                  <tr
                    key={f.id}
                    className="border-t border-[var(--hairline)] hover:bg-[var(--surface-2)]"
                  >
                    <td className="py-3 px-5 text-[var(--ink)] font-medium">{f.name}</td>
                    <td className="py-3 px-3 text-[var(--ink-muted)]">
                      {DR_CATEGORY_LABEL[f.category]}
                    </td>
                    <td className="py-3 px-3 mono text-[12px] text-[var(--ink-muted)]">
                      {f.version}
                    </td>
                    <td className="py-3 px-3">
                      <form action={toggleShared}>
                        <input type="hidden" name="id" value={f.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Pill tone={f.shared ? 'success' : 'neutral'} dot>
                            {f.shared ? '자기 펀드 LP 공유' : 'GP만'}
                          </Pill>
                        </button>
                      </form>
                    </td>
                    <td className="py-3 px-3 mono text-right text-[var(--ink-subtle)]">
                      {f.fileSize}
                    </td>
                    <td className="py-3 px-5 text-right t-caption text-[var(--ink-tertiary)] mono">
                      {fmtRelativeKo(f.uploadedAt)}
                    </td>
                  </tr>
                ))}
                {files.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[var(--ink-subtle)]">
                      데이터룸에 파일이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </section>

        {/* 누가 봤는지 */}
        <section className="mt-10">
          <div className="flex items-baseline gap-3 mb-3">
            <div className="t-eyebrow text-[var(--ink-tertiary)]">VIEWER LOG · LAST 7D</div>
            <h2 className="t-card-title">누가 봤는지</h2>
            <span className="t-caption text-[var(--ink-tertiary)]">
              LP는 익명 ID(LP-XXXX) — GP만 실명 표시
            </span>
          </div>
          <Card className="p-2">
            <ul className="divide-y divide-[var(--hairline)]">
              {viewers.map((v) => {
                const role = ROLE_PILL[v.viewerRole];
                return (
                  <li key={v.id} className="px-4 py-3 flex items-center gap-3">
                    <Pill tone={role.tone} className="shrink-0">
                      {role.label}
                    </Pill>
                    <span className="mono text-[13px] font-medium text-[var(--ink)]">
                      {v.viewerHint}
                    </span>
                    <span className="text-[13px] text-[var(--ink-muted)]">
                      → {v.file.name}
                    </span>
                    <div className="flex-1" />
                    <span className="t-caption mono text-[var(--ink-tertiary)]">
                      {fmtRelativeKo(v.viewedAt)}
                    </span>
                  </li>
                );
              })}
              {viewers.length === 0 && (
                <li className="px-4 py-8 text-center text-[13px] text-[var(--ink-subtle)]">
                  아직 열람 기록이 없습니다.
                </li>
              )}
            </ul>
          </Card>
        </section>

        {/* IR 안내 */}
        <Card className="mt-10 p-6 border-[rgba(94,106,210,0.3)] bg-[rgba(94,106,210,0.04)]">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-lg bg-[rgba(94,106,210,0.15)] flex items-center justify-center mono text-[var(--primary)] text-[16px] font-semibold shrink-0">
              ◆
            </div>
            <div className="flex-1">
              <div className="t-eyebrow text-[var(--primary)]">IR POLICY</div>
              <h3 className="t-card-title mt-1">IR 작성 분리</h3>
              <p className="mt-2 text-[13px] text-[var(--ink-muted)] leading-relaxed">
                Founder는 raw data만 데이터룸에 업로드. LP-facing 분기 IR(1-pager)은 GP가 직접 작성·검토 후 LP에게 발송. Founder 측에서 LP 메시지 직접 발송은 차단(GP-LP 채널 보호).
              </p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

