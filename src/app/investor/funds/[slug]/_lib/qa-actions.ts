'use server';

// 펀드 Q&A submit — current LP가 question 작성 → FundQA row 생성.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId } from '@/lib/current-user';

export async function askFundQuestion(formData: FormData): Promise<void> {
  const fundId = String(formData.get('fundId') ?? '');
  const fundSlug = String(formData.get('fundSlug') ?? '');
  const question = String(formData.get('question') ?? '').trim();
  if (!fundId || !question || question.length < 5) {
    if (fundSlug) redirect(`/investor/funds/${fundSlug}?qa=invalid`);
    return;
  }
  const lpId = await getCurrentLpId();
  if (!lpId) {
    if (fundSlug) redirect(`/investor/funds/${fundSlug}?qa=lp`);
    return;
  }
  await prisma.fundQA.create({
    data: { fundId, question, askedById: lpId },
  });
  revalidatePath(`/investor/funds/${fundSlug}`);
  redirect(`/investor/funds/${fundSlug}?qa=ok`);
}
