// In-memory sliding window rate limiter

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now - entry.windowStart > 60_000) {
      store.delete(key);
    }
  }
}, 5 * 60_000);

/**
 * Check rate limit with sliding window (1 minute)
 * @returns true if within limit, false if exceeded
 */
export function checkRateLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now - entry.windowStart > 60_000) {
    // New window
    store.set(key, { count: 1, windowStart: now });
    return true;
  }

  if (entry.count >= limit) {
    return false;
  }

  entry.count++;
  return true;
}
