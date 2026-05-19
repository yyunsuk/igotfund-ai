// PRD v3 V3-11 — Modusign (모두싸인) v2 API 통합.
//
// 모두싸인 REST API:
//   - 인증 헤더: { authorization: 'Bearer <api-key>', userid: '<user-email>' }
//   - 호스트: https://api.modusign.co.kr
//   - 문서 생성: POST /documents/request-with-template (템플릿 기반) OR
//                POST /documents (파일 업로드 기반)
//   - 상태 조회: GET /documents/:id
//   - Webhook: 모두싸인 콘솔에서 등록한 URL로 document.signed 이벤트 전송
//
// 본 모듈은 minimum-viable wrapper — 실서명 발송 / 상태 polling / webhook 처리 3 호출.
//
// P0-2 — 본인인증 옵션 (KBAN 매뉴얼 p.6):
// 모두싸인 v2 API의 participantMappings[].authentications 필드로 추가 인증 강도 지정.
// 'PASS' / 'KAKAO' / 'KB_MOBILE' / 'CERTIFICATE' 중 LP_AGREEMENT 카테고리에는 PASS 이상 필수.
import type { EsignAuthMethod, EsignDriver, SignRequest, SignResult } from './types';

const API_BASE = process.env.MODUSIGN_API_BASE ?? 'https://api.modusign.co.kr';
const API_KEY = process.env.MODUSIGN_API_KEY ?? '';
const USER_EMAIL = process.env.MODUSIGN_USER_EMAIL ?? '';
const TEMPLATE_ID = process.env.MODUSIGN_TEMPLATE_ID ?? ''; // 선택 — 없으면 raw 발송

export interface ModusignDocStatus {
  id: string;
  title: string;
  status: 'DRAFT' | 'INVITED' | 'SIGNED' | 'CANCELED' | 'EXPIRED';
  participants: Array<{
    id: string;
    name: string;
    email: string;
    status: 'INVITED' | 'SIGNED' | 'REJECTED' | 'EXPIRED';
    signedAt?: string;
  }>;
  signedAt?: string;
}

function authHeaders(): Record<string, string> {
  if (!API_KEY) {
    throw new Error('MODUSIGN_API_KEY 가 설정되지 않았습니다.');
  }
  if (!USER_EMAIL) {
    throw new Error('MODUSIGN_USER_EMAIL 이 설정되지 않았습니다.');
  }
  return {
    authorization: `Bearer ${API_KEY}`,
    userid: USER_EMAIL,
    'content-type': 'application/json',
  };
}

/** 모두싸인 인증 수단 → 모두싸인 v2 API authentication.type 매핑. */
function modusignAuthType(auth: EsignAuthMethod | undefined): string | null {
  switch (auth) {
    case 'PASS':
      return 'PASS';
    case 'KAKAO':
      return 'KAKAO';
    case 'KB_MOBILE':
      return 'KB_MOBILE';
    case 'CERTIFICATE':
      return 'CERTIFICATE'; // 공동·금융인증서
    case 'PHONE':
      return 'MOBILE_PHONE'; // 통신사 명의 휴대폰 본인확인
    case 'EMAIL':
    case 'STUB':
    default:
      return null; // 추가 인증 없음
  }
}

/** 모두싸인 v2 템플릿 기반 발송. signers 한 명당 1번 호출 (단일 서명 문서). */
export async function modusignSendTemplate(args: {
  templateId: string;
  title: string;
  signer: { name: string; email: string; role?: string; auth?: EsignAuthMethod };
  cc?: Array<{ name: string; email: string }>;
}): Promise<{ documentId: string; participantId: string; signUrl?: string }> {
  // P0-2 — KBAN 매뉴얼 요구: 결성 서류 e-서명 시 KISA 인증사업자 인증 첨부.
  const authType = modusignAuthType(args.signer.auth);

  const res = await fetch(`${API_BASE}/documents/request-with-template`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      templateId: args.templateId,
      document: {
        title: args.title,
        participantMappings: [
          {
            role: args.signer.role ?? 'signer',
            signingMethod: { type: 'EMAIL', value: args.signer.email },
            name: args.signer.name,
            // P0-2 — 본인인증 (PASS 등). authType null이면 필드 자체 미포함.
            ...(authType ? { authentications: [{ type: authType }] } : {}),
          },
        ],
        cc: args.cc ?? [],
      },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Modusign send failed (${res.status}): ${text}`);
  }
  const json = (await res.json()) as {
    id: string;
    participants: Array<{ id: string; signUrl?: string }>;
  };
  return {
    documentId: json.id,
    participantId: json.participants[0]?.id ?? '',
    signUrl: json.participants[0]?.signUrl,
  };
}

/** 모두싸인 문서 상태 polling. */
export async function modusignFetchStatus(documentId: string): Promise<ModusignDocStatus> {
  const res = await fetch(`${API_BASE}/documents/${documentId}`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Modusign status fetch failed (${res.status})`);
  }
  return (await res.json()) as ModusignDocStatus;
}

