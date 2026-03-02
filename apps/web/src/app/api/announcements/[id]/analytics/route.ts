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

// GET /api/announcements/[id]/analytics
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [announcement] = await (db as typeof db)
      .select()
      .from(announcements)
      .where(
        and(
          eq(announcements.id, params.id),
          eq(announcements.workspaceId, ctx.workspaceId)
        )
      )
      .limit(1);

    if (!announcement) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const impressions = announcement.impressionCount ?? 0;
    const clicks = announcement.clickCount ?? 0;
    const dismisses = announcement.dismissCount ?? 0;
    const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(1) : '0';
    const dismissRate = impressions > 0 ? ((dismisses / impressions) * 100).toFixed(1) : '0';

    return NextResponse.json({ impressions, clicks, ctr, dismissRate });
  } catch (error) {
    console.error('GET /api/announcements/[id]/analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
