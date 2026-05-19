'use server';

// PRD v3 V3-10 — ExitProspect CRUD + stage 전이.
import { revalidatePath } from 'next/cache';
import { ExitChannel, ExitStage } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentGpId, getCurrentFounderId } from '@/lib/current-user';

function parseChannel(v: unknown): ExitChannel | null {
  const s = String(v ?? '');
  return (['ACQUIRE', 'FELLO', 'THRIVE', 'GC'] as ExitChannel[]).includes(s as ExitChannel)
    ? (s as ExitChannel)
    : null;
}
function parseStage(v: unknown): ExitStage | null {
  const s = String(v ?? '');
  return (['SCREENING', 'DUE_DILIGENCE', 'TERM_SHEET', 'CLOSING', 'CLOSED', 'PASSED'] as ExitStage[]).includes(
    s as ExitStage,
  )
    ? (s as ExitStage)
    : null;
}

export async function createProspect(formData: FormData): Promise<void> {
  // GP 또는 founder (자기 deal) 가 생성 가능.
  const gpId = await getCurrentGpId();
  const founderId = await getCurrentFounderId();
  if (!gpId && !founderId) return;

  const dealId = String(formData.get('dealId') ?? '').trim();
  const channel = parseChannel(formData.get('channel'));
  const buyerName = String(formData.get('buyerName') ?? '').trim();
  if (!dealId || !channel || !buyerName) return;

  const deal = await prisma.deal.findUnique({
    where: { id: dealId },
    select: { id: true, founderId: true },
  });
  if (!deal) return;
  // founder 본인 deal 또는 GP 권한 확인 (GP는 모든 deal에 ExitProspect 생성 가능; 단순화)
  if (founderId && !gpId && deal.founderId !== founderId) return;

  const buyerHint = String(formData.get('buyerHint') ?? '').trim() || null;
  const buyerContact = String(formData.get('buyerContact') ?? '').trim() || null;
  const notes = String(formData.get('notes') ?? '').trim() || null;
  const priceStr = String(formData.get('indicatedPriceKrw') ?? '').replace(/[^0-9]/g, '');
  const indicatedPriceKrw = priceStr ? BigInt(priceStr) : null;

  await prisma.exitProspect.create({
    data: {
      dealId,
      channel,
      stage: 'SCREENING',
      buyerName,
      buyerHint,
      buyerContact,
      notes,
      indicatedPriceKrw,
      contactedAt: new Date(),
      createdById: gpId ?? founderId!,
    },
  });

  revalidatePath('/founder/exit');
  revalidatePath('/admin/exit');
}

export async function updateProspectStage(formData: FormData): Promise<void> {
  const gpId = await getCurrentGpId();
  if (!gpId) return;

  const id = String(formData.get('id') ?? '');
  const stage = parseStage(formData.get('stage'));
  if (!id || !stage) return;

  const prospect = await prisma.exitProspect.findUnique({
    where: { id },
    select: { dealId: true, stage: true },
  });
  if (!prospect) return;

  // 종결 stage 시 closedAt 기록.
  await prisma.exitProspect.update({
    where: { id },
    data: {
      stage,
      closedAt: stage === 'CLOSED' || stage === 'PASSED' ? new Date() : null,
    },
  });

  revalidatePath('/founder/exit');
  revalidatePath('/admin/exit');
}

export async function setAgreedPrice(formData: FormData): Promise<void> {
  const gpId = await getCurrentGpId();
  if (!gpId) return;
  const id = String(formData.get('id') ?? '');
  const priceStr = String(formData.get('agreedPriceKrw') ?? '').replace(/[^0-9]/g, '');
  if (!id || !priceStr) return;
  await prisma.exitProspect.update({
    where: { id },
    data: { agreedPriceKrw: BigInt(priceStr) },
  });
  revalidatePath('/admin/exit');
}

export async function deleteProspect(formData: FormData): Promise<void> {
  const gpId = await getCurrentGpId();
  if (!gpId) return;
  const id = String(formData.get('id') ?? '');
  if (!id) return;
  await prisma.exitProspect.delete({ where: { id } });
  revalidatePath('/founder/exit');
  revalidatePath('/admin/exit');
}
