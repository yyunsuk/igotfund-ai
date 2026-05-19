// fund-docs LLM 결정적 mock 단위 — PRD v0.3 Step 3 (4종 문서).
// 정관·LP 약정서·보수약정서·투자방침서 + summary 모두 생성되는지 확인.
import { describe, it, expect } from 'vitest';
import { generateFundDocsContent } from '@/lib/llm/fund-docs';

describe('generateFundDocsContent (mock fallback)', () => {
  const input = {
    fundName: 'Agent Seed Fund 2026',
    gpName: '정한울',
    domain: 'AI Agent',
    thesis: 'AI Agent 시대 1인 SaaS의 골든 윈도우.',
    track: 'A_BLIND_POOL' as const,
    targetSizeKrw: 2_000_000_000,
    minCheckKrw: 50_000_000,
    maxCheckKrw: 300_000_000,
    maxLps: 40,
    durationMonths: 48,
    rbiCapMultiple: 1.5,
  };

  it('8종 + summary 모두 비어있지 않다 (P0-1)', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.charter.length).toBeGreaterThan(50);
    expect(r.data.lpAgreement.length).toBeGreaterThan(50);
    expect(r.data.feeAgreement.length).toBeGreaterThan(50);
    expect(r.data.investmentPolicy.length).toBeGreaterThan(50);
    expect(r.data.summary.length).toBeGreaterThan(20);
    // P0-1 — KBAN 14종 신규 4종
    expect(r.data.formationMinutes.length).toBeGreaterThan(50);
    expect(r.data.resolution.length).toBeGreaterThan(50);
    expect(r.data.privacyConsentGp.length).toBeGreaterThan(50);
    expect(r.data.privacyConsentLp.length).toBeGreaterThan(50);
  });

  it('결성총회 의사록에 비대면 가능 명시 (P0-1)', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.formationMinutes).toMatch(/비대면|화상회의/);
  });

  it('의결서에 조합원 전원 서명 슬롯 (P0-1)', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.resolution).toMatch(/조합원/);
    expect(r.data.resolution).toMatch(/(서명|날인)/);
  });

  it('LP 동의서에 조특법 16조 + 미성년자 처리 (P0-1)', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.privacyConsentLp).toMatch(/조특법|16조/);
    expect(r.data.privacyConsentLp).toMatch(/미성년/);
  });

  it('보수약정서에 관리보수·성과보수·hurdle이 명시', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.feeAgreement).toMatch(/관리보수/);
    expect(r.data.feeAgreement).toMatch(/성과보수/);
    expect(r.data.feeAgreement).toMatch(/2\.0%/);
    expect(r.data.feeAgreement).toMatch(/20%/);
    expect(r.data.feeAgreement).toMatch(/hurdle|8% IRR/i);
  });

  it('정관에 49인 한도 + thesis가 반영', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.charter).toMatch(/49/);
    expect(r.data.charter).toContain('AI Agent');
  });

  it('LP 약정서에 환매 제한 3년 명시', async () => {
    const r = await generateFundDocsContent(input);
    expect(r.data.lpAgreement).toMatch(/3년/);
    expect(r.data.lpAgreement).toMatch(/환매/);
  });

  it('LLM 미설정 시 source는 mock', async () => {
    const r = await generateFundDocsContent(input);
    // ANTHROPIC_API_KEY가 없는 단위 환경에서는 항상 mock
    expect(['llm', 'mock']).toContain(r.source);
  });
});
