export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq, and, or, isNull, lte, gte, sql } from 'drizzle-orm';
import { db, announcements, workspaces, subscriptions } from '@announckit/db';
import { checkRateLimit } from '@/lib/rate-limit';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

  if (!checkRateLimit(`widget-get:${ip}`, 100)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get('key');

  if (!key || !key.startsWith('ak_live_')) {
    return NextResponse.json(
      { error: 'Invalid workspace key' },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Find workspace by key
  const [workspace] = await (db as typeof db)
    .select()
    .from(workspaces)
    .where(eq(workspaces.workspaceKey, key))
    .limit(1);

  if (!workspace) {
    return NextResponse.json(
      { error: 'Workspace not found' },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const now = new Date();

  // Fetch active announcements with time filtering
  const activeAnnouncements = await (db as typeof db)
    .select()
    .from(announcements)
    .where(
      and(
        eq(announcements.workspaceId, workspace.id),
        eq(announcements.isActive, true),
        or(isNull(announcements.startAt), lte(announcements.startAt, now)),
        or(isNull(announcements.endAt), gte(announcements.endAt, now))
      )
    )
    .orderBy(announcements.createdAt);

  // Get subscription plan for tier info
  const [sub] = await (db as typeof db)
    .select({ plan: subscriptions.plan })
    .from(subscriptions)
    .where(eq(subscriptions.userId, workspace.userId))
    .limit(1);

  const tier = sub?.plan ?? 'free';

  return NextResponse.json(
    {
      announcements: activeAnnouncements,
      workspace: {
        id: workspace.id,
        tier,
      },
    },
    { headers: CORS_HEADERS }
  );
}
