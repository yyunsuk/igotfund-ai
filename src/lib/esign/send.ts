// PRD v3 V3-11 — 결성 서명 발송 헬퍼.
// EsignRequest 모델에 record를 만들고, ESIGN_PROVIDER 에 따라 stub 즉시 SIGNED 또는 modusign 실 발송.
//
// P0-2 — 본인인증 강제 (KBAN 매뉴얼 p.6):
// LP_AGREEMENT / CHARTER / RESOLUTION / PRIVACY_CONSENT_* 카테고리에는 KISA 등록 전자서명인증사업자
// 인증(PASS 등)이 반드시 필요. 이메일 단독은 불인정 → server-side에서 EMAIL 시 명시적 거절.
import { prisma } from '@/lib/prisma';
import { EsignStatus } from '@prisma/client';
import { modusignSendTemplate } from './modusign';
import {
  type EsignAuthMethod,
  isAuthSufficient,
  REQUIRED_AUTH_BY_CATEGORY,
} from './types';
import { persistAuditTrail } from './persist-audit-trail';

const PROVIDER = (process.env.ESIGN_PROVIDER ?? 'stub').toLowerCase();
const TEMPLATE_ID = process.env.MODUSIGN_TEMPLATE_ID ?? '';

export type SendDocCategory =
  | 'CHARTER'
  | 'LP_AGREEMENT'
  | 'GP_AGREEMENT'
  | 'RESOLUTION'
  | 'PRIVACY_CONSENT_GP'
  | 'PRIVACY_CONSENT_LP'
  | 'GP_EXPLANATION';

export interface SendArgs {
  fundId?: string | null;
  commitmentId?: string | null;
  signerEmail: string;
  signerName: string;
  signerRole: 'GP' | 'LP_COMMITTED';
  docTitle: string;
  docCategory: SendDocCategory;
  /** P0-2 — 본인인증 수단. 미지정 시 카테고리별 기본값 자동 적용. */
  auth?: EsignAuthMethod;
}

export interface SendResult {
  esignRequestId: string;
  provider: string;
  status: EsignStatus;
  signUrl?: string;
}

/** P0-2 — 카테고리별 본인인증 강도 디폴트. */
function defaultAuthFor(category: SendDocCategory): EsignAuthMethod {
  // GP 카테고리는 본인 운영 계정 — EMAIL 허용
  if (category === 'GP_AGREEMENT' || category === 'GP_EXPLANATION') return 'EMAIL';
  // 그 외(정관·LP약정·의결서·동의서)는 PASS 디폴트
  return 'PASS';
}

/** 카테고리를 본인인증 검증 키로 정규화. */
function authCategoryKey(
  category: SendDocCategory,
): keyof typeof REQUIRED_AUTH_BY_CATEGORY {
  if (category === 'PRIVACY_CONSENT_GP' || category === 'PRIVACY_CONSENT_LP')
    return 'PRIVACY_CONSENT';
  return category;
}

export async function sendEsign(args: SendArgs): Promise<SendResult> {
  const provider = PROVIDER;

  // P0-2 — 본인인증 수단 결정 + KBAN 매뉴얼 강제.
  const authMethod = args.auth ?? defaultAuthFor(args.docCategory);
  if (!isAuthSufficient(authCategoryKey(args.docCategory), authMethod)) {
    throw new Error(
      `${args.docCategory} 카테고리에는 본인인증 수단 ${authMethod}을(를) 사용할 수 없습니다 — KBAN 매뉴얼(2023.12) 요구: PASS·KAKAO·KB_MOBILE·CERTIFICATE 중 택1.`,
    );
  }

  const req = await prisma.esignRequest.create({
    data: {
      fundId: args.fundId ?? null,
      commitmentId: args.commitmentId ?? null,
      signerEmail: args.signerEmail,
      signerName: args.signerName,
      signerRole: args.signerRole,
      docTitle: args.docTitle,
      docCategory: args.docCategory,
      provider,
      status: EsignStatus.CREATED,
      authMethod, // P0-2
    },
  });

  if (provider === 'stub') {
    // dev — 즉시 SIGNED.
    // P0-2 — stub도 authMethod를 실제 사용한 것처럼 시뮬레이션 (LP는 PASS, GP는 EMAIL).
    const now = new Date();
    const stubDocId = `stub-${req.id}`;
    await prisma.esignRequest.update({
      where: { id: req.id },
      data: {
        status: EsignStatus.SIGNED,
        sentAt: now,
        signedAt: now,
        providerDocId: stubDocId,
        authMethod,
      },
    });

    // P0-4 — stub도 audit trail 영속화. R2 미설정이면 base64 fallback.
    try {
      await persistAuditTrail({
        esignRequestId: req.id,
        fundId: args.fundId ?? null,
        commitmentId: args.commitmentId ?? null,
        providerDocId: stubDocId,
        signerName: args.signerName,
        signerEmail: args.signerEmail,
        authMethod,
        signedAt: now,
        provider: 'stub',
      });
    } catch (auditErr) {
      // audit 영속화 실패는 결성 자체를 막지는 않음 — SystemEvent로 운영 알림.
      const msg = auditErr instanceof Error ? auditErr.message : String(auditErr);
      console.warn('[esign:stub] audit trail 영속화 실패:', msg);
    }

    return { esignRequestId: req.id, provider, status: EsignStatus.SIGNED };
  }

  // modusign — 실 발송.
  if (!TEMPLATE_ID) {
    await prisma.esignRequest.update({
      where: { id: req.id },
      data: {
        status: EsignStatus.CREATED,
        rejectReason: 'MODUSIGN_TEMPLATE_ID 미설정',
      },
    });
    throw new Error('MODUSIGN_TEMPLATE_ID 가 설정되지 않았습니다.');
  }

  try {
    const sent = await modusignSendTemplate({
      templateId: TEMPLATE_ID,
      title: args.docTitle,
      signer: {
        name: args.signerName,
        email: args.signerEmail,
        role: args.signerRole,
        auth: authMethod, // P0-2
      },
    });
    await prisma.esignRequest.update({
      where: { id: req.id },
      data: {
        status: EsignStatus.SENT,
        sentAt: new Date(),
        providerDocId: sent.documentId,
        providerEnvelopeId: sent.participantId,
        signUrl: sent.signUrl,
      },
    });
    return {
      esignRequestId: req.id,
      provider,
      status: EsignStatus.SENT,
      signUrl: sent.signUrl,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await prisma.esignRequest.update({
      where: { id: req.id },
      data: { status: EsignStatus.REJECTED, rejectReason: msg },
    });
    throw err;
  }
}
