import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setCallUrl } from '../../../src/services/call.ts';
import { ServiceError } from '../../../src/utils/errors.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

const URL = 'https://meet.google.com/abc-defg-hij';
const serviceError = (code: string) => (e: unknown) => e instanceof ServiceError && e.code === code;

describe('setCallUrl', () => {
  it('the host sets it and the room is told', () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    const before = changes.length;
    setCallUrl(ctx, players[0]!, URL);
    assert.equal(room.callUrl, URL);
    assert.equal(changes.length, before + 1);
  });

  it('null takes it down', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    setCallUrl(ctx, players[0]!, URL);
    setCallUrl(ctx, players[0]!, null);
    assert.equal(room.callUrl, null);
  });

  it('the same link again changes nothing', () => {
    const { ctx, changes } = makeCtx();
    const { players } = seedRoom(ctx, 2);
    setCallUrl(ctx, players[0]!, URL);
    const before = changes.length;
    setCallUrl(ctx, players[0]!, URL);
    assert.equal(changes.length, before);
  });

  it('only the host may, and nothing changes for others', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    assert.throws(() => setCallUrl(ctx, players[1]!, URL), serviceError('notHost'));
    assert.equal(room.callUrl, null);
  });
});
