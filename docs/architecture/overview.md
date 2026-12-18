# Architecture overview

The big picture in one read. For the why behind each choice see [decisions.md](../decisions.md); for detail on each part see [server.md](server.md) and [core.md](core.md).

## 1. What the app is

A free web version of the board game Secret Hitler for 5 to 10 people in the same room or on a call, one phone each. No install, no account: open a link, pick a name and a character, play. Each phone shows only what that player is allowed to know; the shared table is drawn on every screen as an Art Deco parliament chamber.

The hard parts, and how we handle each:

| Problem                                                                    | Answer                                                                                       |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Hidden roles: nobody may see another player's secrets, even with dev tools | The server holds the real game and sends each phone a filtered view.                         |
| Phones lock, refresh and drop off Wi-Fi mid-game                           | A seat token per seat; the phone rejoins on every reconnect and lands back in the same seat. |
| Many people acting at once (voting)                                        | One server process, one thread, synchronous changes: no races.                               |
| Rules are intricate (powers, vetoes, chaos, term limits)                   | One pure rules engine, tested with thousands of random games.                                |
| Must cost $0 forever (non-commercial license)                              | Free hosting, rooms in memory, no paid services.                                             |

## 2. The three parts

```mermaid
flowchart TB
  subgraph Phones
    W1[Browser: web app]
    W2[Browser: web app]
  end
  subgraph Vercel
    WEB["apps/web<br/>Next.js: pages + client code"]
  end
  subgraph VM["Oracle VM (Caddy in front)"]
    SRV["apps/server<br/>Socket.IO game server<br/>rooms in memory"]
  end
  CORE["packages/core<br/>rules engine + protocol<br/>(code shared by both apps)"]
  W1 -- "HTTPS: load the app" --> WEB
  W1 <-- "WebSocket: intents and views" --> SRV
  W2 <-- "WebSocket" --> SRV
  WEB -. imports types and schemas .- CORE
  SRV -. imports engine and schemas .- CORE
```

| Part            | What it is                                                                                                                                                                                                                     | Runs on                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `apps/web`      | The Next.js app: static landing and how-to-play pages (indexable, SEO), and the room page where the lobby and game happen. Renders whatever view the server sends. Never computes game rules. Details: [client.md](client.md). | Vercel (free)                                                |
| `apps/server`   | The referee. Holds rooms in memory, checks every move with the engine, sends each player their view.                                                                                                                           | One Node 24 process on an Oracle Always Free VM behind Caddy |
| `packages/core` | Two things in one package. **Engine**: the rules as pure functions (no network, no clock, no randomness of its own). **Protocol**: event names, zod schemas for every message, and the view types.                             | Imported by both apps; never deployed on its own             |

**Dependency rule:** apps import `core`; `core` imports nothing from the apps; `web` and `server` never import each other. A change to the protocol breaks typecheck in both apps at once, which is the point.

## 3. How a move travels

1. You hold the Ja! ballot. The web app sends `game:action { type: 'vote', vote: 'ja' }` over the socket, with a reply callback.
2. The server rate-limits and validates it, works out which seat you are from the connection (never from the message), and asks the engine to apply it.
3. The engine checks the move is legal right now and returns the new game state.
4. The server sends every connected player in the room their own fresh view, then replies `{ ok: true }` to you.
5. Each phone replaces its stored view with the new one (if its version is newer) and React redraws. New entries in the view's public log trigger animations.

