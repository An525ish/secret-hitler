import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { roomCodeSchema, seatTokenSchema } from '@secret-hitler/core';
import { CODE_ALPHABET, newRoomCode, newSeatToken, tokensEqual } from '../../../src/utils/ids.ts';

describe('ids', () => {
  it('room codes use the unambiguous alphabet and pass the protocol schema', () => {
    for (let i = 0; i < 500; i++) {
      const code = newRoomCode();
      assert.ok(
        [...code].every((c) => CODE_ALPHABET.includes(c)),
        code,
      );
      assert.equal(roomCodeSchema.parse(code), code);
    }
    assert.ok(!CODE_ALPHABET.includes('I') && !CODE_ALPHABET.includes('O'));
  });

  it('seat tokens are unique and pass the protocol schema', () => {
    const tokens = new Set(Array.from({ length: 1000 }, newSeatToken));
    assert.equal(tokens.size, 1000);
    for (const t of tokens) assert.equal(seatTokenSchema.parse(t), t);
  });

  it('tokensEqual compares safely across lengths', () => {
    assert.equal(tokensEqual('abc', 'abc'), true);
    assert.equal(tokensEqual('abc', 'abd'), false);
    assert.equal(tokensEqual('abc', 'abcd'), false);
    assert.equal(tokensEqual('', ''), true);
  });
});
