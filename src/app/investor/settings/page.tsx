// FR-I-01 · LP 설정 — 개인정보·KYC·알림·세무·정책 동의.

import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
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
import { getCurrentLpId } from '@/lib/current-user';
import { mergeToggles } from '@/lib/preferences';

export const dynamic = 'force-dynamic';

const LP_DEFAULTS = {
  lpNewMatch: true,
  lpGpMsg: true,
  lpIr: true,
  lpDist: true,
  lpRefund: true,
  lp49Threshold: false,
  lpCommunity: false,
  lpPlatformNotice: false,
};

export default async function LpSettingsPage() {
  const lpId = await getCurrentLpId();
  const lp = lpId ? await prisma.user.findUnique({
    where: { id: lpId },
    select: {
      name: true,
      email: true,
      lpKycPassed: true,
      lpKycAt: true,
      lpTaxRate: true,
      lpQualified: true,
      createdAt: true,
      preference: true,
    },
  }) : null;
  const toggles = mergeToggles(lp?.preference, LP_DEFAULTS);

  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '설정']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[900px] mx-auto w-full">
        <MemoNote>FR-I-01 · LP 설정</MemoNote>
        <h1 className="t-display-md mt-5">설정</h1>
        <p className="t-subhead mt-3">개인정보·KYC·알림·세무·정책 동의.</p>

        <SettingsSection eyebrow="ACCOUNT" title="계정 정보">
          <Row label="이름" value={lp?.name ?? '—'} />
          <Row label="이메일" value={lp?.email ?? '—'} mono />
          <Row label="가입일" value={lp?.createdAt ? fmtDateKo(lp.createdAt) : '—'} mono />
          <RowAction label="비밀번호" actionLabel="변경" />
          <RowAction label="2FA" actionLabel="설정" valueText="OFF" />
        </SettingsSection>

        <SettingsSection eyebrow="KYC" title="본인인증 · 적격 LP">
          <Row
            label="NICE 본인인증"
            value={
              lp?.lpKycPassed ? (
                <Pill tone="success" dot>
                  통과 · {lp.lpKycAt ? fmtDateKo(lp.lpKycAt) : '날짜 없음'}
                </Pill>
              ) : (
                <Pill tone="warn" dot>
                  미인증 — 약정 전 필수
                </Pill>
              )
            }
          />
          <Row
            label="K-AC 전문개인투자자"
            value={
              lp?.lpQualified ? (
                <Pill tone="success" dot>적격</Pill>
              ) : (
                <Pill tone="neutral">일반 투자자</Pill>
              )
            }
          />
          <RowAction
            label="K-AC 인증 신청"
            actionLabel="신청"
            valueText="소득 1억 이상 · 금융자산 5억 이상 — 5단계 약 5분"
            href="/investor/kac/apply"
          />
        </SettingsSection>

        <SettingsSection eyebrow="TAX" title="세무 정보 (자동 환급)">
          <Row
            label="한계세율"
            value={lp?.lpTaxRate ? `${(lp.lpTaxRate * 100).toFixed(1)}%` : '—'}
            mono
          />
          <Row
            label="조특법 16조 적용"
            value={<Pill tone="success" dot>10% 소득공제 자동</Pill>}
          />
          <Row label="환급 한도" value="연 ₩5천만 (이월 가능)" mono />
          <RowAction label="세무 정보 편집" actionLabel="수정" />
        </SettingsSection>

        <SettingsSection eyebrow="NOTIFICATIONS" title="알림 설정">
          <ToggleRow label="신규 펀드 매칭 (관심 도메인)" workspace="lp" prefKey="lpNewMatch" on={toggles.lpNewMatch} />
          <ToggleRow label="GP 메시지" workspace="lp" prefKey="lpGpMsg" on={toggles.lpGpMsg} />
          <ToggleRow label="분기 IR 발송" workspace="lp" prefKey="lpIr" on={toggles.lpIr} />
          <ToggleRow label="RBI 분배 알림" workspace="lp" prefKey="lpDist" on={toggles.lpDist} />
          <ToggleRow label="환급 신고 완료" workspace="lp" prefKey="lpRefund" on={toggles.lpRefund} />
          <ToggleRow label="49인 한도 임박 (관심 펀드)" workspace="lp" prefKey="lp49Threshold" on={toggles.lp49Threshold} />
          <ToggleRow label="LP 커뮤니티 활동" workspace="lp" prefKey="lpCommunity" on={toggles.lpCommunity} />
          <ToggleRow label="플랫폼 공지" workspace="lp" prefKey="lpPlatformNotice" on={toggles.lpPlatformNotice} />
        </SettingsSection>

        <SettingsSection eyebrow="LEGAL" title="정책 동의 · 약관">
          <PolicyRow label="플랫폼 이용약관" version="v3.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow label="개인정보처리방침" version="v3.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow label="LP 위험고지서" version="v2.0" agreedAt={new Date('2026-02-14')} />
          <PolicyRow
            label="청약권유 수신 동의 (선택)"
            version="v1.0"
            agreedAt={new Date('2026-03-08')}
          />
        </SettingsSection>

        <SettingsSection eyebrow="DATA" title="개인정보 통제">
          <RowAction label="개인정보 다운로드" actionLabel="요청" valueText="GDPR · 30일 내" />
          <RowAction label="활동 로그 다운로드" actionLabel="요청" />
        </SettingsSection>

        <SettingsSection eyebrow="DANGER" title="계정 위험 영역">
          <RowAction
            label="계정 일시 비활성화"
            actionLabel="비활성화"
            danger
            valueText="lock-up 중인 약정이 있으면 차단"
          />
        </SettingsSection>
      </div>
    </>
  );
}
