'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentFounderId, getCurrentUser } from '@/lib/current-user';
import { parseDealCase } from '@/lib/labels';
import { toWonBigInt, toWonBigIntOrNull } from '@/lib/formatters';

export interface SaveResult {
  ok: boolean;
  error?: string;
}

export async function saveDiagnose(formData: FormData): Promise<void> {
  const founderId = await getCurrentFounderId();
  if (!founderId) {
    redirect('/auth/sign-in?callbackUrl=/founder/diagnose');
  }
  const caseRaw = String(formData.get('case') ?? '');
  const domain = String(formData.get('domain') ?? '').trim();
  const neededFundingStr = String(formData.get('neededFunding') ?? '0');
  const monthlyRevStr = String(formData.get('monthlyRevenue') ?? '0');
  const hasCorp = formData.get('hasCorp') === '1';

  const dealCase = parseDealCase(caseRaw);
  if (!dealCase) {
    redirect('/founder/diagnose?err=case');
  }

  const [, existing] = await Promise.all([
    prisma.user.update({
      where: { id: founderId },
      data: { founderCase: dealCase },
    }),
    prisma.deal.findFirst({
      where: { founderId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    }),
  ]);

  const neededFunding = toWonBigIntOrNull(neededFundingStr);
  const mrr = toWonBigIntOrNull(monthlyRevStr);
  const arr = mrr ? mrr * 12n : null;

  if (existing) {
    await prisma.deal.update({
      where: { id: existing.id },
      data: {
        caseType: dealCase,
        domain: domain || 'AI Agent',
        roundSize: neededFunding,
        mrrKrw: mrr,
        arrKrw: arr,
      },
    });
  } else {
    const sessionUser = await getCurrentUser();
    await prisma.deal.create({
      data: {
        founderId,
        companyName: `${sessionUser?.name ?? '창업가'}의 매물`,
        slug: `deal-${founderId.slice(0, 8)}-${Date.now().toString(36)}`,
        oneLiner: '진단으로 자동 생성 — 매물 페이지에서 편집해 주세요.',
        blurb: '진단 기반 자동 생성',
        domain: domain || 'AI Agent',
        caseType: dealCase,
        roundType: 'Seed',
        roundSize: neededFunding,
        mrrKrw: mrr,
        arrKrw: arr,
      },
    });
  }

  revalidatePath('/founder');
  revalidatePath('/founder/profile');
  revalidatePath('/founder/deal');
  redirect('/founder/profile');
}
