// GET    /api/workspaces/[id] — get workspace details
// PATCH  /api/workspaces/[id] — update workspace name
// DELETE /api/workspaces/[id] — delete workspace
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, workspaces } from "@/lib/db";
import { eq } from "drizzle-orm";
import {
  assertWorkspaceOwner,
  handleOwnershipError,
} from "@/lib/assert-ownership";

const PatchSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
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
    const ws = await assertWorkspaceOwner(params.id, session.user.id);
    return NextResponse.json({ workspace: ws });
  } catch (err) {
    return handleOwnershipError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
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
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  try {
    await assertWorkspaceOwner(params.id, session.user.id);
    const [updated] = await db
      .update(workspaces)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(workspaces.id, params.id))
      .returning();
    return NextResponse.json({ workspace: updated });
  } catch (err) {
    return handleOwnershipError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await assertWorkspaceOwner(params.id, session.user.id);
    await db.delete(workspaces).where(eq(workspaces.id, params.id));
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleOwnershipError(err);
  }
}
