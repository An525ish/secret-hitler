# Server design (`apps/server`)

The game server is the referee. Every phone talks to it over one WebSocket. It keeps the real game in memory, checks every move against the rules, and sends each player only what that player is allowed to see.

It is small on purpose: about 1,000 lines of TypeScript, two runtime libraries (`socket.io`, `zod`), and no database. The rules themselves are not here. They live in `packages/core` (see [core.md](core.md)); the server is a thin shell around them.

Read [overview.md](overview.md) first if you haven't. Why each choice was made, and what we passed on, is in [decisions.md](../decisions.md).

## 1. The idea in one picture

```mermaid
flowchart LR
  P1[Phone A] <-->|WebSocket| S
  P2[Phone B] <-->|WebSocket| S
  P3[Phone C] <-->|WebSocket| S
  subgraph S[Game server, one Node process]
    H[socket handlers] --> SV[services]
    SV --> E[core engine: apply]
    SV --> ST[(room store, in memory)]
    SV --> N[notifier]
    N --> PR[core engine: project per player]
  end
```

- A phone sends an **intent** ("I vote Ja!", "I nominate Ben"). It never sends game state.
- The server asks the engine if that move is legal and, if so, applies it.
- The server then sends every connected player in that room a fresh **view**: the whole game as that player is allowed to see it. Your role, your cards, public facts. Never someone else's secrets.

That's the whole server. Everything below is detail.

## 2. Words used in this doc

| Word       | Meaning                                                                                                                                                                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Room       | One table of 1 to 10 players, found by a 4-letter code like `KXRT`.                                                                                                                                                                                |
| Seat       | One player's place in a room: id, name, character, seat token, and which connection holds it right now.                                                                                                                                            |
| Seat token | A random 128-bit secret tied to one seat. The host's comes from the server; a joiner's browser makes its own before joining. Your phone keeps it in `localStorage`. Sending it back later reclaims the same seat. It is the only "login" there is. |
| Connection | One live Socket.IO socket. A refresh or a network drop makes a new one.                                                                                                                                                                            |
| Identity   | Which room and seat a connection is acting for. Stored on the socket after a successful join.                                                                                                                                                      |
| Intent     | A request from a phone, always with an ack (a reply callback).                                                                                                                                                                                     |
| Ack        | The reply to an intent: `{ ok: true, data }` or `{ ok: false, code }`.                                                                                                                                                                             |
| View       | The `RoomView` snapshot one player receives on every change. Built by `project()` in core.                                                                                                                                                         |
| Commit     | The single function every change goes through: bump the version, note the time, send views.                                                                                                                                                        |
| Grace      | How long a disconnected seat is held (90 s) before the server acts on it.                                                                                                                                                                          |

## 3. Folder map

```
apps/server/src/
  index.ts             boot: read env, start, graceful shutdown, crash logging
  server.ts            createServer(env, limits): http server (/healthz, /admin) + Socket.IO + ctx + sweeper + sampler + stats
  config/env.ts        loadEnv(): the only code that reads process.env (zod, fails fast)
  http/admin.ts        /admin/* routes: origin, rate limit, token, then one service call each
  socket/
    index.ts           Socket.IO options (CORS, origin check, 4 KB cap), per-connection setup
    client.ts          originAllowed() and clientIp() (behind TRUST_PROXY proxies)
    intent.ts          onIntent(): rate limit, validate, run, reply exactly once
    handlers/room.ts   room:create, room:join, room:peek, room:leave, lobby:avatar, lobby:kick
    handlers/game.ts   game:start, game:action, game:end
    emit.ts            buildRoomView + createNotifier: the only code that sends views
    rateLimit.ts       token bucket, and a pool of buckets keyed by client IP
    types.ts           typed Server / Socket / socket.data
  services/
    shared.ts          lookups, host check, removeSeat, closeRoom, commit()
    rooms.ts           create, peek, join or reclaim, leave, release, kick
    characters.ts      one character per seat
    presence.ts        disconnect, grace timers, host handover, idle sweep, shutdown notice
    game.ts            start, play an action, end
    admin.ts           live counts, the rooms list, close a room
    metrics.ts         counters, a sample a minute, 7-day rolling window, chart buckets
  store/roomStore.ts   in-memory room store (a Map)
  store/statsFile.ts   load and save the metrics window (STATS_FILE)
  types/index.ts       Room, Seat, Identity, Ctx, Notifier, Limits, RoomStore
  utils/               ids.ts (codes, tokens), errors.ts (ServiceError), logger.ts, safely.ts
```

