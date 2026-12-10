import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seatTokenSchema } from '@secret-hitler/core';
import { newSeatToken } from '../../../../../features/identity/utils/seatToken.ts';

test('newSeatToken: 128 random bits the server accepts, never repeated', () => {
  const tokens = new Set(Array.from({ length: 200 }, newSeatToken));
  assert.equal(tokens.size, 200);
  for (const token of tokens) assert.equal(seatTokenSchema.safeParse(token).success, true);
});
