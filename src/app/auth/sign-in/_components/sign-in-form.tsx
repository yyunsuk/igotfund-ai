'use client';

// Sign-in 폼 (client) — 데모 계정 카드 클릭 시 자동 채움 + 즉시 제출.
import { useRef, useState, useTransition } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { TextInput } from '@/components/ui/text-input';
import { FormLabel } from '@/components/ui/form-label';

export interface DemoAccount {
  role: 'ADMIN' | 'GP' | 'LP' | 'FOUNDER';
  label: string;
  description: string;
  email: string;
  tone: 'danger' | 'gp' | 'lavender' | 'warn';
}

interface Props {
  signInAction: (formData: FormData) => Promise<void>;
  callbackUrl: string;
  hasError: boolean;
  demoAccounts: DemoAccount[];
}

export function SignInForm({ signInAction, callbackUrl, hasError, demoAccounts }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('demo1357');
  const [pending, startTransition] = useTransition();

  const submit = (mode: 'submit' | 'prefill', acc?: DemoAccount) => {
    if (acc) {
      setEmail(acc.email);
      setPassword('demo1357');
    }
    if (mode === 'submit' && formRef.current) {
      startTransition(() => {
        const fd = new FormData(formRef.current!);
        // 값을 최신으로 강제 — setState 직후 form submit 타이밍 이슈 회피
        if (acc) {
          fd.set('email', acc.email);
          fd.set('password', 'demo1357');
        }
        signInAction(fd);
      });
    }
  };

  return (
    <>
      <Card className="mt-6 p-6">
        <form
          ref={formRef}
          action={(fd) => startTransition(() => signInAction(fd))}
          className="space-y-4"
        >
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <div>
            <FormLabel htmlFor="email">이메일</FormLabel>
            <TextInput
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="gp.jung@igotfund.io"
              variant="soft"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <FormLabel htmlFor="password">비밀번호</FormLabel>
            <TextInput
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="demo1357"
              variant="soft"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {hasError && (
            <p className="text-[12px] text-[var(--danger)]">
              이메일 또는 비밀번호가 일치하지 않습니다.
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            size="md"
            className="w-full justify-center"
            disabled={pending}
          >
            {pending ? '로그인 중…' : '로그인'}
          </Button>
        </form>
      </Card>

      <Card className="mt-4 p-5">
        <div className="t-eyebrow text-[var(--ink-tertiary)] mb-1">DEMO ACCOUNTS</div>
        <p className="t-caption text-[var(--ink-subtle)] mb-3">
          공통 비밀번호 · <span className="mono text-[var(--ink)]">demo1357</span> ·{' '}
          <span className="text-[var(--gp-trust)]">카드 클릭 = 즉시 로그인</span>
        </p>
        <div className="grid sm:grid-cols-2 gap-2">
          {demoAccounts.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => submit('submit', acc)}
              disabled={pending}
              className="text-left rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] hover:border-[var(--gp-trust)] transition-colors p-3 flex items-start gap-3 disabled:opacity-50"
            >
              <div className="flex flex-col items-start gap-1 min-w-[60px]">
                <Pill tone={acc.tone}>{acc.label}</Pill>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-medium truncate">{acc.description}</div>
                <div className="t-caption mono text-[var(--ink-tertiary)] truncate">
                  {acc.email}
                </div>
              </div>
              <span className="text-[16px] text-[var(--gp-trust)]">→</span>
            </button>
          ))}
        </div>
        <p className="t-caption text-[var(--ink-tertiary)] mt-3">
          ADMIN 으로 로그인하면 <a href="/admin/users" className="text-[var(--gp-trust)] hover:underline">사용자 페이지</a>에서 다른 사용자로 impersonate 할 수 있습니다.
        </p>
      </Card>
    </>
  );
}
