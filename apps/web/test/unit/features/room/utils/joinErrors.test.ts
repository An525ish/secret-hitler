import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTransientJoinError } from '../../../../../features/room/utils/joinErrors.ts';

test('isTransientJoinError: errors the join retries on its own, so "Try again" is offered once it gives up', () => {
  for (const code of ['timeout', 'rateLimited', 'serverBusy', 'internal'] as const) {
    assert.equal(isTransientJoinError(code), true, code);
  }
});

test('isTransientJoinError: a refusal is final', () => {
  for (const code of ['roomNotFound', 'roomFull', 'nameTaken', 'gameInProgress'] as const) {
    assert.equal(isTransientJoinError(code), false, code);
  }
});
