// NICE 신용평가 AML 어댑터 — env 기반 thin client.
//
// 실 NICE AML API 는 협약 후 발급되는 token + IP whitelist 가 필요.
// 공식 docs 미공개 시점에는 mock fallback 으로 동작하되, 자격 증명 채워지면 실 호출 path 가 활성화된다.
//
// 환경변수:
//   NICE_AML_API_BASE  (예: https://api.niceinfo.co.kr)
//   NICE_AML_API_KEY
//   NICE_AML_CLIENT_ID
import type { AmlDriver, AmlVerifyResult, AmlSubject } from './types';

const API_BASE = process.env.NICE_AML_API_BASE ?? '';
const API_KEY = process.env.NICE_AML_API_KEY ?? '';
const CLIENT_ID = process.env.NICE_AML_CLIENT_ID ?? '';

const configured = Boolean(API_BASE && API_KEY && CLIENT_ID);

interface NiceResponse {
  result_code?: string;     // '00' = pass
  risk_score?: number;
  reason?: string;
  reference?: string;
}

export const niceAmlDriver: AmlDriver = {
  name: 'nice',
  isConfigured: configured,
  async verify(s: AmlSubject): Promise<AmlVerifyResult> {
    if (!configured) {
      throw new Error('NICE_AML_* env 미설정 — driver=mock 으로 사용하세요.');
    }
    const res = await fetch(`${API_BASE}/aml/v1/screen`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${API_KEY}`,
        'x-client-id': CLIENT_ID,
      },
      body: JSON.stringify({
        legal_name: s.legalName,
        birth_date: s.birthDate ?? null,
        national_id_last: s.nationalIdLast ?? null,
        phone: s.phone ?? null,
      }),
    });
    if (!res.ok) {
      throw new Error(`NICE AML API ${res.status}`);
    }
    const json = (await res.json()) as NiceResponse;
    const code = json.result_code ?? '99';
    const result =
      code === '00'
        ? 'PASS'
        : code === '01' || code === '02'
          ? 'WARN'
          : code === '99'
            ? 'PENDING'
            : 'FAIL';
    return {
      result,
      score: json.risk_score ?? 0,
      externalRef: json.reference ?? null,
      driver: 'nice',
      reason: json.reason,
      raw: json as Record<string, unknown>,
    };
  },
};
