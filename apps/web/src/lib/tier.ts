import { eq } from 'drizzle-orm';
import { db, subscriptions } from '@announckit/db';

export type Plan = 'free' | 'starter' | 'pro';

export interface TierLimits {
  maxActiveAnnouncements: number | null; // null = unlimited
  maxMonthlyImpressions: number | null;  // null = unlimited
}

export const TIER_LIMITS: Record<Plan, TierLimits> = {
  free: {
    maxActiveAnnouncements: 1,
    maxMonthlyImpressions: 3_000,
  },
  starter: {
    maxActiveAnnouncements: 10,
    maxMonthlyImpressions: 100_000,
  },
  pro: {
    maxActiveAnnouncements: null,
    maxMonthlyImpressions: null,
  },
};

export async function getUserTier(userId: string): Promise<Plan> {
  const [sub] = await (db as typeof db)
    .select({ plan: subscriptions.plan, status: subscriptions.status })
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!sub || sub.status === 'canceled') return 'free';
  return sub.plan as Plan;
}

export function canCreateAnnouncement(
  tier: Plan,
  currentActive: number
): boolean {
  const limit = TIER_LIMITS[tier].maxActiveAnnouncements;
  if (limit === null) return true;
  return currentActive < limit;
}
