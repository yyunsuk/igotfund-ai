/**
 * E-sign drivers — audit chain hash + stub driver 동작.
 *
 * 검증 대상:
 *   - nextHash(prev, payload) : SHA-256 12자, prev|payload 입력 결정성
 *   - stub provider           : SignRequest → COMPLETED 결과 결정성
 */
import type { Driver } from '../../core/types';
import { nextHash, esign } from '../../../../src/lib/esign';

export const computeHash: Driver<{ prev: string; payload: string }> = async (_ctx, p) => {
  const h = nextHash(p.prev, p.payload);
  return { hash: h, length: h.length };
};

export const chainHashes: Driver<{ seed: string; payloads: string[] }> = async (_ctx, p) => {
  const out: string[] = [];
  let prev = p.seed;
  for (const payload of p.payloads) {
    const h = nextHash(prev, payload);
    out.push(h);
    prev = h;
  }
  // first/last를 별도 키로 노출 — resolveExpression이 bracket-index drill-down을
  // 지원하지 않으므로 평탄화해서 비교 가능하게.
  return {
    hashes: out,
    first: out[0] ?? null,
    last: out[out.length - 1] ?? null,
    length: out.length,
    distinct: new Set(out).size === out.length,
  };
};

export const stubRequest: Driver<{
  documentId: string;
  signerEmail: string;
  signerName: string;
}> = async (_ctx, p) => {
  const r = await esign.request({
    documentId: p.documentId,
    signerEmail: p.signerEmail,
    signerName: p.signerName,
    title: 'probe-stub-request',
    body: 'probe stub body',
  });
  return {
    providerName: esign.name,
    autoCompletes: esign.autoCompletes,
    status: r.status,
    requestIdPrefix: r.providerRequestId.split('-').slice(0, 1)[0],
    signedAtPresent: r.signedAt !== undefined && r.signedAt !== null,
  };
};

export const drivers = {
  'next-hash': computeHash,
  'chain-hashes': chainHashes,
  'stub-request': stubRequest,
};