The folder name says the job (`services/rooms.ts`, not `rooms.service.ts`). The largest file, `services/rooms.ts`, is 156 lines (the rule allows 300).

## 4. Layers, and the one thing each must not do

| Layer              | Its job                                                                    | Must never                                                         |
| ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `socket/handlers`  | Turn one intent into one service call. Set or clear the socket's identity. | Know game rules, touch the store, send views.                      |
| `socket/intent.ts` | Rate limit, validate with zod, call the handler, reply once.               | Contain any feature logic.                                         |
| `services`         | Check who's allowed, change the room, call the engine, `commit()`.         | Import `socket.io`. They only see an opaque `connectionId` string. |
| `store`            | Keep rooms.                                                                | Know rules or send anything.                                       |
| `socket/emit.ts`   | Build each seat's view with `project()` and send it.                       | Change state.                                                      |
| `packages/core`    | All game legality and all secret-hiding.                                   | Do any IO.                                                         |

Why this matters: services can be unit-tested with a fake notifier and no sockets at all, and the transport (Socket.IO today) could be swapped without touching a single rule.

### How services reach the world: `Ctx`

Services never import globals. They get one object:

```ts
interface Ctx {
  store: RoomStore; // where rooms live
  notify: Notifier; // how to tell players something changed
  metrics: MetricsRecorder; // counts rooms made, games started and finished
  rng: Rng; // crypto randomness (seeded in tests)
  limits: Limits; // grace, idle, rate limit, max rooms
}
```

This is a light version of "ports and adapters": `RoomStore` and `Notifier` are interfaces, and `server.ts` plugs in the real ones. Tests plug in fakes (`test/helpers/ctx.ts`).

## 5. Life of one intent

Example: a player votes Ja!.

```mermaid
sequenceDiagram
  participant Phone
  participant Intent as socket/intent.ts
  participant Handler as handlers/game.ts
  participant Service as services/game.ts
  participant Engine as core: apply()
  participant Notify as emit.ts
  Phone->>Intent: game:action { type: 'vote', vote: 'ja' } + ack
  Intent->>Intent: rate limit (token bucket)
  Intent->>Intent: zod parse (gameActionSchema)
  Intent->>Handler: payload
  Handler->>Service: playAction(ctx, identityOf(socket), payload)
  Service->>Engine: apply(game, { ...payload, actorId: mySeat }, rng)
  Engine-->>Service: new game state (or throws EngineError)
  Service->>Notify: commit(): version++, roomChanged(room)
  Notify-->>Phone: room:view (each player gets their own)
  Intent-->>Phone: ack { ok: true }
```

Step by step:

1. **Rate limit.** Each connection has a token bucket (20 tokens, refills 5 per second). A game move costs 1; a create, join or peek costs 5. Those three also draw 5 from a bucket shared by every connection from the same IP (600 tokens, refills 10 per second), so opening more connections doesn't buy more guesses at room codes. Either bucket empty: ack `rateLimited`.
2. **Validate.** The payload is `unknown` until the event's zod schema parses it. Bad shape: ack `invalidPayload`. Extra fields are dropped, so a client can't sneak in `actorId`.
3. **Who are you?** `identityOf(socket)` reads the identity set at join. None: `notInRoom`.
4. **Service.** It checks permissions (host-only actions, seat exists), then builds the engine action with `actorId` taken from the sender's seat. The client never says who it is.
5. **Engine.** `apply()` checks the move against `legalActions()` and returns a new state, or throws `EngineError` (`notYourTurn`, `invalidTarget`, `gameOver`).
6. **Commit.** `version += 1`, `lastActivity = now`, then the notifier sends each connected seat its own view.
7. **Ack.** `{ ok: true }`. The views for this change have already gone out, so when the phone sees the ack, the new view is already there or right behind it.

