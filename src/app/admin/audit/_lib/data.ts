// audit/_lib/data.ts — K-AC 자격 + 교육 이수 history (mock)
// 실제 K-AC(한국벤처투자협회 전문개인투자자) 자격은 2년 갱신 의무.
// 교육 이수 model이 schema에 없으므로 mock — 추후 EducationRecord model 추가 시 prisma 연동.

export interface EducationRecord {
  id: string;
  date: Date;
  organizer: string;
  subject: string;
  hours: number;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'CANCELLED';
}

export interface UpcomingEducation {
  id: string;
  title: string;
  organizer: string;
  scheduledAt: Date;
  hours: number;
  remainingSeats: number;
  totalSeats: number;
}

// K-AC 자격 갱신 주기 (년)
export const KAC_VALID_YEARS = 2;

export function kacExpireDate(kacAt: Date | null | undefined): Date | null {
  if (!kacAt) return null;
  return new Date(kacAt.getTime() + KAC_VALID_YEARS * 365 * 86_400_000);
}

export function daysUntil(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / 86_400_000);
}

export type KacRenewalTone = 'safe' | 'warn' | 'danger';

export function kacRenewalTone(daysLeft: number | null): KacRenewalTone {
  if (daysLeft == null) return 'danger';
  if (daysLeft <= 30) return 'danger';
  if (daysLeft <= 90) return 'warn';
  return 'safe';
}

// ─── 교육 이수 mock data (정한울 GP 기준 5~7건) ────────────────────────────
export function getEducationHistory(): EducationRecord[] {
  return [
    {
      id: 'edu-1',
      date: new Date('2025-03-10'),
      organizer: '한국벤처투자',
      subject: 'GP 컴플라이언스 기초',
      hours: 8,
      status: 'COMPLETED',
    },
    {
      id: 'edu-2',
      date: new Date('2025-05-22'),
      organizer: '한국벤처투자협회',
      subject: 'K-AC 전문개인투자자 정기 보수교육',
      hours: 6,
      status: 'COMPLETED',
    },
    {
      id: 'edu-3',
      date: new Date('2025-08-04'),
      organizer: '금융투자교육원',
      subject: '자본시장법·청약권유 규제 실무',
      hours: 4,
      status: 'COMPLETED',
    },
    {
      id: 'edu-4',
      date: new Date('2025-11-18'),
      organizer: '한국벤처투자',
      subject: 'AML·KYC 강화 교육',
      hours: 4,
      status: 'COMPLETED',
    },
    {
      id: 'edu-5',
      date: new Date('2026-02-09'),
      organizer: '한국벤처투자협회',
      subject: 'RBI·Waterfall 분배 시뮬레이션',
      hours: 6,
      status: 'COMPLETED',
    },
    {
      id: 'edu-6',
      date: new Date('2026-04-21'),
      organizer: '한국벤처투자',
      subject: '49인 한도·6개월 합산 사례 연구',
      hours: 4,
      status: 'COMPLETED',
    },
  ];
}

export function getUpcomingEducation(): UpcomingEducation {
  return {
    id: 'edu-upcoming',
    title: '2026-Q3 GP 정기 교육',
    organizer: '한국벤처투자협회',
    scheduledAt: new Date('2026-08-19'),
    hours: 8,
    remainingSeats: 12,
    totalSeats: 40,
  };
}

// 자격 갱신 timeline 단계
export interface RenewalStep {
  id: string;
  label: string;
  caption: string;
  date: Date | null;
  state: 'done' | 'current' | 'upcoming';
}

export function buildRenewalTimeline(kacAt: Date | null | undefined): RenewalStep[] {
  if (!kacAt) {
    return [
      {
        id: 'step-init',
        label: '인증 신청 필요',
        caption: 'K-AC 인증 절차를 시작하세요.',
        date: null,
        state: 'current',
      },
    ];
  }
  const expireAt = kacExpireDate(kacAt)!;
  const oneYear = new Date(kacAt.getTime() + 365 * 86_400_000);
  const renewalOpen = new Date(expireAt.getTime() - 90 * 86_400_000);
  const now = Date.now();

  function stateFor(d: Date): 'done' | 'current' | 'upcoming' {
    if (d.getTime() < now - 30 * 86_400_000) return 'done';
    if (d.getTime() < now + 30 * 86_400_000) return 'current';
    return 'upcoming';
  }

  return [
    {
      id: 'step-1',
      label: '인증 완료',
      caption: 'K-AC 전문개인투자자 등록',
      date: kacAt,
      state: 'done',
    },
    {
      id: 'step-2',
      label: '1년차',
      caption: '중간 보수교육 권장',
      date: oneYear,
      state: stateFor(oneYear),
    },
    {
      id: 'step-3',
      label: '갱신 신청 개시',
      caption: '만료 90일 전 갱신 가능',
      date: renewalOpen,
      state: stateFor(renewalOpen),
    },
    {
      id: 'step-4',
      label: '2년차 만료',
      caption: '재인증 완료 필요',
      date: expireAt,
      state: stateFor(expireAt),
    },
    {
      id: 'step-5',
      label: '재인증',
      caption: '갱신 완료 시 +2년 연장',
      date: new Date(expireAt.getTime() + 14 * 86_400_000),
      state: 'upcoming',
    },
  ];
}