Full detail with a sequence diagram: [server.md § 5](server.md#5-life-of-one-intent).

## 4. Where the secrets are

| Secret                          | Who sees it                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Your role                       | You. Fascists see their team; Hitler sees the team only in 5 to 6 player games. Everyone at game over. |
| The cards in a legislative hand | Only the President, then only the Chancellor, while it's in their hands.                               |
| Discarded cards                 | Nobody, ever.                                                                                          |
| Investigation result            | Only the President who investigated.                                                                   |
| Peeked cards                    | Only the President using the power.                                                                    |
| Individual votes                | Nobody until everyone has voted, then everyone.                                                        |
| Seat tokens, connection ids     | Never leave the server (except your own token, to you).                                                |

All of this is enforced in one function, `project(state, viewer)` in core, which builds a view from an allowlist rather than deleting fields from the real state. Tests check no socket ever receives another player's role. See [core.md](core.md).

## 5. Staying connected

The reconnect story spans both apps:

1. **Before joining**, the browser makes a seat token for that room and saves it in `localStorage`.
2. **On every connect** (first load, refresh, after a drop), the room page sends `room:join` with that token. The server matches it to the seat and hands it back. A retried join can't create a second seat.
3. **Passing failures** (`timeout`, `rateLimited`, `serverBusy`, `internal`) retry with backoff (0.5, 1, 2, 4 s) before showing an error.
4. **Moves made during a drop** wait up to 15 s for the seat to come back, then go out, instead of failing.
5. **Back online or back to the tab**, the app reconnects at once instead of waiting out Socket.IO's backoff.
6. **On the server**, a disconnected seat is held 90 s in the lobby, and forever in a game (the table waits; host passes on after 90 s).
7. **Second tab**: the newest tab takes the seat; the old one is told why.

On a server restart, every phone is told `room:closed { reason: 'serverRestart' }` and shows "Server restarted", because rooms live in memory and are gone. Known gap: if the server is down on first load, the lobby says "Connecting…" with no end. It's on the [roadmap](../roadmap.md).

## 6. Tech stack

Versions as of December 2026. Every runtime dependency is listed; there are no others.

| Layer                   | Choice                                  | Version         | Why, in one line                                             | More                                                                   |
| ----------------------- | --------------------------------------- | --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Language                | TypeScript, strict                      | 5.9             | Types shared end to end; strictest flags on.                 |                                                                        |
| Runtime                 | Node.js                                 | 24 LTS          | Runs TypeScript directly (no build step); long-term support. | [D10](../decisions.md#d10-node-runs-typescript-directly-no-build-step) |
| Repo                    | npm workspaces                          | npm 11          | Three packages, no build orchestrator needed.                | [D12](../decisions.md#d12-one-repo-npm-workspaces)                     |
| Validation and protocol | zod                                     | 4               | One schema gives both the runtime check and the type.        | [D9](../decisions.md#d9-zod-4-for-validation-and-protocol-types)       |
| Realtime                | Socket.IO (server and client)           | 4.8             | Acks, reconnect, heartbeats, polling fallback.               | [D4](../decisions.md#d4-socketio-for-realtime)                         |
| HTTP                    | `node:http`                             | built in        | `/healthz` and four admin routes.                            | [D5](../decisions.md#d5-plain-nodehttp-no-express-or-fastify)          |
| Storage                 | in-memory `Map`                         |                 | Games are short; no accounts.                                | [D6](../decisions.md#d6-rooms-in-memory-no-database)                   |
| Web framework           | Next.js (App Router)                    | 16.5            | Static SEO pages and a client app in one, free on Vercel.    | [D13](../decisions.md#d13-nextjs-app-router-for-the-web-app)           |
| UI                      | React                                   | 19.3            | View transitions, modern hooks.                              |                                                                        |
| Styling                 | Tailwind CSS                            | 4.3             | Design tokens in one `@theme`, no runtime.                   |                                                                        |
| Client state            | Zustand                                 | 5.1             | Tiny; narrow subscriptions; state is pushed, not fetched.    | [D14](../decisions.md#d14-zustand-for-client-state-no-tanstack-query)  |
| Motion and 3D           | CSS only                                |                 | No library; GPU-friendly; accessible.                        | [D15](../decisions.md#d15-css-only-motion-css-3d-not-webgl)            |
| Icons                   | lucide-react                            | 1.x             | Plus our own SVG art for factions and powers.                |                                                                        |
| QR codes                | uqr                                     | 0.1             | Zero dependencies; renders as React SVG.                     |                                                                        |
| Tests                   | `node:test` + Playwright                | built in / 1.65 | No Jest or Vitest; Playwright plays real games in browsers.  | [D11](../decisions.md#d11-nodetest-for-tests)                          |
| Lint and format         | ESLint (every workspace), Prettier      | 10 / 3          | Server and core use `typescript-eslint`'s recommended rules. |                                                                        |
| Web hosting             | Vercel Hobby                            |                 | Free, made for Next.js.                                      | [D18](../decisions.md#d18-web-on-vercel-hobby)                         |
| Server hosting          | Oracle Always Free VM + Caddy + systemd |                 | Free; the VM never sleeps and has a disk.                    | [D19](../decisions.md#d19-game-server-on-an-oracle-always-free-vm)     |

Things we deliberately don't use: Express, a database, Redis, an ORM, an animation library, WebGL, a state-fetching library, a DI container, paid monitoring or analytics. Each has a "when we'd add it" in [decisions.md](../decisions.md) or [roadmap.md](../roadmap.md).

## 7. Repo layout

```
secret-hitler/
  apps/
    web/          Next.js client
      app/          routes only: /, /how-to-play, /r/[code], SEO files, error pages
      features/     identity, room, game, tutorial (+ design-gallery for /dev/ui)
      shared/       ui components, art, styles, hooks, socket client, utils
      test/         unit (node:test) and integration (Playwright)
    server/       Socket.IO game server (see server.md § 3)
  packages/
    core/
      src/engine/    rules: setup, legal actions, apply, phases, project, rng
      src/protocol/  events, schemas, view types
  docs/           you are here
  .cursor/rules/  enforceable conventions for people and AI agents
```

Every workspace has `src/` for code only and `test/unit` (mirrors `src`), `test/integration`, `test/helpers`. `npm run check` at the root runs typecheck, lint, every test and Prettier.

## 8. Quality at a glance

| Quality             | How it's handled                                                                                                                                                                                                                                                     | Where it's weak                                                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Security**        | Server-authoritative; allowlist views; zod on every message; sender is always the actor; 128-bit seat tokens; rate limit per connection and per IP; origin check on every connection; 4 KB message cap; a strict CSP and `frame-ancestors 'none'` on every web page. | `TRUST_PROXY` has to match the host's proxies, or the per-IP limit sees the proxy's address. The CSP allows inline scripts (nonces would end prerendering). |
| **Reliability**     | Reconnect with seat tokens; idempotent joins; one ack per intent; bad input never crashes the server; guarded timers; graceful shutdown that tells every phone.                                                                                                      | A restart ends every room (they're in memory).                                                                                                              |
| **Performance**     | ~0.3 ms per move including 10 views; views of 5 to 11 KB; CSS-only motion; static pages prerendered.                                                                                                                                                                 | Pages carry about 250 KB of gzipped JavaScript, mostly React and Next. The landing dropped from 321 KB once it stopped shipping the room.                   |
| **Scalability**     | One process handles hundreds to thousands of tables. Next steps planned with triggers.                                                                                                                                                                               | Can't run two server instances yet, by design. See [scaling.md](../scaling.md).                                                                             |
| **Maintainability** | Small files (≤300 lines rule), one job per layer, shared protocol, rules for agents, fast tests.                                                                                                                                                                     | Lint rules are the basic set, not type-aware yet. CI runs on every push and PR, but nothing blocks a red merge yet.                                         |
| **Accessibility**   | Semantic HTML, keyboard play, 44 px targets, `aria-live`, reduced motion, faction never by color alone.                                                                                                                                                              | Covered in `PLAN.md` § 5; Lighthouse target ≥ 95.                                                                                                           |
| **Cost**            | $0: Vercel Hobby, Oracle Always Free, no paid services.                                                                                                                                                                                                              | Depends on free tiers staying free (fallbacks listed in `scaling.md`).                                                                                      |
| **License**         | CC BY-NC-SA 4.0: non-commercial, attribution to Goat, Wolf & Cabbage, original art only.                                                                                                                                                                             | Fan-made theme in the footer and How to play.                                                                                                                 |
