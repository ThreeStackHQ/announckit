import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface User {
    id: string;
    workspaceId?: string | null;
    workspaceKey?: string | null;
  }

  interface Session {
    user: {
      id: string;
      workspaceId?: string | null;
      workspaceKey?: string | null;
    } & DefaultSession['user'];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    workspaceId?: string | null;
    workspaceKey?: string | null;
  }
}
