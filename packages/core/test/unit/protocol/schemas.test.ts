import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AVATAR_COUNT,
  gameActionSchema,
  callUrlSchema,
  lobbyAvatarSchema,
  lobbyCallSchema,
  MAX_PLAYERS,
  nameSchema,
  roomCodeSchema,
  roomCreateSchema,
  roomJoinSchema,
  seatTokenSchema,
} from '@secret-hitler/core';

describe('nameSchema', () => {
  it('trims and collapses whitespace', () => {
    assert.equal(nameSchema.parse('  Ana   Maria  '), 'Ana Maria');
  });

  it('strips control and invisible characters before checking length', () => {
    assert.equal(nameSchema.parse('Sa\u200bm\u202e\u0000'), 'Sam');
    assert.equal(nameSchema.safeParse('\u200b\u200b').success, false);
  });

  it('accepts unicode and emoji names up to 16 chars', () => {
    assert.equal(nameSchema.parse('Zoë 🎲'), 'Zoë 🎲');
    assert.equal(nameSchema.safeParse('x'.repeat(16)).success, true);
    assert.equal(nameSchema.safeParse('x'.repeat(17)).success, false);
  });

  it('rejects empty and non-strings', () => {
    for (const bad of ['', '   ', 42, null, undefined]) {
      assert.equal(nameSchema.safeParse(bad).success, false, String(bad));
    }
  });
});

describe('room identifiers', () => {
  it('room code is normalised to 4 uppercase letters', () => {
    assert.equal(roomCodeSchema.parse(' abcd '), 'ABCD');
    for (const bad of ['ABC', 'ABCDE', 'AB1D', 'ÄBCD']) {
      assert.equal(roomCodeSchema.safeParse(bad).success, false, bad);
    }
  });

  it('seat token is 32 lowercase hex chars', () => {
    assert.equal(seatTokenSchema.safeParse('a'.repeat(32)).success, true);
    assert.equal(seatTokenSchema.safeParse('A'.repeat(32)).success, false);
    assert.equal(seatTokenSchema.safeParse('a'.repeat(31)).success, false);
  });

  it('join payload: seat token optional, avatar bounded', () => {
    assert.equal(roomJoinSchema.safeParse({ code: 'abcd', name: 'Sam', avatar: 0 }).success, true);
    assert.equal(
      roomJoinSchema.safeParse({ code: 'abcd', name: 'Sam', avatar: 1.5 }).success,
      false,
    );
  });

  it('there are 12 avatars, more than a full room, so a free one always exists', () => {
    assert.equal(AVATAR_COUNT, 12);
    assert.ok(AVATAR_COUNT > MAX_PLAYERS);
  });

  it('lobby character change: one bounded avatar', () => {
    assert.deepEqual(lobbyAvatarSchema.parse({ avatar: 4, name: 'x' }), { avatar: 4 });
    for (const bad of [{}, { avatar: -1 }, { avatar: AVATAR_COUNT }, { avatar: '2' }, null]) {
      assert.equal(lobbyAvatarSchema.safeParse(bad).success, false, JSON.stringify(bad));
    }
  });

  it('avatar 0 to 11 accepted, 12 and up rejected', () => {
    for (const [avatar, ok] of [
      [11, true],
      [12, false],
      [16, false],
    ] as const) {
      assert.equal(
        roomCreateSchema.safeParse({ name: 'Sam', avatar }).success,
        ok,
        `create ${avatar}`,
      );
      assert.equal(
        roomJoinSchema.safeParse({ code: 'abcd', name: 'Sam', avatar }).success,
        ok,
        `join ${avatar}`,
      );
    }
  });
});

describe('gameActionSchema', () => {
  it('accepts every action shape', () => {
    const valid = [
      { type: 'nominate', chancellorId: 'p1' },
      { type: 'vote', vote: 'ja' },
      { type: 'discard', index: 2 },
      { type: 'proposeVeto' },
      { type: 'respondVeto', accept: false },
      { type: 'usePower', targetId: null },
      { type: 'usePower', targetId: 'p3' },
      { type: 'claim', liberals: 0 },
    ];
    for (const a of valid) assert.equal(gameActionSchema.safeParse(a).success, true, a.type);
  });

  it('strips actorId so clients cannot act as someone else', () => {
    const parsed = gameActionSchema.parse({ type: 'vote', vote: 'ja', actorId: 'p9' });
    assert.ok(!('actorId' in parsed));
  });

  it('rejects unknown types and bad values', () => {
    const invalid = [
      { type: 'win' },
      { type: 'vote', vote: 'maybe' },
      { type: 'discard', index: 3 },
      { type: 'discard', index: '0' },
      { type: 'claim', liberals: 4 },
      { type: 'nominate' },
      { type: 'nominate', chancellorId: '' },
      null,
    ];
    for (const a of invalid)
      assert.equal(gameActionSchema.safeParse(a).success, false, JSON.stringify(a));
  });
});

describe('call link', () => {
  it('keeps only the Meet room: query, hash and padding are dropped', () => {
    assert.equal(
      callUrlSchema.parse('  https://meet.google.com/abc-defg-hij?authuser=1#x '),
      'https://meet.google.com/abc-defg-hij',
    );
  });

  it('refuses anything that is not a Meet room', () => {
    for (const bad of [
      '',
      'meet.google.com/abc-defg-hij',
      'http://meet.google.com/abc-defg-hij',
      'https://evil.com/abc-defg-hij',
      'https://meet.google.com.evil.com/abc-defg-hij',
      'https://user:pw@meet.google.com/abc-defg-hij',
      'https://meet.google.com/abc-defg-hij/extra',
      'https://meet.google.com/landing',
      'javascript:alert(1)',
      42,
    ]) {
      assert.equal(callUrlSchema.safeParse(bad).success, false, String(bad));
    }
  });

  it('lobby:call takes a link or null to remove it', () => {
    assert.equal(lobbyCallSchema.safeParse({ url: null }).success, true);
    assert.equal(
      lobbyCallSchema.safeParse({ url: 'https://meet.google.com/abc-defg-hij' }).success,
      true,
    );
    assert.equal(lobbyCallSchema.safeParse({}).success, false);
  });
});
