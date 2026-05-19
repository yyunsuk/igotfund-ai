// 청약권유 자본시장법 위반 키워드 스캐너 — pure 함수.
// PRD v0.3 Step 5 — Fund Wizard에서 critical 발견 시 forward 차단·서버 측 재검증.
import { describe, it, expect } from 'vitest';
import { scanSuasionText } from '@/app/admin/lp-crm/_lib/suasion-scan';

describe('scanSuasionText', () => {
  it('빈 텍스트는 통과 (issues 0, riskScore 0)', () => {
    const r = scanSuasionText('');
    expect(r.issues).toHaveLength(0);
    expect(r.riskScore).toBe(0);
    expect(r.ok).toBe(true);
  });

  it('일반 문구는 통과', () => {
    const r = scanSuasionText('본 펀드는 AI Agent 도메인 분산 펀드입니다.');
    expect(r.issues).toHaveLength(0);
    expect(r.ok).toBe(true);
  });

  it('"원금 보장"은 critical로 감지', () => {
    const r = scanSuasionText('원금 보장 약속드립니다');
    const c = r.issues.find((i) => i.severity === 'critical');
    expect(c).toBeDefined();
    expect(c?.phrase).toContain('원금');
    expect(r.ok).toBe(false);
  });

  it('"수익 보장"도 critical', () => {
    const r = scanSuasionText('연 12% 수익 보장');
    expect(r.issues.some((i) => i.severity === 'critical')).toBe(true);
  });

  it('"연 X% 보장"·"연 X% 확정" 패턴 critical', () => {
    const a = scanSuasionText('연 10% 이상 보장 가능합니다');
    const b = scanSuasionText('연 8% 확정 수익');
    expect(a.issues.some((i) => i.severity === 'critical')).toBe(true);
    expect(b.issues.some((i) => i.severity === 'critical')).toBe(true);
  });

  it('"고수익"은 high', () => {
    const r = scanSuasionText('고수익 도전');
    expect(r.issues.some((i) => i.severity === 'high')).toBe(true);
  });

  it('하나의 텍스트에 여러 위반이 모두 issue로 누적', () => {
    const r = scanSuasionText('원금 보장 + 고수익 + 무조건 성공');
    const sev = r.issues.map((i) => i.severity);
    expect(sev).toContain('critical');
    expect(sev).toContain('high');
  });

  it('riskScore는 critical 1개만으로도 30 이상 (forward 차단 임계)', () => {
    const r = scanSuasionText('원금 보장');
    expect(r.riskScore).toBeGreaterThanOrEqual(30);
    expect(r.ok).toBe(false);
  });
});
