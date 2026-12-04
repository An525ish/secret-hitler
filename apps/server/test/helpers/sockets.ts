import assert from 'node:assert/strict';
import {
  createSeededRng,
  type Ack,
  type ClientEvent,
  type ClientToServerEvents,
  type IntentPayload,
  type IntentResult,
  type JoinResult,
  type RoomClosedReason,
  type RoomView,
  type ServerToClientEvents,
  type TableView,
} from '@secret-hitler/core';
import { io, type Socket } from 'socket.io-client';
import { createServer, type GameServerHandle } from '../../src/server.ts';
import type { Limits } from '../../src/types/index.ts';
import { setLogSilent } from '../../src/utils/logger.ts';

setLogSilent(true);

const WAIT_MS = 2_000;
const MAX_STEPS = 600;

export type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

export interface TestServer {
  url: string;
  handle: GameServerHandle;
}

/** Bots move far faster than people, so tests get a generous rate limit unless they pass their own. */
export async function startServer(limits: Partial<Limits> = {}): Promise<TestServer> {
  const handle = createServer(
    { PORT: 0, WEB_ORIGIN: ['http://localhost:3000'], MAX_ROOMS: 50 },
    { rate: { capacity: 1_000, refillPerSec: 1_000 }, ...limits },
  );
  const port = await handle.listen();
  return { url: `http://localhost:${port}`, handle };
}

/** A connected client that records every view and close it receives. */
export interface Player {
  client: Client;
  views: RoomView[];
  closed: RoomClosedReason[];
  latest(): RoomView;
  waitFor(predicate: (view: RoomView) => boolean): Promise<RoomView>;
}

export async function connectPlayer(url: string): Promise<Player> {
  const client: Client = io(url, {
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
  });
  const views: RoomView[] = [];
  const closed: RoomClosedReason[] = [];
  client.on('room:view', (view) => views.push(view));
  client.on('room:closed', ({ reason }) => closed.push(reason));
  await new Promise<void>((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  });

  return {
    client,
    views,
    closed,
    latest: () => {
      const view = views.at(-1);
      if (!view) throw new Error('No view received yet');
      return view;
    },
    waitFor: (predicate) =>
      new Promise((resolve, reject) => {
        const current = views.at(-1);
        if (current && predicate(current)) return resolve(current);
        const timer = setTimeout(() => {
          client.off('room:view', check);
          reject(new Error('Timed out waiting for a matching view'));
        }, WAIT_MS);
        function check(view: RoomView) {
          if (!predicate(view)) return;
          clearTimeout(timer);
          client.off('room:view', check);
          resolve(view);
        }
        client.on('room:view', check);
      }),
  };
}

/** Untyped emit for sending deliberately bad payloads. */
export function emitRaw(client: Client, event: string, ...args: unknown[]): Promise<Ack<unknown>> {
  const untyped = client as unknown as {
    timeout(ms: number): { emitWithAck(event: string, ...args: unknown[]): Promise<Ack<unknown>> };
  };
  return untyped.timeout(WAIT_MS).emitWithAck(event, ...args);
}

/** Fire-and-forget, no ack callback: what a careless or malicious client might send. */
export function emitNoAck(client: Client, event: string, payload: unknown): void {
  (client as unknown as { emit(event: string, payload: unknown): void }).emit(event, payload);
}

/** Typed intent with ack. Socket.IO's own `timeout().emitWithAck` loses the ack type. */
export function request<E extends ClientEvent>(
  client: Client,
  event: E,
  payload: IntentPayload<E>,
): Promise<IntentResult<E>> {
  return emitRaw(client, event, payload) as Promise<IntentResult<E>>;
}

export function unwrap<T>(ack: Ack<T>): T {
  if (!ack.ok) throw new Error(`Expected ok ack, got ${ack.code}`);
  return ack.data;
}

/** Host creates a room, the rest join. Returns players with their seat info. */
export async function seatPlayers(
  url: string,
  count: number,
): Promise<{ code: string; players: (Player & JoinResult)[] }> {
  const players: (Player & JoinResult)[] = [];
  const host = await connectPlayer(url);
  const created = unwrap(
    await request(host.client, 'room:create', { name: 'Player 0', avatar: 0 }),
  );
  players.push(Object.assign(host, created));
  for (let i = 1; i < count; i++) {
    const p = await connectPlayer(url);
    const joined = unwrap(
      await request(p.client, 'room:join', { code: created.code, name: `Player ${i}`, avatar: i }),
    );
    players.push(Object.assign(p, joined));
  }
  await Promise.all(players.map((p) => p.waitFor((v) => v.seats.length === count)));
  return { code: created.code, players };
}

export function disconnectAll(players: { client: Client }[]): void {
  for (const p of players) p.client.disconnect();
}

/** A big-screen socket: watches a room and records every table view it is sent. */
export interface Watcher {
  client: Client;
  views: TableView[];
  closed: RoomClosedReason[];
  waitFor(predicate: (view: TableView) => boolean): Promise<TableView>;
}

export async function connectTable(url: string, code: string): Promise<Watcher> {
  const client: Client = io(url, {
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
  });
  const views: TableView[] = [];
  const closed: RoomClosedReason[] = [];
  client.on('table:view', (view) => views.push(view));
  client.on('room:closed', ({ reason }) => closed.push(reason));
  client.on('room:view', () => assert.fail('a table socket must never get a seated room view'));
  await new Promise<void>((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  });
  unwrap(await request(client, 'table:watch', { code }));

  return {
    client,
    views,
    closed,
    waitFor: (predicate) =>
      new Promise((resolve, reject) => {
        const current = views.at(-1);
        if (current && predicate(current)) return resolve(current);
        const timer = setTimeout(() => {
          client.off('table:view', check);
          reject(new Error('Timed out waiting for a matching table view'));
        }, WAIT_MS);
        function check(view: TableView) {
          if (!predicate(view)) return;
          clearTimeout(timer);
          client.off('table:view', check);
          resolve(view);
        }
        client.on('table:view', check);
      }),
  };
}

/**
 * Plays random legal moves (claims skipped) until the game ends. Every seat and watcher
 * must catch up to each new version before the next move.
 */
export async function playToEnd(
  players: Player[],
  seed: number,
  watchers: Watcher[] = [],
): Promise<RoomView> {
  const rng = createSeededRng(seed);
  for (let step = 0; step < MAX_STEPS; step++) {
    const game = players[0]!.latest().game!;
    if (game.phase === 'gameOver') return players[0]!.latest();

    const movers = players.filter((p) => p.latest().game!.actions.some((a) => a.type !== 'claim'));
    assert.ok(movers.length > 0, `step ${step}: nobody can move in ${game.phase}`);
    const mover = movers[rng.int(movers.length)]!;
    const options = mover.latest().game!.actions.filter((a) => a.type !== 'claim');
    const { actorId: _actor, ...payload } = options[rng.int(options.length)]!;

    unwrap(await request(mover.client, 'game:action', payload));
    const version = mover.latest().version;
    await Promise.all([...players, ...watchers].map((p) => p.waitFor((v) => v.version >= version)));
  }
  throw new Error('Game did not finish');
}
