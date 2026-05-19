// GP 설정 — 개인정보·알림·정책 동의·권한·세금계산서.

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
import { fmtDateKo } from '@/lib/formatters';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId } from '@/lib/current-user';
import { mergeToggles } from '@/lib/preferences';

export const dynamic = 'force-dynamic';

const GP_DEFAULTS = {
  gpNewCommit: true,
  gpLpQna: true,
  gp49Threshold: true,
  gpComplianceWarn: true,
  gpIrReminder: true,
  gpPlatformNotice: false,
};

export default async function GpSettingsPage() {
  const gpId = await getCurrentGpId();
  const gp = gpId ? await prisma.user.findUnique({
    where: { id: gpId },
    select: {
      name: true,
      email: true,
      gpKacVerified: true,
      gpKacAt: true,
      gpResponseSlaHours: true,
      createdAt: true,
      preference: true,
    },
  }) : null;
  const toggles = mergeToggles(gp?.preference, GP_DEFAULTS);

  return (
    <>
      <TopBar workspace="gp" breadcrumbs={['admin', '설정']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[900px] mx-auto w-full">
        <MemoNote>GP 설정</MemoNote>
        <h1 className="t-display-md mt-5">GP 설정</h1>
        <p className="t-subhead mt-3">개인정보·알림·정책 동의·권한·세금계산서.</p>

        <SettingsSection eyebrow="ACCOUNT" title="계정 정보">
          <Row label="이름" value={gp?.name ?? '—'} />
          <Row label="이메일" value={gp?.email ?? '—'} mono />
          <Row label="가입일" value={gp?.createdAt ? fmtDateKo(gp.createdAt) : '—'} mono />
          <Row
            label="K-AC 인증"
            value={
              gp?.gpKacVerified ? (
                <Pill tone="success" dot>
                  인증 완료 · {gp.gpKacAt ? fmtDateKo(gp.gpKacAt) : '날짜 없음'}
                </Pill>
              ) : (
                <Pill tone="warn" dot>
                  미인증
                </Pill>
              )
            }
          />
          <RowAction label="비밀번호" actionLabel="변경" />
          <RowAction label="2FA" actionLabel="설정" valueText="OFF" />
        </SettingsSection>

        <SettingsSection eyebrow="NOTIFICATIONS" title="알림 설정">
          <ToggleRow label="신규 LP 약정 알림" workspace="gp" prefKey="gpNewCommit" on={toggles.gpNewCommit} />
          <ToggleRow label="LP 메시지 (Q&A)" workspace="gp" prefKey="gpLpQna" on={toggles.gpLpQna} />
          <ToggleRow label="49인 한도 임박 (45명)" workspace="gp" prefKey="gp49Threshold" on={toggles.gp49Threshold} />
          <ToggleRow label="컴플라이언스 경고" workspace="gp" prefKey="gpComplianceWarn" on={toggles.gpComplianceWarn} />
          <ToggleRow label="분기 IR 발송 리마인더" workspace="gp" prefKey="gpIrReminder" on={toggles.gpIrReminder} />
          <ToggleRow label="플랫폼 공지" workspace="gp" prefKey="gpPlatformNotice" on={toggles.gpPlatformNotice} />
        </SettingsSection>

        <SettingsSection eyebrow="SLA & PERMISSIONS" title="SLA · 권한">
          <Row label="LP 응답 SLA" value={`${gp?.gpResponseSlaHours ?? 48}시간 이내`} mono />
          <RowAction label="LP-facing 페이지" actionLabel="편집" valueText="공개됨" />
          <Row label="과거 투자 disclose 정책" value={<Pill tone="lavender">선택 disclose</Pill>} />
        </SettingsSection>

        <SettingsSection eyebrow="LEGAL" title="정책 동의 · 약관">
          <PolicyRow label="플랫폼 이용약관" version="v3.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow label="개인정보처리방침" version="v3.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow label="GP 운용 정책" version="v2.1" agreedAt={new Date('2026-03-22')} />
          <PolicyRow label="청약권유 가이드라인" version="v1.4" agreedAt={new Date('2026-04-08')} />
        </SettingsSection>

        <SettingsSection eyebrow="BILLING" title="세금계산서 정보">
          <Row label="사업자명" value="—" />
          <Row label="사업자번호" value="—" mono />
          <Row label="대표자" value={gp?.name ?? '—'} />
          <Row label="발급 이메일" value="—" mono />
          <div className="px-4 py-3 flex justify-end">
            <Button variant="secondary" size="sm">
              사업자 정보 등록 / 수정
            </Button>
          </div>
        </SettingsSection>

        <SettingsSection eyebrow="DANGER" title="계정 위험 영역">
          <RowAction
            label="계정 일시 비활성화"
            actionLabel="비활성화"
            danger
            valueText="진행 중 펀드가 있으면 차단"
          />
        </SettingsSection>
      </div>
    </>
  );
}
