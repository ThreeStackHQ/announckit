export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db, workspaces } from '@announckit/db';
import { getUserTier } from '@/lib/tier';

async function getSessionWorkspace() {
  const session = await auth();
  if (!session?.user) return null;
  const userId = (session.user as { id?: string }).id;
  const workspaceId = (session.user as { workspaceId?: string }).workspaceId;
  if (!userId || !workspaceId) return null;
  return { userId, workspaceId };
}

// GET /api/workspace
export async function GET() {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [workspace] = await (db as typeof db)
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, ctx.workspaceId))
      .limit(1);

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const tier = await getUserTier(ctx.userId);

    return NextResponse.json({
      workspaceKey: workspace.workspaceKey,
      name: workspace.name,
      tier,
    });
  } catch (error) {
    console.error('GET /api/workspace error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
