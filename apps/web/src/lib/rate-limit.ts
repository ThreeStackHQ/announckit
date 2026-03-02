/**
 * In-memory sliding-window rate limiter.
 *
 * ⚠️  Single-instance only.
 *     For multi-instance / serverless production deployments,
 *     replace with Upstash Redis (@upstash/ratelimit).
 *
 * Usage:
 *   const limiter = new RateLimiter({ limit: 10, windowMs: 60_000 });
 *   const result = await limiter.check(ip);
 *   if (!result.success) return new Response('Too Many Requests', { status: 429 });
 */

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number; // epoch ms
}

interface RateLimiterOptions {
  /** Max requests per window */
  limit: number;
  /** Window size in milliseconds */
  windowMs: number;
}

interface WindowEntry {
  timestamps: number[];
}

const store = new Map<string, WindowEntry>();

// Periodic GC — clean up expired keys every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    // If all timestamps are older than 10 minutes, evict
    if (entry.timestamps.every((t) => now - t > 600_000)) {
      store.delete(key);
    }
  }
}, 5 * 60_000);

export class RateLimiter {
  private readonly limit: number;
  private readonly windowMs: number;

  constructor({ limit, windowMs }: RateLimiterOptions) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  check(key: string): RateLimitResult {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    const entry = store.get(key) ?? { timestamps: [] };

    // Slide the window — drop timestamps older than windowStart
    entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

    if (entry.timestamps.length >= this.limit) {
      const oldestInWindow = entry.timestamps[0];
      const resetAt = oldestInWindow + this.windowMs;
      store.set(key, entry);
      return { success: false, remaining: 0, resetAt };
    }

    entry.timestamps.push(now);
    store.set(key, entry);

    return {
      success: true,
      remaining: this.limit - entry.timestamps.length,
      resetAt: now + this.windowMs,
    };
  }
}

// ─── Pre-configured limiters ─────────────────────────────────────────────────

/** Signup: 5 accounts per IP per hour */
export const signupLimiter = new RateLimiter({ limit: 5, windowMs: 60 * 60_000 });

/** Login: 10 attempts per IP per 15 minutes */
export const loginLimiter = new RateLimiter({ limit: 10, windowMs: 15 * 60_000 });

/** Impression tracking: 60 per IP per minute (burst tolerance) */
export const impressionLimiter = new RateLimiter({ limit: 60, windowMs: 60_000 });

/** Click tracking: 10 clicks per announcement per IP per minute (click fraud) */
export const clickLimiter = new RateLimiter({ limit: 10, windowMs: 60_000 });

/** Widget script API: 30 req/min per key */
export const widgetApiLimiter = new RateLimiter({ limit: 30, windowMs: 60_000 });

/** Announcement creation: 20 per workspace per hour */
export const announcementCreateLimiter = new RateLimiter({ limit: 20, windowMs: 60 * 60_000 });

// ─── Helper to get client IP from Next.js request ────────────────────────────
export function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

// ─── Rate limit response helper ───────────────────────────────────────────────
export function rateLimitResponse(resetAt: number): Response {
  return new Response(
    JSON.stringify({ error: "Too many requests. Please try again later." }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)),
        "X-RateLimit-Reset": String(resetAt),
      },
    }
  );
}
