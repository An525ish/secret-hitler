# Decisions

Every big choice in the app: what we picked, what else was on the table, why, and what would make us change our minds. Newest decisions go at the bottom. Don't delete old ones; if one is replaced, mark it **Replaced by D-n** and add the new one.

**Where the reasons come from.** Some were argued out in past design chats (UI, motion, 3D, scope cuts) and are marked _recorded_. The backend and hosting choices were made before those chats, so their reasons come from `PLAN.md`, the rules and the code, and are marked _reconstructed_. If you remember a different reason, fix the entry.

Each entry follows the same shape: **Chose**, **Over**, **Why**, **Revisit when**.

---

## Architecture

### D1. A separate realtime server, not Next.js API routes

- **Chose:** a standalone Node process for the game (`apps/server`), next to the Next.js app.
- **Over:** Next.js route handlers or Vercel functions; a single custom Next.js server doing both.
- **Why:** Next.js route handlers and Vercel functions are short-lived requests. They can't hold a WebSocket open or keep a room in memory between moves. A custom Next server would give up Vercel's free static hosting and mix two very different workloads in one process. _Recorded in `PLAN.md` § 3._
- **Revisit when:** never for v1. If we move to a platform with per-room stateful objects (see D4), the split stays; only the server changes.

### D2. The server decides everything; the rules live in one pure package

