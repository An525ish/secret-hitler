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
