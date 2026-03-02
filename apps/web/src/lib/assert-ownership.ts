/**
 * IDOR protection helpers.
 * Always call assertWorkspaceOwner before returning workspace data.
 */
import { db, workspaces, announcements } from "./db";
import { eq, and } from "drizzle-orm";

export class ForbiddenError extends Error {
  readonly statusCode = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

/** Verify that userId owns the workspace. Returns the workspace row. */
export async function assertWorkspaceOwner(workspaceId: string, userId: string) {
  const [ws] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  if (!ws) throw new NotFoundError("Workspace not found");
  if (ws.ownerId !== userId) throw new ForbiddenError("Access denied");

  return ws;
}

/** Verify that the announcement belongs to workspaceId. Returns announcement row. */
export async function assertAnnouncementOwnership(
  announcementId: string,
  workspaceId: string
) {
  const [ann] = await db
    .select()
    .from(announcements)
    .where(
      and(
        eq(announcements.id, announcementId),
        eq(announcements.workspaceId, workspaceId)
      )
    )
    .limit(1);

  if (!ann) throw new NotFoundError("Announcement not found");

  return ann;
}

/** Turn ownership/notfound errors into JSON responses */
export function handleOwnershipError(err: unknown): Response {
  if (err instanceof ForbiddenError) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (err instanceof NotFoundError) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }
  throw err;
}
