// POST /api/track/impression
// Records an impression for an announcement.
// Deduplicates by (visitorHash + announcementId) per day to prevent stuffing.
// workspaceId is resolved server-side — never trusted from client.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "crypto";
import { db, announcements, impressionLogs, workspaces } from "@/lib/db";
import { eq, and, gte } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { impressionLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const TrackSchema = z.object({
  announcementId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  // Rate limit: 60 impressions per IP per minute (burst tolerance for page loads)
  const ip = getClientIp(req);
  const rl = impressionLimiter.check(`imp:${ip}`);
  if (!rl.success) return rateLimitResponse(rl.resetAt);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = TrackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  const { announcementId } = parsed.data;

  // Resolve workspaceId server-side (IDOR protection — don't trust client)
  const [ann] = await db
    .select({
      id: announcements.id,
      workspaceId: announcements.workspaceId,
      status: announcements.status,
    })
    .from(announcements)
    .where(
      and(
        eq(announcements.id, announcementId),
        eq(announcements.status, "active")
      )
    )
    .limit(1);

  if (!ann) {
    // Return 200 silently — don't reveal whether announcement exists
    return NextResponse.json({ ok: true });
  }

  const workspaceId = ann.workspaceId;

  // Privacy-preserving visitor hash: SHA-256(ip + userAgent + YYYY-MM-DD)
  const ua = req.headers.get("user-agent") ?? "";
  const today = new Date().toISOString().slice(0, 10);
  const visitorHash = createHash("sha256")
    .update(`${ip}:${ua}:${today}`)
    .digest("hex");

  // Deduplication: has this visitor already been counted today for this announcement?
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);

  const [existing] = await db
    .select({ id: impressionLogs.id })
    .from(impressionLogs)
    .where(
      and(
        eq(impressionLogs.announcementId, announcementId),
        eq(impressionLogs.visitorHash, visitorHash),
        gte(impressionLogs.recordedAt, dayStart)
      )
    )
    .limit(1);

  if (existing) {
    // Already counted today
    return NextResponse.json({ ok: true, duplicate: true });
  }

  // Insert log + increment counters
  await db.insert(impressionLogs).values({
    announcementId,
    workspaceId,
    visitorHash,
  });

  await db
    .update(announcements)
    .set({
      impressionCount: sql`${announcements.impressionCount} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(announcements.id, announcementId));

  await db
    .update(workspaces)
    .set({
      impressionsThisMonth: sql`${workspaces.impressionsThisMonth} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(workspaces.id, workspaceId));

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
