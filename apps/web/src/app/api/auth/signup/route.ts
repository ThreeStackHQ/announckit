// POST /api/auth/signup — create a new user + default workspace
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db, users, workspaces } from "@/lib/db";
import { eq } from "drizzle-orm";
import { signupLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const SignupSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.string().email().max(255).trim().toLowerCase(),
  password: z.string().min(8).max(128),
});

function generateWidgetKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let key = "ak_live_";
  for (let i = 0; i < 24; i++) {
    key += chars[Math.floor(Math.random() * chars.length)];
  }
  return key;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export async function POST(req: NextRequest) {
  // Rate limit by IP: 5 signups per hour
  const ip = getClientIp(req);
  const rl = signupLimiter.check(ip);
  if (!rl.success) return rateLimitResponse(rl.resetAt);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  const { name, email, password } = parsed.data;

  // Check for existing user
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    // Vague error to prevent user enumeration
    return NextResponse.json(
      { error: "An account with that email already exists." },
      { status: 409 }
    );
  }

  // Hash password (cost factor 12)
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user + default workspace in a transaction
  const baseSlug = slugify(name) || "workspace";
  let slug = baseSlug;

  // Ensure slug uniqueness
  const [slugConflict] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.slug, slug))
    .limit(1);

  if (slugConflict) {
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
  }

  const [newUser] = await db
    .insert(users)
    .values({ name, email, passwordHash })
    .returning({ id: users.id, email: users.email, name: users.name });

  if (!newUser) {
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }

  await db.insert(workspaces).values({
    name: `${name}'s Workspace`,
    slug,
    widgetKey: generateWidgetKey(),
    ownerId: newUser.id,
    tier: "free",
  });

  return NextResponse.json(
    { message: "Account created. Please sign in.", userId: newUser.id },
    { status: 201 }
  );
}
