import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import {
  connectPlayer,
  disconnectAll,
  request,
  startServer,
  unwrap,
  type Player,
  type TestServer,
} from '../helpers/sockets.ts';

describe('characters are unique in a room', () => {
  let server: TestServer;
  const open: Player[] = [];
  before(async () => (server = await startServer()));
  after(async () => {
    disconnectAll(open);
    await server.handle.close();
  });

  async function player(): Promise<Player> {
    const p = await connectPlayer(server.url);
    open.push(p);
    return p;
  }

  it('peek lists seated characters before join, and a taken pick is refused in the lobby', async () => {
    const ana = await player();
    const ben = await player();
    const created = unwrap(await request(ana.client, 'room:create', { name: 'Ana', avatar: 4 }));
    const peek = unwrap(await request(ben.client, 'room:peek', { code: created.code }));
    assert.deepEqual(peek, {
      code: created.code,
      playing: false,
      seats: [{ name: 'Ana', avatar: 4, host: true }],
    });
    assert.deepEqual(await request(ben.client, 'room:peek', { code: 'ZZZZ' }), {
      ok: false,
      code: 'roomNotFound',
    });

    const joined = unwrap(
      await request(ben.client, 'room:join', { code: created.code, name: 'Ben', avatar: 4 }),
    );
    assert.equal(joined.avatar, 0);

    const view = await ana.waitFor((v) => v.seats.length === 2);
    assert.deepEqual(
      view.seats.map((s) => [s.name, s.avatar]),
      [
        ['Ana', 4],
        ['Ben', 0],
      ],
    );

    assert.deepEqual(await request(ben.client, 'lobby:avatar', { avatar: 4 }), {
      ok: false,
      code: 'avatarTaken',
    });
    unwrap(await request(ben.client, 'lobby:avatar', { avatar: 7 }));
    const changed = await ana.waitFor((v) => v.seats.some((s) => s.avatar === 7));
    assert.deepEqual(
      changed.seats.map((s) => s.avatar),
      [4, 7],
    );
  });
});
