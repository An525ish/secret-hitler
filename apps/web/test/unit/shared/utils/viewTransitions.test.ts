import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionPart } from '../../../../shared/utils/viewTransitions.ts';

test('sessionPart: names the part and gives it the class transitions.css moves by its edge', () => {
  assert.deepEqual(sessionPart('lobby-board', 'above'), {
    viewTransitionName: 'lobby-board',
    viewTransitionClass: 'from-above',
  });
  assert.equal(sessionPart('landing-form', 'right').viewTransitionClass, 'from-right');
});
