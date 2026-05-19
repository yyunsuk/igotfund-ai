// LP 도움말 — FAQ + 조특법 16조 가이드 + 카톡 1:1 상담.

import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MemoNote } from '@/components/ui/memo-note';

export const dynamic = 'force-dynamic';

interface FaqEntry {
  q: string;
  a: string;
}

interface FaqGroup {
  category: string;
  items: FaqEntry[];
}

const FAQS: FaqGroup[] = [
  {
    category: '약정·KYC',
    items: [
      {
        q: '최소 약정 금액은?',
        a: '펀드별로 다릅니다. Blind Pool은 일반적으로 ₩3천만, Per-Deal SPV는 ₩2천만부터 가능합니다. 각 펀드 페이지에서 확인하세요.',
      },
      {
        q: 'K-AC 전문개인투자자 인증은 어떻게 받나요?',
        a: '최근 2년 평균 소득 1억 이상 또는 금융자산 5억 이상이면 신청 가능. 설정 → KYC에서 NICE 본인인증 후 자동 검증됩니다.',
      },
      {
        q: '49인 한도는 어떻게 카운트되나요?',
        a: '입금 완료(FUNDED) 시점에 한도 카운터가 증가합니다. 49명 도달 즉시 신규 약정 자동 차단.',
      },
    ],
  },
  {
    category: '세제·환급',
    items: [
      {
        q: '조특법 16조 10% 소득공제는 자동인가요?',
        a: '예. 출자 입금 완료 후 5월 종합소득세 신고 시 자동 반영. 환급액은 분배 캐시 페이지에서 미리 확인 가능.',
      },
      {
        q: '연간 환급 한도는?',
        a: '소득공제 5천만원 / 세액공제는 본인 한계세율 기준. 한계세율 38.5%면 ₩5천만 × 0.385 = 약 ₩1,925만 환급.',
      },
      {
        q: '3년 보유 요건을 못 채우면 어떻게 되나요?',
        a: '소득공제 환급액 환수. 단, secondary 매도 시 GP 승인 + 매수자 K-AC 자격이면 양도세 비과세 유지.',
      },
    ],
  },
  {
    category: '분배·exit',
    items: [
      {
        q: 'RBI 분배는 언제 들어오나요?',
        a: '매물 매출에서 매월 일정 비율 자동 회수. 평균 분기 1회 정산되며, 분배 캐시 페이지에서 다음 예정일 확인 가능.',
      },
      {
        q: 'cap 한도는 1.5x인데 그 이상은 어떻게?',
        a: 'cap 초과분은 LP 80% / GP carry 20% 분배. 시뮬레이터에서 다양한 매각가 시나리오를 미리 확인하세요.',
      },
      {
        q: '매물이 wind-down 되면 LP 원금은?',
        a: '청산우선 1x non-participating 구조 — 잔여 자산 매각 시 LP 원금 우선 회수. 손실 가능.',
      },
    ],
  },
  {
    category: 'GP·매물',
    items: [
      {
        q: 'GP를 어떻게 평가하나요?',
        a: 'K-AC 인증 + 트랙레코드 + 응답 SLA + LP NPS + 과거 exit 배수. /investor/gp-market에서 비교 가능.',
      },
      {
        q: 'Try-Before-Invest는 뭔가요?',
        a: '펀드가 검토 중인 매물의 1분 데모를 약정 LP가 직접 사용해보는 기능. anonymized 단계에서는 회사명 미공개.',
      },
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <TopBar workspace="lp" breadcrumbs={['investor', '도움말']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[900px] mx-auto w-full">
        <MemoNote>도움말 · FAQ</MemoNote>
        <h1 className="t-display-md mt-5">자주 묻는 질문</h1>
        <p className="t-subhead mt-3">
          답을 찾지 못했다면 카톡 1:1 상담으로 GP·운영팀에 직접 문의하세요.
        </p>

        {/* 1:1 상담 hero */}
        <Card className="mt-8 p-6 border-[rgba(255,184,0,0.4)] bg-[rgba(255,184,0,0.04)]">
          <div className="flex items-start gap-4 flex-wrap">
            <div className="h-12 w-12 rounded-xl bg-[var(--try-amber)] flex items-center justify-center text-white text-[20px] font-bold shrink-0">
              ◆
            </div>
            <div className="flex-1 min-w-[240px]">
              <div className="t-eyebrow text-[var(--try-amber)]">FASTEST</div>
              <h2 className="t-card-title mt-1">카톡 1:1 상담</h2>
              <p className="mt-2 text-[13px] text-[var(--ink-muted)]">
                평균 응답 8분. 조특법·세제·매물 검토 등 어떤 질문도 가능.
              </p>
            </div>
            <Button variant="primary" size="md">
              카톡 상담 시작
            </Button>
          </div>
        </Card>

        {/* 조특법 16조 가이드 */}
        <Card className="mt-6 p-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-lg bg-[var(--success-soft)] flex items-center justify-center mono text-[var(--success)] text-[16px] font-semibold shrink-0">
              ✓
            </div>
            <div className="flex-1">
              <div className="t-eyebrow text-[var(--success)]">조특법 16조 핵심 가이드</div>
              <h3 className="t-card-title mt-1">10% 소득공제 + 5천만원 한도 한눈에</h3>
              <ul className="mt-4 space-y-2 text-[13px] text-[var(--ink-muted)]">
                <li className="flex gap-3">
                  <span className="mono text-[var(--success)] mt-0.5">①</span>
                  <span>벤처조합·창투조합 출자분의 <strong className="text-[var(--ink)]">10%</strong>를 종합소득금액에서 공제</span>
                </li>
                <li className="flex gap-3">
                  <span className="mono text-[var(--success)] mt-0.5">②</span>
                  <span>연간 공제 한도 <strong className="text-[var(--ink)]">5천만원</strong> (이월 가능)</span>
                </li>
                <li className="flex gap-3">
                  <span className="mono text-[var(--success)] mt-0.5">③</span>
                  <span><strong className="text-[var(--ink)]">3년 이상 보유</strong> 시 환수 대상 아님</span>
                </li>
                <li className="flex gap-3">
                  <span className="mono text-[var(--success)] mt-0.5">④</span>
                  <span>5월 종합소득세 신고 시 <strong className="text-[var(--ink)]">자동 반영</strong> — 별도 신청 불필요</span>
                </li>
                <li className="flex gap-3">
                  <span className="mono text-[var(--success)] mt-0.5">⑤</span>
                  <span>3년 후 secondary 매도 시 K-AC 매수자 매칭 시 <strong className="text-[var(--ink)]">양도세 비과세</strong></span>
                </li>
              </ul>
            </div>
          </div>
        </Card>

        {/* FAQ */}
        <section className="mt-10">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">FAQ</div>
          <div className="space-y-6">
            {FAQS.map((g) => (
              <div key={g.category}>
                <div className="flex items-baseline gap-2 mb-2">
                  <Pill tone="lavender">{g.category}</Pill>
                  <span className="t-caption text-[var(--ink-tertiary)]">
                    {g.items.length}건
                  </span>
                </div>
                <Card className="p-2">
                  <ul className="divide-y divide-[var(--hairline)]">
                    {g.items.map((f, i) => (
                      <li key={i} className="px-4 py-4">
                        <div className="flex items-start gap-3">
                          <span className="mono text-[14px] font-semibold text-[var(--primary)] mt-0.5 shrink-0">
                            Q
                          </span>
                          <h4 className="text-[14px] font-semibold text-[var(--ink)]">{f.q}</h4>
                        </div>
                        <div className="mt-2 flex items-start gap-3">
                          <span className="mono text-[13px] text-[var(--ink-tertiary)] mt-0.5 shrink-0">
                            A
                          </span>
                          <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">{f.a}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            ))}
          </div>
        </section>

        {/* 추가 채널 */}
        <Card className="mt-10 p-6">
          <div className="t-eyebrow text-[var(--ink-tertiary)] mb-3">기타 문의 채널</div>
          <div className="grid sm:grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3">
              <div className="font-medium text-[var(--ink)]">이메일</div>
              <div className="mono text-[12px] text-[var(--ink-muted)] mt-1">help@igotfund.io</div>
              <div className="t-caption text-[var(--ink-tertiary)] mt-1">SLA 영업일 기준 24h</div>
            </div>
            <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3">
              <div className="font-medium text-[var(--ink)]">전화 (긴급)</div>
              <div className="mono text-[12px] text-[var(--ink-muted)] mt-1">02-XXX-XXXX</div>
              <div className="t-caption text-[var(--ink-tertiary)] mt-1">평일 10:00 ~ 18:00</div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
