import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haptic } from '../../../../shared/utils/haptics.ts';

test('haptic: sends a fresh pattern array to navigator.vibrate', () => {
  const calls: unknown[] = [];
  const nav = { vibrate: (p: number[]) => calls.push(p) };
  haptic('confirm', nav);
  haptic('confirm', nav);
  assert.deepEqual(calls, [
    [15, 40, 25],
    [15, 40, 25],
  ]);
  assert.notEqual(calls[0], calls[1]);
});

test('haptic: is a no-op without navigator or without the Vibration API (iOS)', () => {
  assert.doesNotThrow(() => haptic('tap', undefined));
  assert.doesNotThrow(() => haptic('tap', {}));
});

test('haptic: swallows browsers that throw without a user gesture', () => {
  const nav = {
    vibrate: () => {
      throw new Error('blocked');
    },
  };
  assert.doesNotThrow(() => haptic('alert', nav));
});
