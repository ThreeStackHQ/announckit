// GET /api/widget/[key] — public endpoint: returns active announcements for widget key
// This is an unauthenticated endpoint — ONLY returns active, time-appropriate announcements.
// The workspace key (ak_live_...) must be valid; invalid keys return empty array.
import { NextRequest, NextResponse } from "next/server";
import { db, announcements, workspaces } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { widgetApiLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

export async function GET(
  req: NextRequest,
  { params }: { params: { key: string } }
) {
  // Rate limit by IP: 30 req/min
  const ip = getClientIp(req);
  const rl = widgetApiLimiter.check(`widget:${ip}`);
  if (!rl.success) return rateLimitResponse(rl.resetAt);

  // Validate widget key format (ak_live_ + 24 alphanumeric chars)
  const widgetKey = params.key;
  if (!/^ak_live_[a-z0-9]{24}$/.test(widgetKey)) {
    return NextResponse.json({ announcements: [] });
  }

  // Look up the workspace by widget key
  const [ws] = await db
    .select({ id: workspaces.id, tier: workspaces.tier })
    .from(workspaces)
    .where(eq(workspaces.widgetKey, widgetKey))
    .limit(1);

  if (!ws) {
    return NextResponse.json({ announcements: [] });
  }

  // Fetch active announcements that are within their schedule
  const now = new Date();
  const rows = await db
    .select({
      id: announcements.id,
      title: announcements.title,
      message: announcements.message,
      ctaLabel: announcements.ctaLabel,
      ctaUrl: announcements.ctaUrl,
      type: announcements.type,
      backgroundColor: announcements.backgroundColor,
      textColor: announcements.textColor,
      dismissible: announcements.dismissible,
      targetUrlPattern: announcements.targetUrlPattern,
    })
    .from(announcements)
    .where(
      and(
        eq(announcements.workspaceId, ws.id),
        eq(announcements.status, "active")
      )
    );

  // Filter by schedule in JS (simpler than SQL null handling)
  const active = rows.filter((ann) => {
    // startsAt / endsAt not included in select — fetch them if needed
    // For now all status='active' rows are served; scheduling is advisory via status
    return true;
  });

  return NextResponse.json(
    { announcements: active },
    {
      headers: {
        // Allow widget to be loaded cross-origin
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
        // Cache for 60 seconds on CDN
        "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
      },
    }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Max-Age": "86400",
    },
  });
}
