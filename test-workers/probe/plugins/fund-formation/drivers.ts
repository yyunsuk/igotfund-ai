/**
 * fund-formation drivers — actions invoked inside scenario.steps[].act.
 */
import type { Driver } from '../../core/types';
import { scanSuasionText } from '../../../../src/app/admin/lp-crm/_lib/suasion-scan';
import { seatTone, FORTY_NINE_HARD_LIMIT } from '../../../../src/lib/forty-nine/check';
import { shortHash, LEGAL_AUDIT_ACTIONS } from '../../../../src/lib/legal/hash';
import { prisma, probeSlug, PROBE_MARKER } from './lib';

/**
 * 청약권유 텍스트를 자본시장법 규제 스캐너에 통과.
 * Returns the full scan result so assertions can drill into issues/score.
 */
export const scanSuasion: Driver<{ text: string }> = async (_ctx, p) => {
  return scanSuasionText(p.text);
};

/**
 * 49인 잔여석 → tone 매핑. UI / 서버 양쪽에서 같은 헬퍼를 쓰는지 확인.
 */
export const computeSeatTone: Driver<{ remaining: number }> = async (_ctx, p) => {
  return { remaining: p.remaining, tone: seatTone(p.remaining), hardLimit: FORTY_NINE_HARD_LIMIT };
};

/**
 * 결성 위저드의 LegalDocument 5종 + 해시 체인을 Prisma로 직접 영속화.
 * 위저드의 서버 액션 본문과 동일한 형태로 row를 만들어 다운스트림(KVIC·legal page)
 * 이 정상 동작하는지 검증한다.
 */
export const seedFundWithDocs: Driver<{
  gpEmail: string;
  fundName?: string;
}> = async (ctx, p) => {
  const db = prisma();
  const gp = await db.user.findUnique({ where: { email: p.gpEmail }, select: { id: true } });
  if (!gp) throw new Error(`GP not found: ${p.gpEmail}`);

  const fundName = p.fundName ?? `${PROBE_MARKER}-fund-${Date.now().toString(36)}`;
  const slug = probeSlug('fund');

  const fund = await db.fund.create({
    data: {
      name: fundName,
      slug,
      domain: 'AI Agent',
      thesis: `${PROBE_MARKER} thesis — AI 1인 SaaS 분산투자.`,
      track: 'A_BLIND_POOL',
      status: 'RAISING',
      targetSize: 2_000_000_000n,
      raisedAmount: 0n,
      minCheck: 50_000_000n,
      maxCheck: 300_000_000n,
      targetCloseAt: new Date(Date.now() + 28 * 24 * 3600_000),
      durationMonths: 48,
      maxLps: 20,
      rbiCapMultiple: 1.5,
      gpId: gp.id,
    },
    select: { id: true, slug: true, name: true },
  });

  const bodies = {
    charter: `${PROBE_MARKER} 정관 본문`,
    lp: `${PROBE_MARKER} LP 약정서 본문`,
    fee: `${PROBE_MARKER} 보수약정서 본문`,
    policy: `${PROBE_MARKER} 투자방침서 본문`,
    receipt: `${PROBE_MARKER} 출자확인서 템플릿`,
  };
  const seeds = [
    { cat: 'CHARTER', name: `${fund.name} 정관 (DRAFT)`, ver: 'v1.0-ai', body: bodies.charter, kind: LEGAL_AUDIT_ACTIONS.CHARTER_CREATED },
    { cat: 'LP_AGREEMENT', name: `${fund.name} LP 약정서 (DRAFT)`, ver: 'v1.0-ai', body: bodies.lp, kind: LEGAL_AUDIT_ACTIONS.LP_AGREEMENT_CREATED },
    { cat: 'GP_AGREEMENT', name: `${fund.name} 보수약정서 (DRAFT)`, ver: 'v1.0-ai-fee', body: bodies.fee, kind: LEGAL_AUDIT_ACTIONS.FEE_AGREEMENT_CREATED },
    { cat: 'GP_AGREEMENT', name: `${fund.name} 투자방침서 (DRAFT)`, ver: 'v1.0-ai-policy', body: bodies.policy, kind: LEGAL_AUDIT_ACTIONS.INVESTMENT_POLICY_CREATED },
    { cat: 'LP_AGREEMENT', name: `${fund.name} 출자확인서 템플릿`, ver: 'v1.0-receipt', body: bodies.receipt, kind: LEGAL_AUDIT_ACTIONS.CAPITAL_RECEIPT_TEMPLATE_CREATED },
  ] as const;

  let prev = shortHash(`fund:${fund.id}`);
  const docIds: string[] = [];
  for (const s of seeds) {
    const h = shortHash(s.body);
    const d = await db.legalDocument.create({
      data: {
        category: s.cat as 'CHARTER' | 'LP_AGREEMENT' | 'GP_AGREEMENT',
        name: s.name,
        fundName: fund.name,
        version: s.ver,
        totalRequired: 1,
        signedAt: null,
        status: 'DRAFT',
        hash: h,
        fileSize: `${Math.round(s.body.length / 1024)} KB`,
      },
      select: { id: true },
    });
    await db.legalAuditLog.create({
      data: { docId: d.id, actor: 'probe-driver', action: s.kind, hash: h, prevHash: prev },
    });
    prev = h;
    docIds.push(d.id);
  }

  await db.kvicSubmission.create({
    data: {
      fundId: fund.id,
      gpId: gp.id,
      status: 'UNSUBMITTED',
      packageJson: { fundName: fund.name, schemaVersion: 'v0.3-probe' },
    },
  });

  ctx.log.info('seed-fund-with-docs', { fundId: fund.id, slug: fund.slug, docs: docIds.length });
  return { fundId: fund.id, slug: fund.slug, fundName: fund.name, docIds };
};

export const drivers = {
  'scan-suasion': scanSuasion,
  'compute-seat-tone': computeSeatTone,
  'seed-fund-with-docs': seedFundWithDocs,
};
