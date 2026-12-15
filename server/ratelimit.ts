import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  tokens: number;
  lastRefill: number;
}

export function createRateLimiter(maxPerMinute: number) {
  const buckets = new Map<string, Bucket>();
  const refillPerMs = maxPerMinute / 60_000;
  const ttlMs = 10 * 60_000;
  const maxEntries = 10_000;
  let lastCleanup = Date.now();

  const prune = (now: number) => {
    if (now - lastCleanup < 60_000 && buckets.size < maxEntries) {
      return;
    }
    lastCleanup = now;
    for (const [key, entry] of buckets.entries()) {
      if (now - entry.lastRefill > ttlMs) {
        buckets.delete(key);
      }
    }
    if (buckets.size >= maxEntries) {
      for (const key of buckets.keys()) {
        buckets.delete(key);
        if (buckets.size < maxEntries / 2) break;
      }
    }
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    prune(now);

    let bucket = buckets.get(ip);

    if (!bucket) {
      bucket = { tokens: maxPerMinute, lastRefill: now };
      buckets.set(ip, bucket);
    } else {
      const elapsed = now - bucket.lastRefill;
      bucket.tokens = Math.min(maxPerMinute, bucket.tokens + elapsed * refillPerMs);
      bucket.lastRefill = now;
    }

    if (bucket.tokens < 1) {
      res.status(429).json({ error: 'Too many requests; please wait a moment and try again.' });
      return;
    }

    bucket.tokens -= 1;
    next();
  };
}
