# Scaling plan

How big the app can get today, what breaks first, and the steps we'd take, in order, with what triggers each. The rule is: **don't build a step until its trigger fires.** Every step stays at $0 (`product-and-cost.mdc`).

## 1. What we have today

One Node process holds every room in memory. It runs on an Oracle Always Free Arm VM behind Caddy (preferred: always on), or on Render's free plan as the fallback. The web app is static files and client code on Vercel, which scales by itself, so the game server is the only thing that needs a plan.

### Measured numbers

Measured on a laptop with the real engine and view builder (December 2026):

| What                                                            | Number                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------- |
| Memory for one 10-player room late in a game                    | about 24 KB                                                      |
| Memory for 2,000 such rooms                                     | about 47 MB                                                      |
| One game action: apply the move, build 10 views, serialize them | about 0.3 ms                                                     |
| One player's view (JSON)                                        | about 5 KB on average, up to 11 KB late in a long 10-player game |
| Data sent per action in a 10-player room                        | 50 to 110 KB (10 views)                                          |

A table makes maybe one move a second at its busiest (a vote, where everyone taps at once), and much less the rest of the time.

### What runs out first

| Resource | Oracle Always Free VM                                                                    | Render free                                               | Pressure                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| RAM      | up to 24 GB (shared with anything else on the box; the README suggests `MemoryMax=512M`) | 512 MB                                                    | Game state is tiny. Open sockets cost more (Socket.IO keeps buffers per connection), roughly tens of KB each. |
| CPU      | up to 4 Arm cores (Node uses one)                                                        | 0.1 vCPU                                                  | ~0.3 ms per action on one real core; ~3 ms on Render's tenth of a core.                                       |
| Sleep    | never                                                                                    | after ~15 idle min, then a 30 to 60 s cold start          |                                                                                                               |
| Restarts | when we deploy                                                                           | every deploy (auto on push), and whenever Render moves us | Every live room ends.                                                                                         |

Estimates, not a load test: **a few hundred tables at once** on Render, and **thousands** on the VM even capped at 512 MB. Node's single thread handles a few thousand moves per second. For a game played among friends that's far beyond what we need. The real pain isn't capacity, it's **restarts ending games** (and cold starts, on Render).

## 2. The steps

```mermaid
flowchart LR
  A["Stage 0 (today)<br/>one process<br/>Oracle VM, or Render"] -->|a restart kills a game people cared about| B["Stage 1<br/>same process<br/>restarts keep games"]
  B -->|one VM is full| C["Stage 2<br/>several instances<br/>each room on one instance"]
  C -.->|"only if we add cross-room features"| D["Shared Redis<br/>for presence and lobby lists"]
```

### Stage 0: one process on one free box (today)

Good for: friends and small groups, hundreds of tables at once.

Already in place, cheap, no new infrastructure:

- The hardening fixes from [reviews/2026-12-server.md](reviews/2026-12-server.md): one seat per connection and a per-IP limit, so a single bad actor can't fill the server. With `HOST=127.0.0.1` the server listens only behind Caddy.
- A stats log line every 5 minutes (rooms, connections, IPs, heap, event loop delay), so we can see the next trigger coming.
- Players are told when the server restarts. Deploy when `/healthz` shows 0 rooms.

If the Oracle VM isn't available, Render works the same way, minus a disk and with cold starts.

### Stage 1: restarts that keep games

**Trigger:** a restart (deploy, crash, VM reboot) ends a game people cared about, or we want to deploy while people are playing.

**What,** on the VM (it has a disk; Render's free plan doesn't):

1. Move grace timers out of `Room` into `presence.ts` (review item S6) so a room is plain JSON.
2. On `SIGTERM`, write every room to one JSON file (atomically: write a temp file, then rename). On boot, load it, then start grace for every seat (nobody is connected yet). Phones reconnect with their seat tokens as they already do after a network drop. A restart becomes a short pause instead of the end of the game.
3. Only on a clean shutdown. A crash still loses rooms; snapshotting on every commit isn't worth it for a party game.

**Why this and not more instances:** one process holds thousands of tables. Keeping one process keeps the design exactly as it is today.

**Other free hosts, if Oracle goes away:** Render (no disk on free), Koyeb or Railway (free tiers come and go; check limits at the time), a home server or Raspberry Pi behind Cloudflare Tunnel (free, but your uptime is your power supply).

### Stage 2: several instances, each room on exactly one

**Trigger:** one VM is truly full. This means thousands of tables at once. Very unlikely for this project.

**The key fact:** a room never needs to span servers. Ten players, one table. So instead of sharing state between servers, we send every player of a room to the same server. This is called **room affinity** (or sharding by room).

How:

1. Each instance gets an id (`a`, `b`, `c`...).
2. When an instance creates a room, it makes the code start with its own letter range, or registers `code → instance` in a tiny lookup.
3. The web app connects to that instance for that room (`wss://a.game.example`), or a proxy routes by code.
4. Use WebSocket-only transport (or sticky sessions) so polling requests don't land on the wrong instance.

Nothing in `services/` changes. Each instance still runs synchronous services on one thread with rooms in memory. No Redis, no locks.

**Alternative worth knowing:** Cloudflare Durable Objects (one object per room is room affinity built in, with storage, and there's a free tier). It would mean replacing Socket.IO with Cloudflare's WebSocket API and moving off Node, so it's a rewrite of the server layer. Worth a look only if we're rebuilding anyway.

### Why not "put rooms in Redis" (the usual advice)

The common pattern for scaling Socket.IO is a Redis adapter plus a shared store. It's the wrong tool here:

- **Services would turn async.** Every read and write becomes a network call, so two moves could interleave. We'd need per-room locks or queues: the exact class of bug the current design avoids.
- **Timers don't live in Redis.** Grace and idle timers would need a separate scheduler.
- **It solves a problem we don't have.** Shared state helps when one room's players are spread over many servers. With room affinity they never are.
- **Cost.** A Redis plan isn't free at any useful size; self-hosting one is more to run.

Redis earns its place only for features that cross rooms: a public lobby list, matchmaking, "friends online". Those are "Later" items in `PLAN.md` § 1. If we build them, Redis holds that cross-room data, and game rooms stay where they are.

## 3. Other scaling questions

**The web app.** Vercel serves static pages and the client bundle from its CDN. Nothing to do. If we ever outgrow Hobby limits, Cloudflare Pages is the free fallback.

**View size.** Every change sends each player the whole view (about 5 KB, up to 11 KB late in a long game, mostly the public log). At 10 players and one move a second that's at most about 110 KB/s for the busiest table, and each phone receives only its own 5 to 11 KB. Fine on any phone. Socket.IO can compress messages (`perMessageDeflate`) if this ever matters; the log is very repetitive and would shrink a lot. Only if views grow past ~20 KB (say, a long replay inside the view) would we consider sending the log separately.

**Database.** Not needed for v1: no accounts, no history. It arrives with accounts and stats (see [roadmap.md](roadmap.md)). When it does, it holds finished games and profiles, never live game state, so the game loop stays in memory and synchronous.

**Load testing.** Before Stage 2 is even discussed, add a script that opens N fake tables with `socket.io-client` (the integration test helpers already do this for one table) and plays random legal moves, while watching the stats line. That turns the "few hundred tables" estimate into a measured number.
