// GET  /api/workspaces — list workspaces owned by the current user
// POST /api/workspaces — not supported (workspace is auto-created on signup)
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, workspaces } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      widgetKey: workspaces.widgetKey,
      tier: workspaces.tier,
      impressionsThisMonth: workspaces.impressionsThisMonth,
      createdAt: workspaces.createdAt,
    })
    .from(workspaces)
    .where(eq(workspaces.ownerId, session.user.id));

  return NextResponse.json({ workspaces: rows });
}
