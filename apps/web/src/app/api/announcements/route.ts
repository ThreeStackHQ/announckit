export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { eq, and, count } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db, announcements, workspaces } from '@announckit/db';
import { getUserTier, canCreateAnnouncement } from '@/lib/tier';

const createSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  ctaText: z.string().max(100).optional().nullable(),
  ctaUrl: z.string().url().optional().nullable(),
  type: z.enum(['top_bar', 'bottom_bar', 'toast', 'modal']).default('top_bar'),
  bgColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color')
    .default('#000000'),
  textColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color')
    .default('#ffffff'),
  targetRules: z.record(z.unknown()).default({}),
  startAt: z.string().datetime().optional().nullable(),
  endAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().default(true),
});

async function getSessionWorkspace() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = (session.user as { id?: string }).id;
  const workspaceId = (session.user as { workspaceId?: string }).workspaceId;

  if (!userId || !workspaceId) return null;

  return { userId, workspaceId };
}

// GET /api/announcements
export async function GET() {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await (db as typeof db)
      .select()
      .from(announcements)
      .where(eq(announcements.workspaceId, ctx.workspaceId))
      .orderBy(announcements.createdAt);

    return NextResponse.json({ announcements: rows });
  } catch (error) {
    console.error('GET /api/announcements error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/announcements
export async function POST(request: Request) {
  try {
    const ctx = await getSessionWorkspace();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = createSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? 'Validation error' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Check tier limits
    const tier = await getUserTier(ctx.userId);

    const [activeCountResult] = await (db as typeof db)
      .select({ value: count() })
      .from(announcements)
      .where(
        and(
          eq(announcements.workspaceId, ctx.workspaceId),
          eq(announcements.isActive, true)
        )
      );

    const activeCount = activeCountResult?.value ?? 0;

    if (!canCreateAnnouncement(tier, Number(activeCount))) {
      return NextResponse.json(
        {
          error: `Announcement limit reached for ${tier} plan. Upgrade to add more.`,
          code: 'LIMIT_REACHED',
          tier,
        },
        { status: 402 }
      );
    }

    const [announcement] = await (db as typeof db)
      .insert(announcements)
      .values({
        workspaceId: ctx.workspaceId,
        title: data.title,
        body: data.body,
        ctaText: data.ctaText ?? null,
        ctaUrl: data.ctaUrl ?? null,
        type: data.type,
        bgColor: data.bgColor,
        textColor: data.textColor,
        targetRules: data.targetRules,
        startAt: data.startAt ? new Date(data.startAt) : null,
        endAt: data.endAt ? new Date(data.endAt) : null,
        isActive: data.isActive,
      })
      .returning();

    return NextResponse.json({ announcement }, { status: 201 });
  } catch (error) {
    console.error('POST /api/announcements error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