Every intent gets exactly one reply. An intent sent without an ack callback is ignored, because every real client call expects one.

### Errors

| What went wrong                    | What the phone gets                                                    | Logged?             |
| ---------------------------------- | ---------------------------------------------------------------------- | ------------------- |
| Bad payload                        | `invalidPayload`                                                       | No                  |
| Too many requests                  | `rateLimited`                                                          | No                  |
| Not allowed (rules or permissions) | the `EngineError` / `ServiceError` code, e.g. `notHost`, `notYourTurn` | No                  |
| A bug (any other exception)        | `internal`                                                             | Yes, with the stack |

One bad message never takes the process down. The full list of codes is `ErrorCode` in `packages/core/src/protocol/events.ts`, and the web app maps each one to a sentence in one place.

## 6. What the server holds

All state is in one `Map<code, Room>` in memory.

```ts
interface Room {
  code: string; // 'KXRT'
  hostId: PlayerId; // who can start, kick, end
  seats: Seat[]; // join order = table order once the game starts
  game: GameState | null; // null in the lobby
  version: number; // goes up on every change
  lastActivity: number; // for the idle sweep
  graceTimers: Map<PlayerId, Timeout>; // pending "seat held" timers
}

interface Seat {
  id: PlayerId; // public, random 64-bit hex
  name: string;
  avatar: number; // character, unique within the room
  token: string; // secret seat token, never sent to other players
  connectionId: string | null; // null while away
}
```

Size: a 10-player room near the end of a game is about **24 KB** in memory (measured). 2,000 such rooms are under 50 MB.

## 7. Lifecycles

### Create a room

1. Refuse with `serverBusy` if the server already holds `MAX_ROOMS` rooms.
2. Make a seat (random id and token), pick a code (4 letters from an alphabet without I and O, up to 20 tries to avoid a clash).
3. Store it, commit, reply `{ code, playerId, seatToken, avatar }`.

### Look before you sit

`room:peek { code }` returns `{ code, playing, seats: [{ name, avatar, host }] }`: who's already in and who hosts, so the join screen can seat them in its chamber and show taken names and characters before you pick; `playing` is true while a game is running, when new players can't join. No seat is taken, and nothing secret is returned (no ids, tokens or connection state). It costs as much as a join, because it also tells you whether a code exists.

### Join, or come back

`room:join { code, name, avatar, seatToken? }`

The web app makes a seat token in the browser (`crypto.getRandomValues`) and saves it **before** its first join, then sends it on every join. That makes a join safe to retry: if the reply is lost (network drop, locked phone), the retry carries the same token and lands in the same seat, instead of being refused because "your" name is taken by your own half-finished join. Programmers call this an idempotency key.

- **Token matches a seat:** you get that seat back. In the lobby your new name and character are applied if free. Mid-game nothing about you changes.
- **Token matches nothing (or no token):** you get a new seat, if the room isn't mid-game, isn't full (10), and your name isn't taken. The seat keeps your token (or gets a server-made one if you sent none). If someone holds your character, you get the first free one (there are 12 characters and 10 seats, so one is always free).
- **Second tab:** if the seat is already held by another connection, that old connection is told `room:closed { reason: 'openedElsewhere' }` and loses the seat. Last tab wins.

Tokens are compared with `timingSafeEqual` so response time doesn't leak how much of a guess was right. A client-made token is checked to be 32 hex characters. The server can't check that it was made randomly, but a weak token only puts that player's own seat at risk.

**Moving to another room.** A connection holds one seat. When it creates or joins a different room, it lets go of the old seat as if it had sent `room:leave` (freed in the lobby, away mid-game). That happens only after the new join succeeds, so a mistyped code doesn't cost you the seat you have. Rejoining the seat you already hold changes nothing, so the table doesn't see you flicker away and back.

On the web side, failed joins with a passing cause (`timeout`, `rateLimited`, `serverBusy`, `internal`) retry with backoff before any error shows, and a game move made during a drop waits up to 15 s for the seat to come back (`shared/lib/sessionGate.ts`).

