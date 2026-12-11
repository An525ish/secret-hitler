export interface Bucket {
  take(cost?: number): boolean;
}

/** Token bucket: `capacity` burst, refilled continuously at `refillPerSec`. */
export function createBucket(capacity: number, refillPerSec: number, now = Date.now): Bucket {
  let tokens = capacity;
  let last = now();
  return {
    take(cost = 1) {
      const t = now();
      tokens = Math.min(capacity, tokens + ((t - last) / 1000) * refillPerSec);
      last = t;
      if (tokens < cost) return false;
      tokens -= cost;
      return true;
    },
  };
}

/** One bucket per key (client IP), shared by every connection with that key. */
export interface BucketPool {
  take(key: string, cost?: number): boolean;
  /** Drops buckets idle long enough to be full again: forgetting them changes nothing. */
  prune(): void;
  readonly size: number;
}

export function createBucketPool(
  capacity: number,
  refillPerSec: number,
  now = Date.now,
): BucketPool {
  const refillMs = (capacity / refillPerSec) * 1000;
  const entries = new Map<string, { bucket: Bucket; lastUsed: number }>();
  return {
    take(key, cost = 1) {
      let entry = entries.get(key);
      if (!entry) {
        entry = { bucket: createBucket(capacity, refillPerSec, now), lastUsed: 0 };
        entries.set(key, entry);
      }
      entry.lastUsed = now();
      return entry.bucket.take(cost);
    },
    prune() {
      const t = now();
      for (const [key, entry] of entries) {
        if (t - entry.lastUsed >= refillMs) entries.delete(key);
      }
    },
    get size() {
      return entries.size;
    },
  };
}
