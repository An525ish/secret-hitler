import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ago, duration } from '../../../../../features/admin/utils/format.ts';

const MIN = 60_000;

test('ago: short and spoken', () => {
  assert.equal(ago(20_000), 'just now');
  assert.equal(ago(5 * MIN), '5m ago');
  assert.equal(ago(3 * 60 * MIN), '3h ago');
  assert.equal(ago(2 * 24 * 60 * MIN), '2d ago');
});

test('duration: the two biggest units', () => {
  assert.equal(duration(30_000), 'under a minute');
  assert.equal(duration(12 * MIN), '12m');
  assert.equal(duration(4 * 60 * MIN + 12 * MIN), '4h 12m');
  assert.equal(duration(3 * 24 * 60 * MIN + 4 * 60 * MIN + 5 * MIN), '3d 4h');
});
