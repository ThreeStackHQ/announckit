// GET  /api/workspaces/[id]/announcements — list announcements in workspace
// POST /api/workspaces/[id]/announcements — create announcement
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, announcements, workspaces } from "@/lib/db";
import { eq } from "drizzle-orm";
import {
  assertWorkspaceOwner,
  handleOwnershipError,
} from "@/lib/assert-ownership";
import {
  announcementCreateLimiter,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

// Tier limits
const TIER_LIMITS: Record<string, number> = {
  free: 1,
  starter: 10,
  pro: Infinity,
};

const CreateAnnouncementSchema = z.object({
  title: z.string().min(1).max(200).trim(),
  message: z.string().min(1).max(1000).trim(),
  ctaLabel: z.string().max(100).trim().optional(),
  ctaUrl: z.string().url().max(2048).optional(),
  type: z.enum(["bar_top", "bar_bottom", "toast", "modal"]).default("bar_top"),
  backgroundColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#f59e0b"),
  textColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#000000"),
  dismissible: z.boolean().default(true),
  targetUrlPattern: z.string().max(500).optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await assertWorkspaceOwner(params.id, session.user.id);

    const rows = await db
      .select()
      .from(announcements)
      .where(eq(announcements.workspaceId, params.id));

    return NextResponse.json({ announcements: rows });
  } catch (err) {
    return handleOwnershipError(err);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate limit: 20 announcements created per workspace per hour
  const ip = getClientIp(req);
  const rl = announcementCreateLimiter.check(`announcement:${params.id}:${ip}`);
  if (!rl.success) return rateLimitResponse(rl.resetAt);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = CreateAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  try {
    const ws = await assertWorkspaceOwner(params.id, session.user.id);

    // Enforce tier limits: count existing non-archived announcements
    const limit = TIER_LIMITS[ws.tier] ?? 1;
    if (limit !== Infinity) {
      const existing = await db
        .select({ id: announcements.id })
        .from(announcements)
        .where(eq(announcements.workspaceId, params.id));

      // Count all announcements (archived ones still count toward the limit to prevent gaming)
      const nonArchived = existing.length;
      if (nonArchived >= limit) {
        return NextResponse.json(
          {
            error: `Your ${ws.tier} plan allows ${limit} announcement(s). Upgrade to add more.`,
          },
          { status: 403 }
        );
      }
    }

    const data = parsed.data;
    const [ann] = await db
      .insert(announcements)
      .values({
        workspaceId: params.id,
        ...data,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
        status: "draft",
      })
      .returning();

    return NextResponse.json({ announcement: ann }, { status: 201 });
  } catch (err) {
    return handleOwnershipError(err);
  }
}
