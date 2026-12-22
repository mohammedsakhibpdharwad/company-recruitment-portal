interface RateLimitEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __sakhinexRateLimits?: Map<string, RateLimitEntry>;
};

const store = globalForRateLimit.__sakhinexRateLimits ?? new Map<string, RateLimitEntry>();
if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.__sakhinexRateLimits = store;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const entry = store.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => ts > windowStart);

  if (recent.length >= maxRequests) {
    const oldestInWindow = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + windowMs - now) / 1000));
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  // Periodic cleanup to prevent unbounded map growth
  if (store.size > 5000) {
    for (const [k, v] of store.entries()) {
      const valid = v.timestamps.filter((ts) => ts > windowStart);
      if (valid.length === 0) store.delete(k);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0
  };
}

export function resetRateLimitsForTests() {
  store.clear();
}