- **Chose:** server-authoritative. Phones send intents; the server checks them with a pure engine (`packages/core`) and sends each phone a redacted view.
- **Over:** game logic on the phones (host's phone as referee, or peer to peer over WebRTC); rules duplicated in client and server.
- **Why:** Secret Hitler is a hidden-role game. If any phone holds the full state, a curious player can open dev tools and read every role. With the server holding the truth and sending each player only their view, a modified client can't peek or cheat. Keeping the rules pure (no IO, no clock, injected randomness) makes them easy to test with thousands of random games, and reusable for replays and the tutorial. _Recorded in `PLAN.md` § 3._
- **Revisit when:** never. This is the core of a fair game.

### D3. Send the whole view on every change, not diffs

- **Chose:** after every change, each player gets their full `RoomView` (about 5 KB, up to 11 KB late in a long game) with a rising `version`.
- **Over:** sending only what changed (patches), or sending events and letting the client rebuild state.
- **Why:** full snapshots remove a whole class of bugs: no missed patch, no out-of-order events, no client-side game logic, no "desync". A reconnecting phone just gets the latest view. A few KB per change is nothing for a turn-based game. Animations still know what happened from the public log in the view. _Recorded in `PLAN.md` § 3._
- **Revisit when:** a view grows past ~20 KB (for example if the full replay moves into it). Then send the log separately, not diffs.

### D4. Socket.IO for realtime

- **Chose:** Socket.IO 4.8 on both sides.
- **Over:**
  - Raw `ws` or uWebSockets.js: lighter, but we'd rebuild acks, reconnect with backoff, heartbeats, and a polling fallback for bad networks.
  - Server-Sent Events plus POST requests: one-way pushes fit, but two channels per player and no built-in acks.
  - Game frameworks (Colyseus): rooms and state sync built in, but they bring their own state model that fights our pure engine and snapshot views.
  - Hosted realtime (Ably, Pusher, Firebase, Supabase Realtime): no server to run, but free tiers cap messages and connections, it's vendor lock-in, and a shared database the client can read is exactly wrong for hidden roles.
  - Cloudflare Durable Objects / PartyKit: one stateful object per room is a great fit, with a free tier, but it means leaving Node and Socket.IO.
- **Why:** Socket.IO gives acks (every intent gets exactly one reply), automatic reconnect, heartbeats that notice a locked phone, and a long-polling fallback, all battle-tested. It runs on any Node host. _Reconstructed._
- **Revisit when:** we rebuild the server anyway, or need more than one machine (then compare Durable Objects; see `scaling.md`).

### D5. Plain `node:http`, no Express or Fastify

- **Chose:** Node's built-in HTTP server with one route, `GET /healthz`.
- **Over:** Express, Fastify, Hono.
- **Why:** there's no REST API in v1, just one health check and the WebSocket. A framework would be a dependency with nothing to do. _Recorded in `PLAN.md` § 3 and `product-and-cost.mdc`._
- **Revisit when:** a real REST endpoint shows up (accounts, stats). Then prefer Fastify or Hono, both small and fast.

### D6. Rooms in memory, no database

- **Chose:** a `Map` of rooms in the server's memory, behind a small `RoomStore` interface.
- **Over:** Redis, Postgres, SQLite, a hosted database.
- **Why:** a game lasts 30 to 45 minutes and nothing about it needs to outlive the table: no accounts, no history in v1. Memory is the fastest, simplest and cheapest store, and it lets every service be synchronous, which removes race conditions (see `architecture/server.md` § 8). The cost is that a restart ends live games. _Recorded in `PLAN.md` § 3; tradeoff in `scaling.md`._
- **Revisit when:** a restart ends a game people cared about (then snapshot to a file on shutdown, `scaling.md` stage 1), or accounts and stats arrive (then a database for those, never for live games).

### D7. A seat token per seat, no accounts

- **Chose:** a random 128-bit seat token per seat, kept in `localStorage` by room code. Sending it back reclaims the seat. Since December 2026 the joiner's browser makes its own token before the first join, so a join whose reply was lost can be retried into the same seat.
- **Over:** accounts and logins; cookies and server sessions; a device id shared across rooms.
- **Why:** "open a link, pick a name, play" is the product. Accounts would add sign-up friction, personal data, and a database. A token scoped to one seat in one room is the smallest thing that makes refresh, lock screen and network drops survivable. Browser-made tokens turn the join into an idempotent request. _Recorded in `PLAN.md` § 3 and commit `8079f1e`._
- **Revisit when:** accounts and stats are built (see `roadmap.md`). Seat tokens can stay for guests even then.

### D8. One rule: services are synchronous

- **Chose:** no `await` between reading and writing a room.
- **Over:** async services with locks, queues or transactions.
- **Why:** Node runs one thread. Synchronous services mean two moves can never interleave, with zero locking code. _Recorded in `server-architecture.mdc`._
- **Revisit when:** a service truly needs IO mid-move. Add a per-room queue at that point, not before.

## Libraries and tools

### D9. zod 4 for validation and protocol types

- **Chose:** one zod schema per client event, in `packages/core`, used by the server to parse and by both apps for types.
- **Over:** Valibot (smaller), TypeBox or Ajv (JSON Schema), hand-written checks.
- **Why:** one source of truth: the schema both validates input and produces the TypeScript type (`z.infer`), so the client and server can't drift. zod is the most common choice, well documented, and v4 is faster and smaller than v3. Bundle size matters less here because the client mostly uses the types. _Reconstructed._
- **Revisit when:** the web bundle budget gets tight and zod shows up in it; Valibot is the drop-in alternative.

### D10. Node runs TypeScript directly, no build step

- **Chose:** Node 24's built-in type stripping (`node src/index.ts`), with `tsc` only for typechecking.
- **Over:** compiling with `tsc` to `dist/`; `tsx` or `ts-node`; switching runtime to Bun or Deno.
- **Why:** no build output to manage, no source maps, the code that runs is the code you read, and nothing extra to install. The cost: only "erasable" TypeScript is allowed (no `enum`, `namespace`, parameter properties; imports end in `.ts`), enforced by `erasableSyntaxOnly`. _Recorded in `PLAN.md` § 3 and `server-code-quality.mdc`._
- **Revisit when:** we need a TypeScript feature Node can't strip. Unlikely; the rule is a good habit anyway.

### D11. `node:test` for tests

- **Chose:** Node's built-in test runner and `node:assert` in every workspace, plus Playwright for browser tests in the web app.
- **Over:** Jest, Vitest.
- **Why:** built in, fast, no config, and works with type stripping out of the box. Mock timers are included. _Recorded in `product-and-cost.mdc`._
- **Revisit when:** we need something it lacks (snapshot testing, a watch UI). Vitest would be the pick.

### D12. One repo, npm workspaces

- **Chose:** a monorepo with `apps/web`, `apps/server`, `packages/core`, using plain npm workspaces.
- **Over:** pnpm, Turborepo or Nx; separate repos with a published core package.
- **Why:** three packages don't need a build orchestrator. Workspaces let both apps import `@secret-hitler/core` straight from source, so a protocol change fails typecheck in both apps at once. _Recorded in `PLAN.md` § 3._
- **Revisit when:** installs or CI get slow with many packages. Not soon.

### D13. Next.js App Router for the web app

- **Chose:** Next.js 16, React 19, TypeScript strict, Tailwind 4.
- **Over:** a Vite single-page app; React Router or Remix; SvelteKit.
- **Why:** the landing and how-to-play pages should be static, fast and indexable (SEO), while the room is a client-heavy app. Next does both in one project, deploys free on Vercel, and gives `next/font`, image handling and React 19 view transitions (the landing-to-lobby glide). _Reconstructed._
- **Revisit when:** Next's churn costs more than it gives. A Vite SPA plus a static landing page would be the fallback.

### D14. Zustand for client state, no TanStack Query

- **Chose:** one Zustand store holding the latest view, plus a persisted identity store.
- **Over:** Redux Toolkit, Jotai, React Context only, TanStack Query.
- **Why:** state is pushed by the server, not fetched, so there's nothing for a fetch cache to do. Zustand is tiny, needs no provider, and lets components subscribe to narrow slices so a vote doesn't re-render the whole room. _Recorded in `PLAN.md` § 3._
- **Revisit when:** real REST reads appear (accounts, stats). Then TanStack Query for those.

### D15. CSS-only motion; CSS 3D, not WebGL

- **Chose:** transitions, keyframes, `@starting-style`, view transitions and CSS 3D transforms. No animation library, no WebGL.
- **Over:** Framer Motion (`motion`), GSAP; Three.js / WebGL for the chamber.
- **Why:** `motion` was listed but never used, so it was removed. CSS 3D "runs on the GPU every phone already has, keeps the seats as real accessible buttons, stays under the bundle and Lighthouse budgets". WebGL "would add a heavy dependency, hurt battery and older devices, and work against accessibility". Later, the game room went flatter still (2D art in stage coordinates) for performance. _Recorded in past design chats._
- **Revisit when:** never for v1.

### D16. Crypto randomness, seeded only in tests

- **Chose:** `createRng()` on Web Crypto with rejection sampling (no modulo bias) for every shuffle, deal and code; `createSeededRng(seed)` for tests and fuzzing.
- **Over:** `Math.random()`.
- **Why:** a predictable shuffle would let someone work out the deck. Web Crypto runs in Node and browsers, so the engine stays portable. _Recorded in `core-engine.mdc`._

### D17. A tiny JSON logger, no paid monitoring

- **Chose:** a 25-line logger writing one JSON line per event.
- **Over:** pino or winston; Sentry, Datadog, Logtail.
- **Why:** $0 is a hard rule. The host's log viewer is enough at this size, and fewer dependencies is less to update. _Recorded in `product-and-cost.mdc`._
- **Revisit when:** we can't answer "what went wrong last night" from logs, even with the `stats` line every 5 minutes (rooms, connections, heap, event loop delay).

## Hosting

### D18. Web on Vercel Hobby

- **Chose:** Vercel's free Hobby plan for `apps/web`.
- **Over:** Netlify, Cloudflare Pages, self-hosting.
- **Why:** made by the Next.js team, so every Next feature works with no setup. Free for non-commercial use, which this project is by license. _Recorded in `PLAN.md` § 3._
- **Revisit when:** Hobby terms change. Cloudflare Pages is the free fallback.

### D19. Game server on an Oracle Always Free VM

- **Chose:** an Oracle Cloud Always Free Arm VM behind Caddy, run by systemd. The only host.
- **Over:** Render free (we had a `render.yaml` fallback; removed in December 2026 because nobody ran it), Fly.io (dropped its free tier), Railway (trial and small monthly credits, not reliably free), Koyeb, a home server behind Cloudflare Tunnel.
- **Why:** $0, always on (no cold start), far more memory and CPU than any free plan, and a disk (so restarts can keep games later). Render is easier to set up but sleeps after ~15 idle minutes, costing the first player a 30 to 60 s wait, and has no disk on free. Keeping a fallback config nobody deploys meant docs and settings to keep in sync for no use. _Recorded in `PLAN.md` § 3 and `README.md`._
- **Revisit when:** Oracle reclaims the VM or changes its free tier. Then pick a free host from `scaling.md`.

## Product and design

### D20. Unique characters, enforced by the server

- **Chose:** two seats never share a character. A join asking for a taken one gets the lowest free one (and is told); changing to a taken one in the lobby is refused with `avatarTaken`, through its own `lobby:avatar` event.
- **Over:** letting a rejoin change the character; client-side random defaults only.
- **Why:** characters are how players tell each other apart on the benches. Refusing a taken character on rejoin "would break the rejoin path", so the change got its own intent. _Recorded in past design chats._

### D21. The new view goes out before the ack

- **Chose:** `commit()` sends views first, then the intent is acked.
- **Over:** ack first, then views.
- **Why:** the client animates from views, not acks. Waiting on an ack "could hang the tray if it times out". _Recorded in past design chats._

### D22. Structured claims instead of chat

- **Chose:** after a session, the President and Chancellor tap what they claim they saw. Claims go in the game log. No free-text chat.
- **Over:** a chat box.
- **Why:** chat needs moderation (cost and risk), and people play over voice or in the same room anyway. Claims capture the one thing the table needs on record. _Recorded in `PLAN.md` § 1._
- **Revisit:** text chat for the lobby and games is now on the roadmap (December 2026), with moderation tools as a precondition. Claims stay.

### D23. Scope cuts

- **Table mode** (a shared TV board) was built, then cut from v1: the question "do we really need that?" led to removing the route, its handler and the spectator viewer. Now under "Later". _Recorded in past design chats._
- **Ballot urn ceremony** and a **private case board** moved to "Later": one competed with the desk lamps, the other is a new feature that needs its own scope call. _Recorded in past design chats._

### D24. Visual direction

Paper Noir, then Poster Noir (matching the concept art), then "The Assembly", a 1930s Art Deco parliament in CSS. Each step was chosen from several options in design chats. The full direction and its rules are `PLAN.md` § 5 and `ui-design.mdc`. Original art only, no real Nazi symbols (license and taste).

## Web client

The detail behind these is [architecture/client.md](architecture/client.md).

### D25. Feature folders: app → features → shared

- **Chose:** `app/` for routes only, `features/<area>/` for everything a player sees and does (room, game, identity, tutorial), `shared/` for what two features use. A feature is reached only through its `index.ts`; `game` gets room data by props, never by import.
- **Over:** top-level folders by type (`components/`, `hooks/`, `stores/`); atomic design; full Feature-Sliced Design with its six layers.
- **Why:** a change to voting touches one folder, not five, and every link between areas shows up in one `index.ts`. Passing the view to `game` as props means the game screen renders from any view, which the design gallery, the replay and the tests all rely on. Full FSD adds layers this app has no use for. _Reconstructed from `client-architecture.mdc`._
- **Revisit when:** a feature passes about 10,000 lines or two features keep needing each other's insides. Then split the feature, don't loosen the rule.

### D26. One full-screen stage with a CSS camera

- **Chose:** the whole game is one drawing of the chamber in fixed stage coordinates, scaled to the screen, with a camera (`shotFor`) that frames whoever acts. Fixed chrome (rails, banner, menu, log, caption) sits outside it.
- **Over:** a scrolling page per phase (a vote screen, a hand screen); a fixed board with modal popups.
- **Why:** everyone at the table watches the same room, so the screen always shows where the action is, and no phone scrolls mid-turn from 320 × 568 up. The cost is about 1,390 lines of camera, framing and fitting code, kept pure and heavily tested. _Recorded in `PLAN.md` § 5 and past design chats._
- **Revisit when:** the camera code keeps growing per screen shape, or players find the motion confusing in playtests.

### D27. Hold to reveal, hold to commit

- **Chose:** secrets (role, hand, peek) show only while your finger is down, and are unmounted on release. Every move that can't be undone is a hold: 700 ms, 1500 ms for an execution. Claims and the peek's Done stay taps (they can be changed or reveal nothing new).
- **Over:** tap to reveal with a hide button; tap then a confirm dialog.
- **Why:** phones lie face up on a real table. A held reveal can't be triggered by a neighbour or left open, and an unmounted secret can't be found in the DOM. A confirm dialog doubles every move and still gets tapped through; a hold is one gesture that's hard to do by accident. _Recorded in `ui-design.mdc` and past design chats._
- **Revisit when:** accessibility testing shows holds are hard for some players. Then add a setting for a longer or shorter hold, not a tap.

### D28. The platform before a library

- **Chose:** native `<dialog>` for every sheet, React 19 `<ViewTransition>` for the landing-to-lobby glide, `useSyncExternalStore` and Zustand for state, `HTMLAudioElement` and Web Audio for sound, the Vibration API for haptics. Icons from lucide, the QR code from `uqr`.
- **Over:** Radix or Headless UI for dialogs; a component kit (shadcn/ui, MUI); Framer Motion for page transitions; Howler for sound.
- **Why:** a modal `<dialog>` gives focus trapping, Escape and an inert page for free, in every current browser. Each library avoided is one less thing to update, audit and ship to phones. Browsers without view transitions just swap pages, which is fine. _Reconstructed from `product-and-cost.mdc` (dependency ladder)._
- **Revisit when:** a platform feature turns out broken on a browser players use, and the fix in our code is bigger than the library.

### D29. Tests without a rendering library

- **Chose:** logic lives in pure functions under `utils/`, unit-tested with `node:test` on views built by the real engine. Anything that needs a browser is tested in a real browser with Playwright, against a real server and a production build.
- **Over:** Jest or Vitest with React Testing Library and jsdom.
- **Why:** jsdom has no layout, no `<dialog>` top layer and no view transitions, which is exactly what this UI depends on, so component tests there would pass on things that break in a phone. Keeping logic pure makes it testable without rendering at all. One test runner across the repo (`node:test`). _Recorded in `product-and-cost.mdc`._
- **Revisit when:** hooks with real logic stay untested because neither layer fits (review W14). Then test them through a tiny pure reducer, still without jsdom.

## Operations

### D30. An admin panel with no database

- **Chose:** the game server keeps one sample a minute (players, rooms, games, memory, load) in a 7-day rolling window, plus how each game ended, and saves it to one JSON file (`STATS_FILE`) every 5 minutes and on shutdown. Four token-protected routes on the existing `node:http` server serve it. The panel is a `/admin` page on the web app with hand-drawn SVG charts. It can close a room.
- **Over:** a database or Redis for history; a hosted analytics or monitoring service (Grafana Cloud, Datadog, PostHog); a chart library (Recharts, Chart.js); a separate admin app; logging in with accounts.
- **Why:**
  - **Size is fixed.** A rolling window can't grow: 7 days of minute samples is about 1.2 MB, and older samples drop out as new ones arrive. A file on the VM's disk is free and survives restarts; nothing else is needed.
  - **$0.** No paid service, no new dependency. A few line charts don't justify a chart library in the bundle (D28).
  - **Same look, same deploy.** A route on the web app reuses the design system and ships with the rest. It's never linked, kept out of search, and only its own route loads its code.
  - **One secret.** There's one operator, so a long random `ADMIN_TOKEN` (32 characters or more, compared in constant time, rate limited) is enough. Unset means the routes don't exist.
  - **Names are shown live, never stored.** The history file holds counts only. Player names and room codes are visible only on the panel, behind the token.
- **Revisit when:** more than one person needs access (then real accounts), history beyond 7 days matters (then hourly points for older data), or the server runs as several instances (then each reports and the panel adds them up).
