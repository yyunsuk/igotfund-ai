'use server';

// PRD v3 V3-3 — 분기 raw data 제출 + LLM 자동 IR draft 생성.
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';
import { generateIrDraftContent } from '@/lib/llm/ir-draft';
import { LLM_MODEL } from '@/lib/llm/config';

export async function submitQuarterReport(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;

  const dealId = String(formData.get('dealId') ?? '').trim();
  const quarter = String(formData.get('quarter') ?? '').trim();
  if (!dealId || !quarter) return;

  // 소유권 확인.
  const founder = await prisma.user.findUnique({
    where: { id: founderId },
    select: { id: true, name: true },
  });
  const deal = await prisma.deal.findFirst({
    where: { id: dealId, founderId },
  });
  if (!founder || !deal) return;

  const raw = {
    mrrText: String(formData.get('mrr') ?? ''),
    paidUsersText: String(formData.get('paidUsers') ?? ''),
    highlight: String(formData.get('highlight') ?? ''),
    comment: String(formData.get('comment') ?? ''),
  };

  // LLM draft 생성 (실 키 없으면 mock fallback).
  const { data, source } = await generateIrDraftContent({
    deal,
    founderName: founder.name,
    quarter,
    mrrText: raw.mrrText,
    paidUsersText: raw.paidUsersText,
    highlight: raw.highlight,
    comment: raw.comment,
  });

  // Upsert — 같은 dealId/quarter 가 있으면 raw data + draft 갱신, 없으면 생성.
  await prisma.founderQuarterReport.upsert({
    where: { dealId_quarter: { dealId, quarter } },
    create: {
      founderId,
      dealId,
      quarter,
      mrrText: raw.mrrText,
      paidUsersText: raw.paidUsersText,
      highlight: raw.highlight,
      comment: raw.comment,
      draftSummary: data.summary,
      draftHighlights: data.highlights,
      draftRisks: data.risks,
      draftNextPlan: data.nextPlan,
      draftModel: source === 'llm' ? LLM_MODEL : 'mock',
      draftAt: new Date(),
      status: 'DRAFT',
    },
    update: {
      mrrText: raw.mrrText,
      paidUsersText: raw.paidUsersText,
      highlight: raw.highlight,
      comment: raw.comment,
      draftSummary: data.summary,
      draftHighlights: data.highlights,
      draftRisks: data.risks,
      draftNextPlan: data.nextPlan,
      draftModel: source === 'llm' ? LLM_MODEL : 'mock',
      draftAt: new Date(),
      status: 'DRAFT',
    },
  });

  revalidatePath('/founder/ir');
}
