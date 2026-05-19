// Founder 설정 — 회사 정보·알림·API key·개인정보.

import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';
import {
  SettingsSection,
  Row,
  RowAction,
  ToggleRow,
  PolicyRow,
} from '@/components/settings/settings-rows';
import { CASE_LABEL } from '@/lib/labels';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';
import { mergeToggles } from '@/lib/preferences';

export const dynamic = 'force-dynamic';

const FOUNDER_DEFAULTS = {
  fGpMatch: true,
  fGpQna: true,
  fDdProgress: true,
  fInvestDecision: true,
  fRbiDist: true,
  fLpView: false,
  fPlatformNotice: false,
};

export default async function FounderSettingsPage() {
  const founderId = await getCurrentFounderId();
  const founder = founderId ? await prisma.user.findUnique({
    where: { id: founderId },
    select: {
      name: true,
      email: true,
      foundedDeals: {
        take: 1,
        orderBy: { createdAt: 'desc' },
        select: { companyName: true, domain: true, caseType: true, roundType: true },
      },
      preference: true,
    },
  }) : null;
  const myDeal = founder?.foundedDeals[0];
  const toggles = mergeToggles(founder?.preference, FOUNDER_DEFAULTS);

  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '설정']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[900px] mx-auto w-full">
        <MemoNote>Founder 설정</MemoNote>
        <h1 className="t-display-md mt-5">설정</h1>
        <p className="t-subhead mt-3">회사 정보·알림·API key·개인정보·약관 동의.</p>

        <SettingsSection eyebrow="COMPANY" title="회사 정보">
          <Row label="회사명" value={myDeal?.companyName ?? '—'} />
          <Row label="도메인" value={myDeal?.domain ?? '—'} />
          <Row
            label="Case 분류"
            value={
              myDeal ? <Pill tone="lavender">{CASE_LABEL[myDeal.caseType]}</Pill> : '—'
            }
          />
          <Row label="라운드" value={myDeal?.roundType ?? '—'} mono />
          <Row label="대표자" value={founder?.name ?? '—'} />
          <Row label="이메일" value={founder?.email ?? '—'} mono />
          <RowAction label="회사 프로필 편집" actionLabel="이동" />
        </SettingsSection>

        <SettingsSection eyebrow="NOTIFICATIONS" title="알림 설정">
          <ToggleRow label="GP 매칭 제안 (신규)" workspace="founder" prefKey="fGpMatch" on={toggles.fGpMatch} />
          <ToggleRow label="GP 메시지 / Q&A" workspace="founder" prefKey="fGpQna" on={toggles.fGpQna} />
          <ToggleRow label="DD 진행 상태 변경" workspace="founder" prefKey="fDdProgress" on={toggles.fDdProgress} />
          <ToggleRow label="투자 확정 / 거절" workspace="founder" prefKey="fInvestDecision" on={toggles.fInvestDecision} />
          <ToggleRow label="RBI 분배 정산" workspace="founder" prefKey="fRbiDist" on={toggles.fRbiDist} />
          <ToggleRow label="LP 데이터룸 열람" workspace="founder" prefKey="fLpView" on={toggles.fLpView} />
          <ToggleRow label="플랫폼 공지" workspace="founder" prefKey="fPlatformNotice" on={toggles.fPlatformNotice} />
        </SettingsSection>

        <SettingsSection eyebrow="API" title="API · Webhook (개발자)">
          <Row
            label="API key"
            value={
              <span className="flex items-center gap-2">
                <code className="rounded bg-[var(--canvas)] border border-[var(--hairline)] px-2 py-1 mono text-[12px]">
                  fd_live_•••••••••••••••f4b8
                </code>
                <Button variant="ghost" size="sm">복사</Button>
                <Button variant="ghost" size="sm">재발급</Button>
              </span>
            }
          />
          <Row label="Webhook URL" value="—" mono />
          <RowAction label="Webhook 등록" actionLabel="추가" />
          <Row label="rate limit" value="100 req/min · burst 200" mono />
        </SettingsSection>

        <SettingsSection eyebrow="ACCOUNT" title="계정 / 개인정보">
          <RowAction label="비밀번호" actionLabel="변경" />
          <RowAction label="2FA" actionLabel="설정" valueText="OFF" />
          <RowAction label="이메일 변경" actionLabel="요청" />
          <RowAction label="개인정보 다운로드" actionLabel="요청" valueText="GDPR · 30일 내 처리" />
        </SettingsSection>

        <SettingsSection eyebrow="LEGAL" title="약관 동의">
          <PolicyRow label="플랫폼 이용약관" version="v3.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow label="개인정보처리방침" version="v3.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow
            label="Founder 데이터룸 정책"
            version="v1.2"
            agreedAt={new Date('2026-04-02')}
          />
        </SettingsSection>

        <SettingsSection eyebrow="DANGER" title="계정 위험 영역">
          <RowAction
            label="계정 일시 비활성화"
            actionLabel="비활성화"
            danger
            valueText="진행 중 deal이 있으면 차단"
          />
        </SettingsSection>
      </div>
    </>
  );
}
