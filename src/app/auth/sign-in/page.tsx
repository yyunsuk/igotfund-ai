import { signIn } from '@/lib/auth';
import { MemoNote } from '@/components/ui/memo-note';
import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { SignInForm, type DemoAccount } from './_components/sign-in-form';

export const dynamic = 'force-dynamic';

async function signInAction(formData: FormData): Promise<void> {
  'use server';
  const callbackUrl = String(formData.get('callbackUrl') ?? '') || '/';
  try {
    await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      redirectTo: callbackUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      redirect(`/auth/sign-in?error=invalid&callbackUrl=${encodeURIComponent(callbackUrl)}`);
    }
    throw err;
  }
}

const ROLE_META: Record<
  UserRole,
  { label: string; tone: DemoAccount['tone']; describe: (n: string) => string }
> = {
  ADMIN: { label: 'ADMIN', tone: 'danger', describe: (n) => `${n} · 플랫폼 운영자 · impersonate 가능` },
  GP: { label: 'GP', tone: 'gp', describe: (n) => `${n} · 펀드 운용 + 결성 위저드` },
  LP: { label: 'LP', tone: 'lavender', describe: (n) => `${n} · 약정 + 포트폴리오 + Secondary` },
  FOUNDER: { label: 'Founder', tone: 'warn', describe: (n) => `${n} · 매물 등재 + 분기 IR + EXIT` },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const callbackUrl = sp.callbackUrl ?? '/';
  const hasError = sp.error === 'invalid';

  // DB에서 실 사용자 1명씩 — role 별 가장 데이터가 풍부한 user 선택.
  const oneOfEachRaw = await Promise.all([
    prisma.user.findFirst({
      where: { role: UserRole.ADMIN },
      select: { name: true, email: true, role: true },
    }),
    prisma.user.findFirst({
      where: { role: UserRole.GP },
      orderBy: { managedFunds: { _count: 'desc' } },
      select: { name: true, email: true, role: true },
    }),
    prisma.user.findFirst({
      where: { role: UserRole.LP },
      orderBy: { commitments: { _count: 'desc' } },
      select: { name: true, email: true, role: true },
    }),
    prisma.user.findFirst({
      where: { role: UserRole.FOUNDER },
      orderBy: { foundedDeals: { _count: 'desc' } },
      select: { name: true, email: true, role: true },
    }),
  ]);

  const demoAccounts: DemoAccount[] = oneOfEachRaw
    .filter((u): u is NonNullable<typeof u> => !!u)
    .map((u) => {
      const meta = ROLE_META[u.role];
      return {
        role: u.role,
        label: meta.label,
        description: meta.describe(u.name),
        email: u.email,
        tone: meta.tone,
      };
    });

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--canvas)] px-4 py-12">
      <div className="w-full max-w-[520px]">
        <MemoNote>SIGN IN · igotfund</MemoNote>
        <h1 className="mt-4 t-display-md">로그인</h1>
        <p className="mt-2 t-subhead">시드 계정으로 워크스페이스를 체험해 보세요.</p>

        <SignInForm
          signInAction={signInAction}
          callbackUrl={callbackUrl}
          hasError={hasError}
          demoAccounts={demoAccounts}
        />
      </div>
    </div>
  );
}