/**
 * P0-4 — 모두싸인 감사추적증명서 PDF 다운로드.
 *
 * KBAN 매뉴얼(2023.12) p.6: 전자서명 본인확인 증빙으로 VICS 제출 필수.
 * "추가 본인인증(PASS 등) 내역 확인 가능한 서류 — 감사추적증명서 등"
 *
 * 모두싸인 v2 API endpoint는 콘솔에서 발급/조회 가능한 PDF.
 * 실 endpoint 명세가 변할 수 있으므로 thin wrapper로 분리.
 */
export async function modusignFetchAuditTrail(
  documentId: string,
): Promise<{ pdfBuffer: Buffer; filename: string }> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/audit-trail`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Modusign audit-trail fetch failed (${res.status})`);
  }
  const arr = await res.arrayBuffer();
  return {
    pdfBuffer: Buffer.from(arr),
    filename: `audit-trail-${documentId}.pdf`,
  };
}

/**
 * P0-4 — stub provider용 시뮬레이션 감사추적증명서.
 *
 * dev/stub 모드에서는 실 PDF가 없으므로 텍스트 placeholder를 PDF처럼 wrapping 한 Buffer를 반환.
 * R2 영속화 흐름은 stub과 prod가 동일하게 동작해야 P0-4 코드 경로가 회귀 가능.
 */
export function buildStubAuditTrail(args: {
  documentId: string;
  signerName: string;
  signerEmail: string;
  authMethod: string;
  signedAt: Date;
}): { pdfBuffer: Buffer; filename: string } {
  const text = [
    '%PDF-1.4 (stub audit trail — dev/stub provider)',
    '',
    '=== 감사추적증명서 (Audit Trail — STUB) ===',
    '',
    `Document ID: ${args.documentId}`,
    `Signer Name: ${args.signerName}`,
    `Signer Email: ${args.signerEmail}`,
    `본인인증 수단: ${args.authMethod}`,
    `서명 일시: ${args.signedAt.toISOString()}`,
    '',
    '※ 본 문서는 dev/stub provider 환경에서 자동 생성된 placeholder입니다.',
    '※ 실 모두싸인 prod 환경에서는 modusignFetchAuditTrail()로 정식 PDF가 다운로드됩니다.',
    '',
    'KBAN 매뉴얼(2023.12) p.6 — 전자서명 본인확인 증빙으로 VICS 제출.',
  ].join('\n');
  return {
    pdfBuffer: Buffer.from(text, 'utf-8'),
    filename: `audit-trail-stub-${args.documentId}.txt`,
  };
}

/** Legacy 1-shot driver — EsignDriver interface 호환. (DDD: 새 호출은 EsignRequest 모델 경유) */
export const modusignDriver: EsignDriver = {
  name: 'modusign',
  autoCompletes: false,
  async request(input: SignRequest): Promise<SignResult> {
    if (!API_KEY) {
      throw new Error('MODUSIGN_API_KEY 미설정 — ESIGN_PROVIDER=stub 으로 dev 모드 유지.');
    }
    if (!TEMPLATE_ID) {
      throw new Error(
        'MODUSIGN_TEMPLATE_ID 미설정 — 모두싸인 콘솔에서 template 을 만들고 env 에 추가하세요.',
      );
    }
    const first = input.signers[0];
    if (!first) throw new Error('서명자가 필요합니다.');
    const { documentId } = await modusignSendTemplate({
      templateId: TEMPLATE_ID,
      title: input.documentName,
      signer: { name: first.name, email: first.email },
    });
    // 모두싸인은 비동기 — webhook 또는 polling 으로 SIGNED 확인.
    return {
      providerRequestId: documentId,
      status: 'PENDING',
    };
  },
};
