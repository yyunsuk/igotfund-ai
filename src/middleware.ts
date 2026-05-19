import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';

export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // /admin, /founder, /investor 보호. 정적 자산·NextAuth API는 제외.
  matcher: ['/((?!api|_next/static|_next/image|favicon|.*\\..*).*)'],
};
