export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, announcements, announcementEvents } from '@announckit/db';
import { checkRateLimit } from '@/lib/rate-limit';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const trackSchema = z.object({
  announcementId: z.string().uuid(),
  eventType: z.enum(['impression', 'click', 'dismiss']),
  sessionId: z.string().max(64),
  pageUrl: z.string().max(2000).default(''),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

  if (!checkRateLimit(`widget-track:${ip}`, 500)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = trackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation error' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const { announcementId, eventType, sessionId, pageUrl } = parsed.data;

    // Find the announcement (verify it exists and get workspaceId)
    const [announcement] = await (db as typeof db)
      .select({ id: announcements.id, workspaceId: announcements.workspaceId })
      .from(announcements)
      .where(eq(announcements.id, announcementId))
      .limit(1);

    if (!announcement) {
      // Silently succeed (don't leak info about non-existent IDs)
      return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
    }

    // Insert event
    await (db as typeof db).insert(announcementEvents).values({
      announcementId,
      workspaceId: announcement.workspaceId,
      eventType,
      sessionId,
      pageUrl,
    });

    // Increment counter
    const counterField =
      eventType === 'impression'
        ? announcements.impressionCount
        : eventType === 'click'
        ? announcements.clickCount
        : announcements.dismissCount;

    await (db as typeof db)
      .update(announcements)
      .set({
        [counterField.name]: sql`${counterField} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(announcements.id, announcementId));

    return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error('POST /api/widget/track error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
