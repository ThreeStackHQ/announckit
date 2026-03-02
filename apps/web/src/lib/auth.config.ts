import type { NextAuthConfig } from 'next-auth';

// Auth config without DB imports (used by middleware edge runtime)
export const authConfig: NextAuthConfig = {
  providers: [], // filled in auth.ts
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    authorized({ auth }) {
      return !!auth?.user;
    },
  },
};