### Disconnect and grace

```mermaid
stateDiagram-v2
  [*] --> Connected
  Connected --> Away: socket drops
  Away --> Connected: rejoin with seat token
  Away --> Freed: 90 s pass, in the lobby
  Away --> KeptAway: 90 s pass, in a game
  KeptAway --> Connected: rejoin with seat token
  Freed --> [*]
```

- **In the lobby:** the seat is held for 90 s, then removed so the room doesn't fill with ghosts.
- **In a game:** the seat is never removed, because removing a player would break the game. Everyone sees "waiting for Sam". After 90 s, if the away player was the host, host passes to a connected player, so someone can always end the game.
- Socket.IO notices a dead connection (phone locked, Wi-Fi gone) within about 45 s through its heartbeat, then grace starts.

### Rooms go away

- **Everyone leaves the lobby:** the room is deleted right away.
- **Nobody connected for 10 minutes:** a sweeper that runs every minute deletes the room.
- A quiet room with people still connected never expires (a long discussion is fine).

### Game

- `game:start` (host, 5 to 10 seats): `createGame(seats, rng)` deals roles and shuffles the deck.
- `game:action`: every move goes through `apply()` as shown above.
- `game:end` (host): drops the game, everyone returns to the lobby. Also used to clear a finished game.
- After a game ends, new players can join and the host can start again.

### Server shutdown

On `SIGTERM` (a `systemctl restart` or a VM reboot) or `SIGINT`: stop the sweeper, sampler and stats intervals, take a last metrics sample and save `STATS_FILE`, clear every grace timer, send every connected seat `room:closed { reason: 'serverRestart' }`, close Socket.IO (which closes the HTTP server), exit. A 10 s deadline forces exit if something hangs. Because rooms live in memory, **a restart ends every room**; the notice means phones say "Server restarted" instead of "Room not found" on their next rejoin. See [scaling.md](../scaling.md) for keeping rooms across a restart, and when.

### Timers

Grace timers, the idle sweeper and the stats line run outside any intent's try/catch. Each callback is wrapped in `safely()`, which logs a throw and carries on, so one bad room can't crash the process and end every game. All timers are `unref()`ed so they never keep the process alive.

## 8. Why there are no locks

Node runs JavaScript on one thread. Every service is synchronous: it reads the room, changes it, and commits without an `await` in between. So two votes that arrive at the same moment are handled one after the other, never interleaved. No mutex, no queue, no race.

This is a real design rule, not a happy accident. If a service ever needs to `await` (a database write, a remote call), it must get a per-room queue first. This is also why "just put rooms in Redis" is not a drop-in change; see [scaling.md](../scaling.md).

## 9. Security model

The threat is a player with a modified client or a script, trying to cheat or to spoil games for others. There are no accounts, payments, or personal data to steal.

| We protect                   | How                                                                                                                                                                                                                          |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secret roles and cards       | The server never sends raw state. `project()` builds each view from an allowlist. Seat tokens and connection ids are never in a view (tested).                                                                               |
| Acting as someone else       | The actor is always the sender's seat. A spoofed `actorId` is dropped by zod and replaced by the server (tested).                                                                                                            |
| Illegal moves                | The engine checks every move against `legalActions()`.                                                                                                                                                                       |
| Stealing a seat              | Seat tokens are 128-bit random (server-made for the host, browser-made for joiners), compared in constant time, never logged, never in a view.                                                                               |
| Reading the lobby            | `room:peek` shows only names, characters, the host and whether a game is running, and only to someone who has the code.                                                                                                      |
| Malformed input              | zod on every payload; names are trimmed, invisible and control characters stripped, 1 to 16 chars, rendered as plain text.                                                                                                   |
| Flooding                     | Per-connection token bucket; Socket.IO drops any message over 4 KB and closes that connection only.                                                                                                                          |
| Running out of rooms         | `MAX_ROOMS` cap (default 2,000), idle sweep, one seat per connection (moving rooms releases the old one), per-IP limit on create.                                                                                            |
| Guessing room codes          | Joins and peeks cost 5x a move, per connection and per IP: about 2 guesses a second per address after a burst. 24^4 = 331,776 codes.                                                                                         |
| Other websites               | Origin allowlist (`WEB_ORIGIN`), checked on every connection in `allowRequest`. Socket.IO's own `cors` option only covers HTTP polling, not WebSockets.                                                                      |
| Crashes from one bad message | Every handler runs in try/catch and always acks. Timer callbacks go through `safely()`.                                                                                                                                      |
| The admin panel              | Off unless `ADMIN_TOKEN` (32+ chars) is set. Bearer token compared in constant time; a wrong one costs 10x on a per-IP bucket; CORS for `WEB_ORIGIN` only; `no-store`. Never returns seat tokens or connection ids (tested). |

