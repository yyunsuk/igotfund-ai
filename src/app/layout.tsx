import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { Toaster } from 'sonner';
import { ImpersonateBanner } from '@/components/shell/impersonate-banner';
import './globals.css';

export const metadata: Metadata = {
  title: 'igotfund — GP-first AI 1인 창업 펀드 OS',
  description:
    'AI 1인 창업자에 투자하는 GP를 위한 풀스택 OS. 펀드 결성·LP 모집·매물 sourcing·운용·정산·EXIT까지.',
  icons: {
    icon: '/favicon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#010102',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body
        className="font-sans antialiased min-h-screen bg-[var(--canvas)] text-[var(--ink)]"
        // 일부 브라우저 익스텐션(AutoFill ATM 등)이 <body>에 data-* 속성을 주입해
        // SSR/CSR 마크업이 어긋남 → React hydration warning 발생. 익스텐션 주입은
        // 의도된 외부 변경이므로 경고만 억제 (실제 미스매치 마스킹 위험 없음).
        suppressHydrationWarning
      >
        <Suspense fallback={null}>
          <ImpersonateBanner />
        </Suspense>
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'var(--surface-2)',
              border: '1px solid var(--hairline)',
              color: 'var(--ink)',
            },
          }}
        />
      </body>
    </html>
  );
}
