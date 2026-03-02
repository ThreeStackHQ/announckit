// GET    /api/workspaces/[id]/announcements/[annId] — get single announcement
// PATCH  /api/workspaces/[id]/announcements/[annId] — update / activate / pause
// DELETE /api/workspaces/[id]/announcements/[annId] — delete
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, announcements } from "@/lib/db";
import { eq } from "drizzle-orm";
import {
  assertWorkspaceOwner,
  assertAnnouncementOwnership,
  handleOwnershipError,
} from "@/lib/assert-ownership";

const PatchSchema = z.object({
  title: z.string().min(1).max(200).trim().optional(),
  message: z.string().min(1).max(1000).trim().optional(),
  ctaLabel: z.string().max(100).trim().optional().nullable(),
  ctaUrl: z.string().url().max(2048).optional().nullable(),
  type: z.enum(["bar_top", "bar_bottom", "toast", "modal"]).optional(),
  status: z.enum(["draft", "active", "paused", "archived"]).optional(),
  backgroundColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  textColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  dismissible: z.boolean().optional(),
  targetUrlPattern: z.string().max(500).optional().nullable(),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string; annId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await assertWorkspaceOwner(params.id, session.user.id);
    const ann = await assertAnnouncementOwnership(params.annId, params.id);
    return NextResponse.json({ announcement: ann });
  } catch (err) {
    return handleOwnershipError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; annId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  try {
    await assertWorkspaceOwner(params.id, session.user.id);
    await assertAnnouncementOwnership(params.annId, params.id);

    const data = parsed.data;
    const updateValues: Record<string, unknown> = {
      ...data,
      updatedAt: new Date(),
    };

    if (data.startsAt !== undefined) {
      updateValues.startsAt = data.startsAt ? new Date(data.startsAt) : null;
    }
    if (data.endsAt !== undefined) {
      updateValues.endsAt = data.endsAt ? new Date(data.endsAt) : null;
    }

    const [updated] = await db
      .update(announcements)
      .set(updateValues)
      .where(eq(announcements.id, params.annId))
      .returning();

    return NextResponse.json({ announcement: updated });
  } catch (err) {
    return handleOwnershipError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; annId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await assertWorkspaceOwner(params.id, session.user.id);
    await assertAnnouncementOwnership(params.annId, params.id);

    await db
      .delete(announcements)
      .where(eq(announcements.id, params.annId));

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleOwnershipError(err);
  }
}
