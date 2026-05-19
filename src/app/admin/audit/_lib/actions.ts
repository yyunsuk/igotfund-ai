'use server';

// audit/_lib/actions.ts — K-AC 갱신 신청 mock Server Action.
// 실제 발급 기관(한국벤처투자협회) API 연동 전이라, 신청 의도만 기록한다.

export interface KacRenewResult {
  ok: boolean;
  message: string;
  receiptNo?: string;
}

export async function requestKacRenewal(): Promise<KacRenewResult> {
  // mock — 추후 외부 API 연동 자리.
  const receiptNo = `KAC-RENEW-${Date.now().toString(36).toUpperCase()}`;
  return {
    ok: true,
    message: '갱신 신청이 접수되었습니다. 협회 심사 완료까지 평균 14영업일.',
    receiptNo,
  };
}
