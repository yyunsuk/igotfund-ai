// P0-5 — 표준규약(정관) 컴플라이언스 검증.
//
// 출처: KBAN 「개인투자조합 규약 및 등록 매뉴얼」(2023.12) — 규약 작성 시 유의사항 p.3-4.
// pure functions — client/server 양쪽에서 재사용. evalForward + createFundFromWizard 진입 시 호출.

export interface CharterIssue {
  severity: 'critical' | 'warn';
  code: string;
  message: string;
  field: string;
}

export interface CharterInput {
  name: string;
  targetSize: number; // KRW
  minCheck: number; // KRW, 1좌 금액으로 사용
  durationMonths: number;
  gpCommittedKrw?: number; // P1-5 — 미정 시 검증 skip
}

// KBAN 매뉴얼 p.3: 사용 불가능한 조합명.
const FORBIDDEN_NAME = /(벤처투자조합|신기술사업투자조합|홀딩스|파트너스|인베스트먼트)/;

// 첫 글자 한글 (자/모음 결합 음절). KBAN 매뉴얼 p.3 "첫 글자는 한글".
const STARTS_WITH_HANGUL = /^[가-힣]/;

// KBAN 표준규약 제8조①
const MIN_UNIT_KRW = 1_000_000;
// KBAN 표준규약 제8조②
const MIN_TOTAL_KRW = 100_000_000;
// KBAN 표준규약 제14조
const MIN_DURATION_MONTHS = 60;
// KBAN 표준규약 제9조 (2023.12 매뉴얼 — 기존 5%에서 3%로 완화)
const MIN_GP_STAKE = 0.03;

export function validateCharterCompliance(input: CharterInput): CharterIssue[] {
  const issues: CharterIssue[] = [];

  // 조합명 — 빈값
  const trimmedName = input.name.trim();
  if (trimmedName.length < 2) {
    issues.push({
      severity: 'critical',
      code: 'NAME_TOO_SHORT',
      message: '조합명을 2자 이상 입력하세요.',
      field: 'name',
    });
  } else {
    // 첫 글자 한글
    if (!STARTS_WITH_HANGUL.test(trimmedName)) {
      issues.push({
        severity: 'critical',
        code: 'NAME_KO_FIRST',
        message: '조합명의 첫 글자는 한글이어야 합니다 (KBAN 매뉴얼 p.3).',
        field: 'name',
      });
    }
    // 금지 명칭
    const forbidden = trimmedName.match(FORBIDDEN_NAME);
    if (forbidden) {
      issues.push({
        severity: 'critical',
        code: 'NAME_FORBIDDEN',
        message: `"${forbidden[0]}" 명칭 사용 불가 — 벤처투자조합·신기술사업투자조합·홀딩스·파트너스·인베스트먼트 (KBAN 매뉴얼 p.3).`,
        field: 'name',
      });
    }
  }

  // 출자 1좌 100만원 이상 (제8조①)
  if (input.minCheck < MIN_UNIT_KRW) {
    issues.push({
      severity: 'critical',
      code: 'MIN_UNIT',
      message: `출자 1좌의 금액은 ${MIN_UNIT_KRW.toLocaleString()}원 이상이어야 합니다 (KBAN 표준규약 제8조①).`,
      field: 'minCheck',
    });
  }

  // 출자금 총액 1억원 이상 (제8조②)
  if (input.targetSize < MIN_TOTAL_KRW) {
    issues.push({
      severity: 'critical',
      code: 'MIN_TOTAL',
      message: `출자금 총액은 ${MIN_TOTAL_KRW.toLocaleString()}원 이상이어야 합니다 (KBAN 표준규약 제8조②).`,
      field: 'targetSize',
    });
  }

  // 존속기간 5년 이상 (제14조)
  if (input.durationMonths < MIN_DURATION_MONTHS) {
    issues.push({
      severity: 'critical',
      code: 'MIN_DURATION',
      message: `존속기간은 ${MIN_DURATION_MONTHS}개월(5년) 이상이어야 합니다 (KBAN 표준규약 제14조).`,
      field: 'durationMonths',
    });
  }

  // GP 출자비중 ≥ 3% (제9조) — gpCommittedKrw가 명시된 경우만 검증
  if (
    input.gpCommittedKrw !== undefined &&
    input.targetSize > 0 &&
    input.gpCommittedKrw / input.targetSize < MIN_GP_STAKE
  ) {
    const pct = ((input.gpCommittedKrw / input.targetSize) * 100).toFixed(2);
    issues.push({
      severity: 'critical',
      code: 'MIN_GP_STAKE',
      message: `GP 출자비중이 ${pct}% — 출자금 총액의 ${(MIN_GP_STAKE * 100).toFixed(1)}% 이상이어야 합니다 (KBAN 표준규약 제9조).`,
      field: 'gpCommittedKrw',
    });
  }

  return issues;
}

/** critical 1건이라도 있으면 결성 차단. */
export function hasCriticalIssue(issues: CharterIssue[]): boolean {
  return issues.some((i) => i.severity === 'critical');
}

/** 첫 critical 사유 (UI 가드 표시용). */
export function firstCriticalMessage(issues: CharterIssue[]): string | null {
  return issues.find((i) => i.severity === 'critical')?.message ?? null;
}
