'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentLpId, getCurrentUser } from '@/lib/current-user';
import {
  validateKAcCriteria,
  validateKAcTerms,
  type KAcRawInput,
} from './validation';
import { persistKAcApplication } from './persistence';

export type { KAcRawInput };
/** Backward-compat alias — 위자드 UI에서 사용 중인 이름 유지. */
export type KAcSubmissionRaw = KAcRawInput;

export async function submitKAcApplication(raw: KAcRawInput): Promise<void> {
  const lpId = await getCurrentLpId();
  if (!lpId) {
    redirect('/auth/sign-in?callbackUrl=/investor/kac/apply');
  }

  // 자격 게이트 — 소득 1억 OR 금융자산 5억 (자본시장법 시행령 § 11-2)
  if (!validateKAcCriteria(raw).ok) {
    redirect('/investor/kac/apply?err=criteria');
  }
  if (!validateKAcTerms(raw).ok) {
    redirect('/investor/kac/apply?err=terms');
  }

  // 세션·이름 조회는 트랜잭션 밖에서 — auth/cookie 해소가 tx 연결을 잡고 있지 않도록.
  const applicant = await getCurrentUser();
  const applicantName = applicant?.name ?? 'LP';
  const now = new Date();

  await prisma.$transaction((tx) =>
    persistKAcApplication(tx, { applicantId: lpId, applicantName, raw, now }),
  );

  revalidatePath('/investor/settings');
  revalidatePath('/investor/kac/apply');
  redirect('/investor/kac/apply?ok=1');
}
