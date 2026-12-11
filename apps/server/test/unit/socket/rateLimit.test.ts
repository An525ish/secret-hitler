import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBucket, createBucketPool } from '../../../src/socket/rateLimit.ts';

describe('rate limit bucket', () => {
  it('allows a burst up to capacity, then refills over time', () => {
    let now = 0;
    const bucket = createBucket(3, 2, () => now);
    assert.deepEqual(
      [bucket.take(), bucket.take(), bucket.take(), bucket.take()],
      [true, true, true, false],
    );
    now = 500; // +1 token at 2/sec
    assert.equal(bucket.take(), true);
    assert.equal(bucket.take(), false);
    now = 100_000;
    assert.equal(bucket.take(3), true, 'refill caps at capacity');
    assert.equal(bucket.take(), false);
  });

  it('expensive intents cost more', () => {
    const bucket = createBucket(5, 0, () => 0);
    assert.equal(bucket.take(5), true);
    assert.equal(bucket.take(1), false);
  });
});

describe('rate limit pool', () => {
  it('shares one bucket per key and keeps keys apart', () => {
    const pool = createBucketPool(2, 0, () => 0);
    assert.deepEqual(
      [pool.take('a'), pool.take('a'), pool.take('a'), pool.take('b')],
      [true, true, false, true],
    );
  });

  it('forgets only buckets idle long enough to be full again', () => {
    let now = 0;
    const pool = createBucketPool(4, 2, () => now); // empty to full in 2 s
    pool.take('old', 4);
    now = 1_500;
    pool.take('recent', 4);
    now = 2_000;
    pool.prune();
    assert.equal(pool.size, 1);
    assert.equal(pool.take('recent', 4), false, 'the recent bucket kept its spend');
  });
});