The client IP for the per-IP limit is the socket address, or with `TRUST_PROXY=n` the address the nearest of `n` proxies wrote into `x-forwarded-for`. Entries further left are ignored, because a client can put anything there. A request with no `Origin` header (a script, not a browser) passes the origin check: CORS only ever protects browsers, and the rate limits still apply.

The December 2026 review found three gaps here (origin check missing on WebSockets, rate limit only per connection, server listening on every interface). All three are fixed; see [reviews/2026-12-server.md](../reviews/2026-12-server.md).

## 10. Configuration and limits

Env vars, read only in `config/env.ts`, validated with zod at boot (the process refuses to start on bad config):

| Var           | Default                        | Meaning                                                                |
| ------------- | ------------------------------ | ---------------------------------------------------------------------- |
| `PORT`        | `4000`                         | HTTP and WebSocket port. `0` picks a free port (tests).                |
| `HOST`        | unset (every interface)        | Bind address. `127.0.0.1` on the VM, so only Caddy can reach the port. |
| `WEB_ORIGIN`  | `http://localhost:3000`        | Comma-separated sites allowed to connect.                              |
| `MAX_ROOMS`   | `2000`                         | Room cap.                                                              |
| `TRUST_PROXY` | `0`                            | Reverse proxies in front (0 to 5). `1` behind Caddy.                   |
| `ADMIN_TOKEN` | unset (admin off)              | 32+ characters. Turns on `/admin/*`. Blank counts as unset.            |
| `STATS_FILE`  | unset (history in memory only) | Where the 7-day metrics window is saved, so charts survive a restart.  |

Limits in code (`DEFAULT_LIMITS` in `server.ts`, overridable in tests):

| Limit            | Value                                                           |
| ---------------- | --------------------------------------------------------------- |
| Seat grace       | 90 s                                                            |
| Idle room expiry | 10 min with nobody connected                                    |
| Sweep interval   | 60 s                                                            |
| Rate limit       | 20 token burst, 5 tokens/s refill; create, join or peek costs 5 |
| Per-IP limit     | 600 token burst, 10 tokens/s refill; only create, join, peek    |
| Admin limit      | 60 token burst, 1 token/s per IP; a wrong token costs 10        |
| Metrics sample   | every 60 s, kept 7 days; saved every 5 min and on shutdown      |
| Stats log line   | every 5 min                                                     |
| Max message size | 4 KB                                                            |
| Seats per room   | 10 (12 characters)                                              |
| Name length      | 1 to 16                                                         |

## 11. Logs and health

- `GET /healthz` returns `{ ok: true, rooms: <count> }`. Use it to check the server is up, and to deploy when `rooms` is 0.
- Logs are one JSON line per event on stdout (errors on stderr): room created, game started, game over, room closed, server listening, shutdown, unexpected errors with stack.
- Every 5 minutes a `stats` line: `rooms`, `connections`, `ipBuckets` (distinct client IPs seen recently), `heapMb`, and `eventLoopP99Ms` (how late the event loop ran, worst 1%). It's the free way to see load coming. If `ipBuckets` stays at 1 while many people play, the server is seeing the proxy's address instead of players': fix `TRUST_PROXY`.
- Never logged: names, seat tokens, roles, hands. Room codes and counts only.

### The admin panel's data

