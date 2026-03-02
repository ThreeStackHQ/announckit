export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db, announcements, announcementEvents } from '@announckit/db';

async function getSessionWorkspace() {
  const session = await auth();
  if (!session?.user) return null;
  const userId = (session.user as { id?: string }).id;
  const workspaceId = (session.user as { workspaceId?: string }).workspaceId;
  if (!userId || !workspaceId) return null;
  return { userId, workspaceId };
}

// GET /api/analytics
export async function GET() {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await (db as typeof db)
      .select()
      .from(announcements)
      .where(eq(announcements.workspaceId, ctx.workspaceId));

    // Fetch top pages from events
    let topPages: { url: string; count: number }[] = [];
    try {
      const events = await (db as typeof db)
        .select()
        .from(announcementEvents)
        .where(eq(announcementEvents.workspaceId, ctx.workspaceId));

      const pageMap: Record<string, number> = {};
      for (const ev of events) {
        if (ev.pageUrl) {
          pageMap[ev.pageUrl] = (pageMap[ev.pageUrl] ?? 0) + 1;
        }
      }
      topPages = Object.entries(pageMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([url, count]) => ({ url, count }));
    } catch {
      // events table may be empty
    }

    let totalImpressions = 0;
    let totalClicks = 0;
    let activeCount = 0;

    const announcementStats = rows.map((a) => {
      const impressions = a.impressionCount ?? 0;
      const clicks = a.clickCount ?? 0;
      const dismisses = a.dismissCount ?? 0;
      totalImpressions += impressions;
      totalClicks += clicks;
      if (a.isActive) activeCount++;

      const ctr = impressions > 0 ? parseFloat(((clicks / impressions) * 100).toFixed(1)) : 0;
      const dismissRate = impressions > 0 ? parseFloat(((dismisses / impressions) * 100).toFixed(1)) : 0;

      return {
        id: a.id,
        title: a.title,
        type: a.type,
        isActive: a.isActive,
        impressions,
        clicks,
        ctr,
        dismissRate,
      };
    });

    const avgCtr =
      announcementStats.length > 0
        ? parseFloat((announcementStats.reduce((s, a) => s + a.ctr, 0) / announcementStats.length).toFixed(1))
        : 0;

    return NextResponse.json({
      totalImpressions,
      totalClicks,
      avgCtr,
      activeCount,
      announcements: announcementStats,
      topPages,
    });
  } catch (error) {
    console.error('GET /api/analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
