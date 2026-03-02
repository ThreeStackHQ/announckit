export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db, announcements } from '@announckit/db';

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().min(1).max(1000).optional(),
  ctaText: z.string().max(100).optional().nullable(),
  ctaUrl: z.string().url().optional().nullable(),
  type: z.enum(['top_bar', 'bottom_bar', 'toast', 'modal']).optional(),
  bgColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  textColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  targetRules: z.record(z.unknown()).optional(),
  startAt: z.string().datetime().optional().nullable(),
  endAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().optional(),
});

async function getSessionWorkspace() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = (session.user as { id?: string }).id;
  const workspaceId = (session.user as { workspaceId?: string }).workspaceId;

  if (!userId || !workspaceId) return null;

  return { userId, workspaceId };
}

// GET /api/announcements/[id]
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [announcement] = await (db as typeof db)
      .select()
      .from(announcements)
      .where(
        and(
          eq(announcements.id, params.id),
          eq(announcements.workspaceId, ctx.workspaceId)
        )
      )
      .limit(1);

    if (!announcement) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ announcement });
  } catch (error) {
    console.error('GET /api/announcements/[id] error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/announcements/[id]
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify ownership
    const [existing] = await (db as typeof db)
      .select({ id: announcements.id })
      .from(announcements)
      .where(
        and(
          eq(announcements.id, params.id),
          eq(announcements.workspaceId, ctx.workspaceId)
        )
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const body: unknown = await request.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? 'Validation error' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateData: Partial<typeof announcements.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (data.title !== undefined) updateData.title = data.title;
    if (data.body !== undefined) updateData.body = data.body;
    if (data.ctaText !== undefined) updateData.ctaText = data.ctaText;
    if (data.ctaUrl !== undefined) updateData.ctaUrl = data.ctaUrl;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.bgColor !== undefined) updateData.bgColor = data.bgColor;
    if (data.textColor !== undefined) updateData.textColor = data.textColor;
    if (data.targetRules !== undefined) updateData.targetRules = data.targetRules;
    if (data.startAt !== undefined)
      updateData.startAt = data.startAt ? new Date(data.startAt) : null;
    if (data.endAt !== undefined)
      updateData.endAt = data.endAt ? new Date(data.endAt) : null;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    const [updated] = await (db as typeof db)
      .update(announcements)
      .set(updateData)
      .where(eq(announcements.id, params.id))
      .returning();

    return NextResponse.json({ announcement: updated });
  } catch (error) {
    console.error('PATCH /api/announcements/[id] error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/announcements/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify ownership
    const [existing] = await (db as typeof db)
      .select({ id: announcements.id })
      .from(announcements)
      .where(
        and(
          eq(announcements.id, params.id),
          eq(announcements.workspaceId, ctx.workspaceId)
        )
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    await (db as typeof db)
      .delete(announcements)
      .where(eq(announcements.id, params.id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/announcements/[id] error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