The web app's `/admin-panel` page reads four routes, all behind `Authorization: Bearer <ADMIN_TOKEN>` (decision [D30](../decisions.md#d30-an-admin-panel-with-no-database)):

| Route                              | Returns                                                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GET /admin/overview`              | Live counts (sockets, seats, connected seats, rooms, games), last-24h totals, heap, event loop |
| `GET /admin/history?range=24h\|7d` | Chart buckets (5 min for 24h, 30 min for 7d) and how games ended                               |
| `GET /admin/rooms`                 | Every room: code, phase, policies, players (name, character, connected, host), times           |
| `POST /admin/rooms/:code/close`    | Tells each phone `room:closed { reason: 'closedByAdmin' }`, then removes the room              |

- **Where the numbers come from.** Services count three events through `ctx.metrics` (room made, game started, game finished with its reason). Once a minute `server.ts` adds a sample with the live counts. Samples older than 7 days are dropped on every sample, so the window can't grow: at most 10,080 rows.
- **The file.** With `STATS_FILE` set, the window is written as compact number rows (temp file, then rename) every 5 minutes and on shutdown, and read back at boot. A full week is about 400 KB; the test for the worst case keeps it under 1 MB. A missing or broken file means an empty start, never a crash.
- **What it never holds.** Player names are only read live from the rooms; the file has counts and win reasons, nothing else.
- **Cost.** One small object a minute and four counters. No database, no extra process, no paid service.

## 12. Tests

Run with `npm test -w apps/server` (`node:test`, no Jest or Vitest). Today: 130 tests, all passing. Lint with `npm run lint -w apps/server`.

- `test/unit/`: one module at a time with an in-memory store and a fake notifier. Covers create, peek, join, reclaim, name and character clashes, kick rules, host handover, grace expiry (with `mock.timers`), idle sweep, start/play/end permissions, view redaction, rate limit, ids, env parsing.
- `test/integration/`: boots the real server on a free port and drives it with real `socket.io-client` sockets. A full 5-player game asserting no socket ever receives another player's role; reconnect mid-game with the token; a join whose reply was lost, retried into the same seat; second-tab takeover; peek before join; bad payloads; spoofed actor; rate limiting per connection and per IP; oversized messages; foreign `Origin` refused; moving rooms frees the old seat; a failed join keeps yours; the restart notice; graceful shutdown of the real process; the admin routes (off without a token, 401 and 429 for guesses, CORS, counts and rooms without seat tokens, closing a room, history surviving a restart through `STATS_FILE`).
- `test/helpers/`: `startServer()`, `connectPlayer()`, `seatPlayers(n)`, `request()`, and a fake `Ctx`.

## 13. Running and deploying

- Local: `npm run dev` from the repo root (web on 3000, server on 4000). The server runs `node --env-file-if-exists=.env --watch src/index.ts`.
- **No build step.** Node 24 runs TypeScript directly by stripping types. That's why the code only uses "erasable" TypeScript (no `enum`, no `namespace`, imports end in `.ts`), enforced by `erasableSyntaxOnly` in `tsconfig.base.json`. `tsc` is used only to typecheck.
- Install is always server-only (`npm ci --omit=dev -w apps/server --include-workspace-root=false`): no Next.js, no Playwright on the server box.
- **Host: an Oracle Always Free Arm VM.** Caddy in front (automatic HTTPS, WebSocket proxying) forwards to the server on `127.0.0.1:4100` (`HOST=127.0.0.1`, `TRUST_PROXY=1`); systemd runs it with `Restart=always`. Always on, no cold starts. Deploys are by hand: `git pull`, install, `systemctl restart`, ideally when `/healthz` shows 0 rooms.
- A restart ends every room (they're in memory). Step-by-step setup is in the root `README.md`.

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| V[Vercel: web app]
  B -->|"wss:// (Socket.IO)"| C[Caddy on the VM, TLS]
  C -->|127.0.0.1:4100| N[Node: game server]
```

## 14. Where the server is going

The current design is right for the game's size: one process holds every room, thousands of tables at once on the Oracle VM. The planned steps, and what would trigger each, are in [scaling.md](../scaling.md) and [roadmap.md](../roadmap.md).
