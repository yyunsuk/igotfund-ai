// PRD v3 V3-13 — AML/KYC 어댑터 인터페이스.
// NICE/KCB/실 K-AC 협회 API 를 동일 시그니처로 호환. mock 드라이버가 기본.
import type { AmlResult } from '@prisma/client';

export interface AmlSubject {
  userId: string;
  legalName: string;
  birthDate?: string;     // 'YYYYMMDD' (선택)
  nationalIdLast?: string; // 주민번호 뒷 5자리 (선택)
  phone?: string;
  email?: string;
}

export interface AmlVerifyResult {
  result: AmlResult;       // PASS / WARN / FAIL / PENDING
  score: number;           // 0..100 (낮을수록 위험)
  externalRef: string | null;
  driver: string;
  raw?: Record<string, unknown>;
  reason?: string;         // FAIL/WARN 시 사유
}

export interface AmlDriver {
  readonly name: string;
  readonly isConfigured: boolean;
  verify(subject: AmlSubject): Promise<AmlVerifyResult>;
}

// K-AC 협회 GP/LP 자격 검증 — 회원번호 → 자격 정보.
export interface KacSubject {
  userId: string;
  kacNumber: string;
  legalName: string;
}

export interface KacVerifyResult {
  status: 'VERIFIED' | 'NOT_FOUND' | 'EXPIRED' | 'ERROR';
  driver: string;
  validFrom?: string;
  validUntil?: string;
  classifications?: string[]; // ['전문개인투자자', 'GP_LICENSE'] 등
  externalRef: string | null;
  raw?: Record<string, unknown>;
  reason?: string;
}

export interface KacDriver {
  readonly name: string;
  readonly isConfigured: boolean;
  verifyGp(subject: KacSubject): Promise<KacVerifyResult>;
  verifyLp(subject: KacSubject): Promise<KacVerifyResult>;
}
