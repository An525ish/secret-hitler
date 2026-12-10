# Roadmap

What comes after v1, in order, and what would make each item worth doing. We plan by **triggers, not dates**: a hobby project with no deadline should build things when a real need shows up, not because a calendar says so. Milestones for v1 itself are in `PLAN.md` § 6.

Anything in the "Later" list of `PLAN.md` § 1 needs a doc update before code (`product-and-cost.mdc`). This file is where that update starts.

## Now: before sharing the link widely

Small, high-value fixes. Mostly from [reviews/2026-12-server.md](reviews/2026-12-server.md).

| Item                                                                              | Why                                                                                                                                                  | Size    |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Per-IP limit on create, join and peek; leave the old seat when hopping rooms (S2) | A handful of scripted connections can fill the server today.                                                                                         | ~1 h    |
| Check `Origin` on WebSocket connections (S1)                                      | The allowlist only covers polling today.                                                                                                             | ~30 min |
| Listen on `127.0.0.1` on the VM (S12)                                             | Don't rely on the firewall alone.                                                                                                                    | ~10 min |
| "The server restarted" message (S3, S4)                                           | Players currently see "Room not found. Check the code." after a restart. Needs a new `serverRestart` close reason in core, the server, and web copy. | ~1 h    |
| "Can't reach the server" state on first load                                      | If the server is down, the lobby says "Connecting…" forever. Handle `connect_error` with a clear message and a retry.                                | ~1 h    |
| Guarded timer callbacks (S7)                                                      | One throw in a timer would end every game.                                                                                                           | ~15 min |
| Lint server and core (S8)                                                         | Catch floating promises and missed `switch` cases.                                                                                                   | ~30 min |
| Stats log line every 5 min (S9)                                                   | See load before it hurts.                                                                                                                            | ~20 min |

## Next: v1 polish and staying power

| Item                                                                      | Trigger                                                                            | How                                                                                                                                                                  |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Restarts keep games**                                                   | A restart ends a game people cared about, or you want to deploy while people play. | Snapshot rooms to a file on shutdown, load on boot, phones reclaim seats with their tokens. Needs timers out of `Room` first (S6). [scaling.md](scaling.md) stage 1. |
| **Keep socket code off the landing page**                                 | Lighthouse performance under 95 on the landing page.                               | Load the socket client only when Create or Join is pressed (dynamic import).                                                                                         |
| **Load test script**                                                      | Before any scaling talk.                                                           | N fake tables with `socket.io-client` playing random legal moves, watching the stats line.                                                                           |
| **Client design doc** (`architecture/client.md`)                          | Next docs pass.                                                                    | Same shape as `server.md`: layers, state, connection, camera, testing.                                                                                               |
| **Commit deploy files** (`deploy/` with the systemd unit and Caddy block) | Next time the VM is touched.                                                       | Rebuild the server from the repo, not memory. Needs a `PLAN.md` § 3 line for the new folder.                                                                         |

## Later: product features

Each item from `PLAN.md` § 1 "Later", with what would trigger it and what it would take. The architecture was chosen so most of these fit without a redesign.

| Feature                                      | Trigger                                            | What it takes                                                                                                                                                                                                | Architecture impact                                                                                    |
| -------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| **Table mode** (a TV shows the public board) | Groups playing in person ask for it.               | It was built once and cut. The engine already produces a public-only view for a viewer with no seat. Needs a spectator join and a TV layout.                                                                 | Small. A spectator is a connection without a seat.                                                     |
| **AI bots** to fill seats                    | Groups of 3 or 4 want to play.                     | A bot is a function from its view to one of `view.actions`. Run it on the server as a seat with no connection. Start with random legal moves, then simple heuristics.                                        | Small. The pure engine and `legalActions` are exactly what a bot needs.                                |
| **Custom roles and variants**                | Regular players ask for house rules.               | A `variant` option passed to `createGame`; rules read it. Legality changes go into `legalActions` first.                                                                                                     | Medium. Engine only; every variant needs fuzz coverage.                                                |
| **i18n**                                     | Real demand from non-English players.              | Move UI copy into message files; `product-voice.mdc` per language. Game terms stay official.                                                                                                                 | Medium. Web only.                                                                                      |
| **Installable app**                          | People ask to add it to their home screen.         | A PWA (manifest, icons, offline shell). App stores reject the game's name, so no native apps.                                                                                                                | Small. Web only.                                                                                       |
| **Accounts and stats**                       | Players ask to keep history across games.          | A database (SQLite on the VM, or a free hosted Postgres), sign-in (magic link or passkeys), a few REST routes (then Fastify or Hono, D5). Guests keep seat tokens. Finished games written once at game over. | Large. First persistent data and first personal data: needs a privacy note. Live games stay in memory. |
| **Public matchmaking**                       | A community forms that wants games with strangers. | A lobby list across rooms. On one process it's just a list in memory; on many, this is when Redis earns its place ([scaling.md](scaling.md)). Strangers bring moderation (kick, report, name filter).        | Large.                                                                                                 |
| **Private case board**                       | Players ask for a way to track suspicions.         | Notes kept only on the phone, shown against the truth in the replay.                                                                                                                                         | Small to medium. Web only, no server change.                                                           |
| **Ballot urn vote ceremony**                 | Only if it can work with the desk lamps.           | A staged animation driven by the vote log entry.                                                                                                                                                             | Small. Web only.                                                                                       |

## Not doing

- **Free-text chat.** Moderation cost; people talk over voice or face to face. Claims cover what the table needs on record.
- **Ads, payments, paid features.** The license is non-commercial. Ever.
- **Native app store apps.** Stores reject the name; the web app is the product.

## Upkeep

Check these every few months, or when a security advisory lands.

| What                                                       | Now     | Plan                                                                                                                                                                                                                                       |
| ---------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Node                                                       | 24 LTS  | Node 24 is in its maintenance phase from late 2026 and Node 26 takes over as the active LTS line (check the Node.js release page). Move to 26 in 2027, once the hosts support it. Needs a rule edit (`product-and-cost.mdc` says Node 24). |
| TypeScript                                                 | 5.9     | 6.0 and 7.0 (the faster native compiler) are out. Move once `typescript-eslint` and Next support them. Needs a rule edit (rules say TypeScript 5).                                                                                         |
| Socket.IO, zod, Next, React, Tailwind, Zustand             | current | Patch and minor updates as they come; read release notes for majors.                                                                                                                                                                       |
| `ws` override in the root `package.json`                   | 8.23.1  | Bump to the latest 8.x; remove once Socket.IO's own range includes the fix it pins.                                                                                                                                                        |
| Free tiers (Vercel Hobby, Oracle Always Free, Render free) | in use  | If one changes terms, the fallbacks are in [decisions.md](decisions.md) D18, D19 and [scaling.md](scaling.md).                                                                                                                             |
| Music license                                              | pending | Permission from Goat, Wolf & Cabbage for the trailer track. If they decline, replace it and update the credits.                                                                                                                            |
