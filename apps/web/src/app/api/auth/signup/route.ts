export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, users, workspaces } from '@announckit/db';

const signupSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required').max(100),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? 'Validation error' },
        { status: 400 }
      );
    }

    const { email, password, name } = parsed.data;

    // Check existing user
    const [existing] = await (db as typeof db)
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const workspaceKey = `ak_live_${crypto.randomBytes(32).toString('hex')}`;

    // Create user
    const [newUser] = await (db as typeof db)
      .insert(users)
      .values({ email, name, passwordHash })
      .returning();

    if (!newUser) {
      throw new Error('Failed to create user');
    }

    // Create workspace
    const [workspace] = await (db as typeof db)
      .insert(workspaces)
      .values({
        userId: newUser.id,
        name: `${name}'s Workspace`,
        workspaceKey,
        plan: 'free',
      })
      .returning();

    return NextResponse.json(
      {
        success: true,
        userId: newUser.id,
        workspaceId: workspace?.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
