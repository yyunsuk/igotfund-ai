'use server';

// 매물 추가 — PRD v2 멀티아이템 L2: 창업가가 매물을 계속 추가할 수 있다.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { DealCase } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId } from '@/lib/current-user';

function slugify(input: string): string {
  const s = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'deal';
}

export async function createDeal(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;

  const companyName = String(formData.get('companyName') ?? '').trim();
  const oneLiner = String(formData.get('oneLiner') ?? '').trim();
  const domain = String(formData.get('domain') ?? '').trim();
  const roundType = String(formData.get('roundType') ?? '').trim() || 'Seed';
  const caseRaw = String(formData.get('caseType') ?? '');

  // 필수값 누락 시 조용히 반환 (폼이 required 로 1차 방어).
  if (!companyName || !oneLiner || !domain) return;

  const caseType = (Object.values(DealCase) as string[]).includes(caseRaw)
    ? (caseRaw as DealCase)
    : DealCase.A_REVENUE_NO_CORP;

  const created = await prisma.deal.create({
    data: {
      companyName,
      slug: `${slugify(companyName)}-${Date.now().toString(36)}`,
      oneLiner,
      domain,
      caseType,
      roundType,
      blurb: oneLiner,
      founderId,
    },
  });

  revalidatePath('/founder/deal');
  revalidatePath('/founder');
  redirect(`/founder/deal?deal=${created.id}`);
}

// 1분 데모 URL 등록 — 매물 상세의 데모 임베드.
export async function setDemoUrl(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) return;
  const dealId = String(formData.get('dealId') ?? '');
  const demoUrl = String(formData.get('demoUrl') ?? '').trim();
  if (!dealId) return;

  // 소유권 확인 후 갱신.
  const owned = await prisma.deal.findFirst({
    where: { id: dealId, founderId },
    select: { id: true },
  });
  if (!owned) return;

  await prisma.deal.update({
    where: { id: owned.id },
    data: { demoUrl: demoUrl || null },
  });
  revalidatePath('/founder/deal');
}
