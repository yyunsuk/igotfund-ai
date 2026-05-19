// 청약권유 텍스트의 자본시장법 위반 키워드 감지 — pure 함수 (서버/클라 양쪽 안전).
// 정규식은 모듈 로드 시 1회 컴파일 후 lastIndex를 매 호출마다 0으로 리셋 — race 회피 + GC 압력 제거.

export interface SuasionScanIssue {
  phrase: string;
  start: number;
  end: number;
  severity: 'critical' | 'high' | 'medium';
  reason: string;
}

export interface SuasionScanResult {
  riskScore: number;
  ok: boolean;
  issues: SuasionScanIssue[];
  suggestion: string;
}

const FORBIDDEN: { re: RegExp; severity: SuasionScanIssue['severity']; reason: string }[] = [
  { re: /원금\s*보장/g, severity: 'critical', reason: '"원금 보장" — 자본시장법상 금지 표현 (유사수신)' },
  { re: /수익\s*보장/g, severity: 'critical', reason: '"수익 보장" — 확정수익 약속 금지' },
  { re: /확실(한)?\s*수익/g, severity: 'critical', reason: '"확실한 수익" — 확정수익 약속 금지' },
  { re: /손실\s*없(음|이)/g, severity: 'critical', reason: '"손실 없음" — 위험성 은폐 금지' },
  { re: /연\s*\d+%\s*(이상)?\s*(보장|확정)/g, severity: 'critical', reason: '연 X% 보장/확정 표현 금지' },
  { re: /고수익/g, severity: 'high', reason: '"고수익" — 객관적 비교 없는 표현, 공정 거래법 위반 가능성' },
  { re: /절대\s*(손실|실패)/g, severity: 'high', reason: '"절대 ~" — 단정적 표현' },
  { re: /무조건/g, severity: 'high', reason: '"무조건" — 단정적 표현' },
  { re: /최소\s*\d+%/g, severity: 'medium', reason: '최소 수익률 명시 — 보장으로 해석 가능' },
  { re: /놓치면\s*(후회|손해)/g, severity: 'medium', reason: '공포 마케팅 — 자제 권장' },
  { re: /지금\s*(아니면|만)/g, severity: 'medium', reason: '시간 압박 마케팅 — 자제 권장' },
];

const SEVERITY_WEIGHT = { critical: 35, high: 18, medium: 8 };

export function scanSuasionText(text: string): SuasionScanResult {
  const issues: SuasionScanIssue[] = [];
  for (const p of FORBIDDEN) {
    p.re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = p.re.exec(text)) !== null) {
      issues.push({
        phrase: match[0],
        start: match.index,
        end: match.index + match[0].length,
        severity: p.severity,
        reason: p.reason,
      });
    }
  }
  const seen = new Set<number>();
  const unique = issues.filter((i) => {
    if (seen.has(i.start)) return false;
    seen.add(i.start);
    return true;
  });
  const riskScore = Math.min(
    100,
    unique.reduce((s, i) => s + SEVERITY_WEIGHT[i.severity], 0),
  );
  return {
    riskScore,
    ok: riskScore < 30 && !unique.some((i) => i.severity === 'critical'),
    issues: unique.sort((a, b) => a.start - b.start),
    suggestion:
      riskScore === 0
        ? '문제 없음 — 발송 가능'
        : riskScore < 30
          ? '경미한 표현이 있으나 발송 가능'
          : '강한 표현이 감지되었습니다. 수정 후 다시 검수하세요.',
  };
}
