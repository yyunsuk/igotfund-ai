// Edge-safe Auth.js v5 config — middleware (Edge runtime)에서 import. Providers는 auth.ts에 둠.
import type { NextAuthConfig } from 'next-auth';
import type { UserRole } from '@prisma/client';

const PROTECTED_PREFIXES = ['/admin', '/founder', '/investor'];

export const authConfig: NextAuthConfig = {
  pages: { signIn: '/auth/sign-in' },
  providers: [],
  session: { strategy: 'jwt' },
  trustHost: true,
  callbacks: {
    authorized: ({ auth, request }) => {
      const path = request.nextUrl.pathname;
      const isProtected = PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(p + '/'));
      if (!isProtected) return true;
      return Boolean(auth?.user);
    },
    jwt: ({ token, user }) => {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    session: ({ session, token }) => {
      if (session.user && typeof token.id === 'string') {
        session.user.id = token.id;
        session.user.role = token.role as UserRole;
      }
      return session;
    },
  },
};
