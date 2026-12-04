import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SWIPE_MIN_PX, dragOffset, isSwipeUp } from '../../../../../features/game/utils/swipe.ts';

test('isSwipeUp: a clear upward flick counts', () => {
  assert.equal(isSwipeUp(0, -SWIPE_MIN_PX), true);
  assert.equal(isSwipeUp(10, -80), true);
});

test('isSwipeUp: short, downward or sideways moves do not', () => {
  assert.equal(isSwipeUp(0, -(SWIPE_MIN_PX - 1)), false);
  assert.equal(isSwipeUp(0, 80), false);
  assert.equal(isSwipeUp(80, -60), false);
});

test('dragOffset: follows up to the threshold, then resists, never goes down', () => {
  assert.equal(dragOffset(30), 0);
  assert.equal(dragOffset(-20), -20);
  assert.equal(dragOffset(-SWIPE_MIN_PX), -SWIPE_MIN_PX);
  assert.equal(dragOffset(-SWIPE_MIN_PX - 30), -SWIPE_MIN_PX - 10);
});
