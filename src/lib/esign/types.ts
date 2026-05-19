// e-Sign provider interface — stub / modusign / docusign 등을 같은 API로 호환.

// P0-2 — KBAN 매뉴얼 (2023.12) p.6: 전자서명 본인확인 수단.
// "이메일 인증 등은 불인정. 전자서명인증사업자로 인정받은 기관의 인증만 인정." (KISA 등록 목록)
// 자본시장법 LP 약정서·정관 등 결성 서류 e-서명에는 반드시 PASS 이상 강도 필요.
export type EsignAuthMethod =
  | 'EMAIL' // KBAN 매뉴얼이 불인정 — dev/stub 전용
  | 'PHONE' // 휴대폰 본인확인 (통신사 명의)
  | 'PASS' // PASS 통신사 본인인증 (KISA 등록)
  | 'KAKAO' // 카카오 인증서 (KISA 등록)
  | 'KB_MOBILE' // KB모바일 인증서 (KISA 등록)
  | 'CERTIFICATE' // 공동·금융인증서 (KISA 등록)
  | 'STUB'; // dev 시뮬레이션

/** 결성 서류 카테고리별 최소 본인인증 강도. 위반 시 server에서 거절. */
export const REQUIRED_AUTH_BY_CATEGORY: Record<
  'CHARTER' | 'LP_AGREEMENT' | 'GP_AGREEMENT' | 'RESOLUTION' | 'PRIVACY_CONSENT' | 'GP_EXPLANATION',
  EsignAuthMethod[]
> = {
  // 정관·LP 약정서·의결서·개인정보 동의서: KISA 등록 인증사업자 필수
  CHARTER: ['PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE'],
  LP_AGREEMENT: ['PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE'],
  RESOLUTION: ['PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE'],
  PRIVACY_CONSENT: ['PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE'],
  // GP는 본인 운영 계정이므로 휴대폰·이메일도 허용 (위임 서명)
  GP_AGREEMENT: ['EMAIL', 'PHONE', 'PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE'],
  // GP 소명서는 GP 본인이 1회 서명. 위와 동일.
  GP_EXPLANATION: ['EMAIL', 'PHONE', 'PASS', 'KAKAO', 'KB_MOBILE', 'CERTIFICATE'],
};

/** 카테고리에서 인증 수단이 허용되는지 검증. dev/stub은 항상 통과. */
export function isAuthSufficient(
  category: keyof typeof REQUIRED_AUTH_BY_CATEGORY,
  auth: EsignAuthMethod,
): boolean {
  if (auth === 'STUB') return true; // stub provider 자체 시뮬레이션
  const allowed = REQUIRED_AUTH_BY_CATEGORY[category];
  return allowed?.includes(auth) ?? false;
}

export interface SignRequest {
  documentId: string;
  documentName: string;
  signers: Array<{ id: string; name: string; email: string; auth?: EsignAuthMethod }>;
}

export interface SignResult {
  providerRequestId: string; // 외부 시스템의 request id (stub은 자체 생성)
  status: 'PENDING' | 'COMPLETED';
  signedAt?: Date;
  authMethod?: EsignAuthMethod; // P0-2 — 실제 사용된 본인인증 수단
}

export interface EsignDriver {
  readonly name: string;
  readonly autoCompletes: boolean; // dev stub은 true. real provider는 false.
  request(input: SignRequest): Promise<SignResult>;
}
