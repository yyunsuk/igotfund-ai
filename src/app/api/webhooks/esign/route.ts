// PRD v3 V3-11 — 모두싸인 webhook 수신.
//
// 모두싸인 이벤트(예): { event: 'document.signed', documentId, signedAt, participants: [...] }
// HMAC 서명: x-modusign-signature 헤더(설정 시) — sha256 HMAC of raw body with MODUSIGN_WEBHOOK_SECRET.
//
// 본 라우트는 EsignRequest를 documentId 로 찾아 상태를 갱신한다. webhook payload 전체는 lastWebhookJson에 저장.
import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { EsignStatus, SystemEventLevel } from '@prisma/client';
import { persistAuditTrail } from '@/lib/esign/persist-audit-trail';

const WEBHOOK_SECRET = process.env.MODUSIGN_WEBHOOK_SECRET ?? '';

function verifySignature(rawBody: string, signature: string | null): boolean {
  if (!WEBHOOK_SECRET) return true; // 시크릿 미설정 시 검증 스킵 (dev 모드)
  if (!signature) return false;
  const expected = createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

interface ModusignWebhookPayload {
  event?: string;
  documentId?: string;
  document?: { id?: string; status?: string };
  signedAt?: string;
  participants?: Array<{
    status?: string;
    signedAt?: string;
    // P0-2 — 모두싸인이 webhook payload에 실제 사용된 본인인증 수단을 포함.
    authentications?: Array<{ type?: string; status?: string }>;
  }>;
}

// P0-2 — webhook payload에서 본인인증 수단 추출 (있을 경우).
function extractAuthMethod(payload: ModusignWebhookPayload): string | null {
  const first = payload.participants?.[0]?.authentications?.[0];
  if (!first?.type) return null;
  const type = first.type.toUpperCase();
  // 모두싸인 type 명 → 우리 EsignAuthMethod 표준화
  const map: Record<string, string> = {
    PASS: 'PASS',
    KAKAO: 'KAKAO',
    KB_MOBILE: 'KB_MOBILE',
    CERTIFICATE: 'CERTIFICATE',
    MOBILE_PHONE: 'PHONE',
    EMAIL: 'EMAIL',
  };
  return map[type] ?? type;
}

function mapStatus(payload: ModusignWebhookPayload): EsignStatus {
  const docStatus =
    payload.document?.status?.toUpperCase() ?? payload.event?.split('.').pop()?.toUpperCase();
  switch (docStatus) {
    case 'SIGNED':
      return EsignStatus.SIGNED;
    case 'VIEWED':
      return EsignStatus.VIEWED;
    case 'REJECTED':
      return EsignStatus.REJECTED;
    case 'EXPIRED':
      return EsignStatus.EXPIRED;
    case 'CANCELED':
    case 'CANCELLED':
      return EsignStatus.CANCELLED;
    case 'INVITED':
    case 'SENT':
      return EsignStatus.SENT;
    default:
      return EsignStatus.SENT;
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-modusign-signature');

  if (!verifySignature(rawBody, signature)) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  }

  let payload: ModusignWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const documentId = payload.documentId ?? payload.document?.id;
  if (!documentId) {
    return NextResponse.json({ error: 'documentId required' }, { status: 400 });
  }

  const req_ = await prisma.esignRequest.findFirst({
    where: { providerDocId: documentId },
    select: {
      id: true,
      status: true,
      fundId: true,
      commitmentId: true,
      signerName: true,
      signerEmail: true,
      authMethod: true,
      provider: true,
      auditTrailDocId: true,
    },
  });
  if (!req_) {
    // 모르는 doc — 200으로 ack 하되 로그만 남김 (재시도 방지)
    return NextResponse.json({ ack: true, note: 'unknown document, ignored' });
  }

  const next = mapStatus(payload);
  const data: Record<string, unknown> = {
    status: next,
    lastWebhookAt: new Date(),
    lastWebhookJson: payload as unknown as Record<string, unknown>,
  };
  let signedAt: Date | null = null;
  let resolvedAuth = req_.authMethod;
  if (next === EsignStatus.SIGNED) {
    signedAt = payload.signedAt ? new Date(payload.signedAt) : new Date();
    data.signedAt = signedAt;
    // P0-2 — webhook으로 받은 실제 인증 수단으로 authMethod 갱신 (서명 시점 신뢰값).
    const authMethod = extractAuthMethod(payload);
    if (authMethod) {
      data.authMethod = authMethod;
      resolvedAuth = authMethod;
    }
  } else if (next === EsignStatus.VIEWED) {
    data.viewedAt = new Date();
  } else if (next === EsignStatus.REJECTED) {
    data.rejectedAt = new Date();
  }

  await prisma.esignRequest.update({
    where: { id: req_.id },
    data,
  });

  // P0-4 — SIGNED 전이 직후 감사추적증명서 자동 다운로드·영속화. 멱등 — 이미 있으면 skip.
  if (next === EsignStatus.SIGNED && signedAt && !req_.auditTrailDocId) {
    try {
      await persistAuditTrail({
        esignRequestId: req_.id,
        fundId: req_.fundId ?? null,
        commitmentId: req_.commitmentId ?? null,
        providerDocId: documentId,
        signerName: req_.signerName,
        signerEmail: req_.signerEmail,
        authMethod: resolvedAuth ?? 'UNKNOWN',
        signedAt,
        provider: req_.provider,
      });
    } catch (auditErr) {
      const msg = auditErr instanceof Error ? auditErr.message : String(auditErr);
      console.warn('[webhook:esign] audit trail 영속화 실패:', msg);
      // 운영 알림 — webhook 자체는 ACK해야 모두싸인 재시도 폭주 방지.
      try {
        await prisma.systemEvent.create({
          data: {
            level: SystemEventLevel.WARN,
            source: 'ESIGN_WEBHOOK',
            message: `audit trail 영속화 실패 (${documentId})`,
            metadata: { esignRequestId: req_.id, error: msg },
          },
        });
      } catch {
        /* ignore */
      }
    }
  }

  return NextResponse.json({ ok: true, requestId: req_.id, status: next });
}

// 일부 게이트웨이가 헬스체크 시 GET 호출 — 200 OK 응답.
export async function GET() {
  return NextResponse.json({ ok: true, endpoint: 'esign-webhook' });
}
