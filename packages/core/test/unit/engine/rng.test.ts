import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRng, createSeededRng, shuffle } from '@secret-hitler/core';

describe('rng', () => {
  for (const [name, make] of [
    ['crypto', () => createRng()],
    ['seeded', () => createSeededRng(123)],
  ] as const) {
    it(`${name}: stays in range and is roughly uniform`, () => {
      const rng = make();
      const buckets = Array(6).fill(0);
      const draws = 60_000;
      for (let i = 0; i < draws; i++) {
        const v = rng.int(6);
        assert.ok(Number.isInteger(v) && v >= 0 && v < 6);
        buckets[v]++;
      }
      for (const b of buckets) assert.ok(Math.abs(b - draws / 6) < draws * 0.01, `bucket ${b}`);
    });
  }

  it('seeded rng is reproducible', () => {
    const a = createSeededRng(5);
    const b = createSeededRng(5);
    assert.deepEqual(
      Array.from({ length: 20 }, () => a.int(1000)),
      Array.from({ length: 20 }, () => b.int(1000)),
    );
  });

  it('shuffle returns a new permutation and leaves input alone', () => {
    const input = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
    const out = shuffle(input, createSeededRng(9));
    assert.notEqual(out, input);
    assert.deepEqual([...out].sort(), [...input]);
  });

  it('shuffle reaches every ordering of 3 items', () => {
    const rng = createSeededRng(1);
    const seen = new Set<string>();
    for (let i = 0; i < 600; i++) seen.add(shuffle(['a', 'b', 'c'], rng).join(''));
    assert.equal(seen.size, 6);
  });
});
