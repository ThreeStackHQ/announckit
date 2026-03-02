export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db, announcements } from '@announckit/db';

async function getSessionWorkspace() {
  const session = await auth();
  if (!session?.user) return null;
  const userId = (session.user as { id?: string }).id;
  const workspaceId = (session.user as { workspaceId?: string }).workspaceId;
  if (!userId || !workspaceId) return null;
  return { userId, workspaceId };
}

// POST /api/announcements/[id]/toggle
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [existing] = await (db as typeof db)
      .select()
      .from(announcements)
      .where(
        and(
          eq(announcements.id, params.id),
          eq(announcements.workspaceId, ctx.workspaceId)
        )
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const [updated] = await (db as typeof db)
      .update(announcements)
      .set({ isActive: !existing.isActive, updatedAt: new Date() })
      .where(eq(announcements.id, params.id))
      .returning();

    return NextResponse.json({ announcement: updated });
  } catch (error) {
    console.error('POST /api/announcements/[id]/toggle error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
