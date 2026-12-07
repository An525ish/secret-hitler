import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ErrorCode } from '@secret-hitler/core';
import { avatarTakenMessage, errorMessage } from '../../../../shared/utils/errorMessage.ts';

const CODES: (ErrorCode | 'timeout')[] = [
  'invalidPayload',
  'roomNotFound',
  'roomFull',
  'nameTaken',
  'avatarTaken',
  'gameInProgress',
  'notEnoughPlayers',
  'noGame',
  'notHost',
  'notInRoom',
  'serverBusy',
  'rateLimited',
  'internal',
  'invalidPlayers',
  'gameOver',
  'notYourTurn',
  'invalidTarget',
  'timeout',
];

test('errorMessage: every code has short copy in the product voice', () => {
  for (const code of CODES) {
    const copy = errorMessage(code);
    assert.ok(copy.length > 0 && copy.length <= 80, `${code}: length`);
    assert.ok(!copy.includes('—'), `${code}: no em dashes in UI copy`);
    assert.match(copy, /\.$/, `${code}: ends as a sentence`);
  }
});

test('avatarTakenMessage: names who holds the character and says what to do', () => {
  assert.equal(avatarTakenMessage('Ben'), 'Ben has that character. Pick another.');
});
