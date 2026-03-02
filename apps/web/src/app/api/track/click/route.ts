// POST /api/track/click
// Records a CTA click for an announcement.
// Rate-limited per IP+announcement to prevent click fraud.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "crypto";
import { db, announcements, clickLogs } from "@/lib/db";
import { eq, and, gte } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { clickLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const TrackClickSchema = z.object({
  announcementId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = TrackClickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  const { announcementId } = parsed.data;

  // Rate limit: 10 clicks per IP per announcement per minute (click fraud)
  const rl = clickLimiter.check(`click:${ip}:${announcementId}`);
  if (!rl.success) return rateLimitResponse(rl.resetAt);

  // Verify announcement is active
  const [ann] = await db
    .select({ id: announcements.id, status: announcements.status })
    .from(announcements)
    .where(eq(announcements.id, announcementId))
    .limit(1);

  if (!ann || ann.status !== "active") {
    return NextResponse.json({ ok: true });
  }

  // Privacy-preserving visitor hash
  const ua = req.headers.get("user-agent") ?? "";
  const today = new Date().toISOString().slice(0, 10);
  const visitorHash = createHash("sha256")
    .update(`${ip}:${ua}:${today}:click`)
    .digest("hex");

  // Deduplication: 1 click per visitor per announcement per day
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);

  const [existing] = await db
    .select({ id: clickLogs.id })
    .from(clickLogs)
    .where(
      and(
        eq(clickLogs.announcementId, announcementId),
        eq(clickLogs.visitorHash, visitorHash),
        gte(clickLogs.recordedAt, dayStart)
      )
    )
    .limit(1);

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  await db.insert(clickLogs).values({ announcementId, visitorHash });

  await db
    .update(announcements)
    .set({
      clickCount: sql`${announcements.clickCount} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(announcements.id, announcementId));

  return NextResponse.json({ ok: true }, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
