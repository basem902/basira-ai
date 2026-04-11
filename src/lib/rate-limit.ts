// In-memory rate limiter for auth actions. Not suitable for multi-instance
// deployments — replace with Redis/Upstash when scaling horizontally.
const buckets = new Map<string, { tokens: number; lastRefill: number }>();

export interface RateLimitOptions {
  maxTokens: number;   // e.g. 5 attempts
  refillInterval: number; // e.g. 60_000 ms
}

export function rateLimit(key: string, opts: RateLimitOptions): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { tokens: opts.maxTokens, lastRefill: now };

  const elapsed = now - bucket.lastRefill;
  const refill = Math.floor(elapsed / opts.refillInterval) * opts.maxTokens;
  if (refill > 0) {
    bucket.tokens = Math.min(opts.maxTokens, bucket.tokens + refill);
    bucket.lastRefill = now;
  }

  if (bucket.tokens <= 0) {
    buckets.set(key, bucket);
    return { allowed: false, retryAfterMs: opts.refillInterval - (elapsed % opts.refillInterval) };
  }

  bucket.tokens -= 1;
  buckets.set(key, bucket);
  return { allowed: true, retryAfterMs: 0 };
}

// Clean up stale buckets periodically to avoid memory leaks on long-running instances
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const cutoff = Date.now() - 30 * 60_000;
    for (const [k, b] of buckets) if (b.lastRefill < cutoff) buckets.delete(k);
  }, 5 * 60_000).unref?.();
}
