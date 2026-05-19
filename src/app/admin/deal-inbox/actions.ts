'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { DealStage } from '@prisma/client';
import { getCurrentGpId } from '@/lib/current-user';
import { generateDdNoteContent } from '@/lib/llm/dd-note';
import { LLM_MODEL } from '@/lib/llm/config';

// LLM DD 노트 생성 — PRD v3 V3-2. 매물 데이터 → DdNote 영속화.
export async function generateDdNote(formData: FormData): Promise<void> {
  const gpId = await getCurrentGpId();
  if (!gpId) return;
  const dealId = String(formData.get('dealId') ?? '');
  if (!dealId) return;

  const [deal, gp] = await Promise.all([
    prisma.deal.findUnique({ where: { id: dealId } }),
    prisma.user.findUnique({
      where: { id: gpId },
      select: { name: true, gpThesis: true },
    }),
  ]);
  if (!deal || !gp) return;

  const { data, source } = await generateDdNoteContent(deal, gp);

  await prisma.ddNote.create({
    data: {
      dealId,
      gpId,
      thesis: data.thesis,
      market: data.market,
      product: data.product,
      team: data.team,
      risks: data.risks,
      recommendation: data.recommendation,
      llmModel: source === 'llm' ? LLM_MODEL : 'mock',
    },
  });
  revalidatePath('/admin/deal-inbox');
}

export async function updateDealStage(dealId: string, stage: DealStage) {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false };
  await prisma.dealGpStatus.update({
    where: { gpId_dealId: { gpId, dealId } },
    data: { stage },
  });
  revalidatePath('/admin/deal-inbox');
  return { ok: true };
}

export async function toggleStarred(dealId: string) {
  const gpId = await getCurrentGpId();
  if (!gpId) return { ok: false, starred: false };
  const cur = await prisma.dealGpStatus.findUnique({
    where: { gpId_dealId: { gpId, dealId } },
  });
  if (!cur) return { ok: false, starred: false };
  await prisma.dealGpStatus.update({
    where: { id: cur.id },
    data: { starred: !cur.starred },
  });
  revalidatePath('/admin/deal-inbox');
  return { ok: true, starred: !cur.starred };
}
