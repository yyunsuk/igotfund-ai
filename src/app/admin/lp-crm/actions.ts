'use server';

// 청약권유 발송 — scan 통과 시 각 LP 의 Inbox 에 메시지 생성 (실 동작).
import { revalidatePath } from 'next/cache';
import { InboxKind } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { scanSuasionText, type SuasionScanResult } from './_lib/suasion-scan';

export interface SendSuasionInput {
  lpIds: string[];
  subject: string;
  body: string;
  fundName?: string;
  ctaHref?: string;
}

export type SendSuasionResult =
  | { ok: true; sentCount: number; scanResult: SuasionScanResult }
  | { ok: false; error: string; scanResult: SuasionScanResult };

export async function sendSuasion(input: SendSuasionInput): Promise<SendSuasionResult> {
  const scan = scanSuasionText(`${input.subject}\n${input.body}`);
  if (!scan.ok) {
    return { ok: false, error: '검수 미통과 — 위반 표현을 수정 후 다시 시도하세요.', scanResult: scan };
  }
  if (input.lpIds.length === 0) {
    return { ok: false, error: '수신자가 1명 이상이어야 합니다.', scanResult: scan };
  }

  // 각 LP의 Inbox에 GP_MSG 생성 — 실 동작.
  // (외부 이메일은 추후 Sendgrid/AWS SES 연동, 현 단계는 인앱 인박스 전송)
  await prisma.inboxMessage.createMany({
    data: input.lpIds.map((lpId) => ({
      recipientId: lpId,
      kind: InboxKind.GP_MSG,
      title: input.subject,
      preview: input.body.slice(0, 200),
      fundName: input.fundName ?? null,
      ctaLabel: input.ctaHref ? '자세히 보기' : null,
      ctaHref: input.ctaHref ?? null,
      unread: true,
    })),
  });

  revalidatePath('/investor/inbox');

  return { ok: true, sentCount: input.lpIds.length, scanResult: scan };
}

/** 라이브 검수 (debounce) — 모달의 onChange */
export async function scanSuasion(text: string): Promise<SuasionScanResult> {
  return scanSuasionText(text);
}
