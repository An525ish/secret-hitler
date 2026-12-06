# Plan: Secret Hitler (web)

Mobile-first, realtime, browser-only. No install, no account. Open a link, pick a name, play.

## 1. Product scope

### v1 (ship this)

- Create a room, share a link or 4-letter code, 5 to 10 players.
- Full official rules (`docs/GAME_RULES.md`), server-authoritative.
- Reconnect after refresh, lock screen, or network drop.
- Structured **claims**: after a session, President and Chancellor tap what they say they saw ("3 Fascist", "2F 1L"...). Claims show in the game log. Replaces free-text chat.
- **Game log + end-of-game replay**: every government, vote, claim, power, then all roles revealed.
- How-to-play page and a 60-second interactive tutorial overlay on first game.

### Later (not v1)

Accounts, stats, public matchmaking, custom roles/variants, AI bots, i18n, native apps, text chat, table mode (a big-screen public board for a TV or laptop), a private case board (mark who you suspect while you wait, kept on your phone only, shown against the truth in the replay), a ballot urn vote ceremony. Each needs a reason before it gets built.

### Not doing

Free-text chat (moderation cost; people play over voice or in person), monetization (license is non-commercial).

## 2. License (read before shipping)

Secret Hitler is CC BY-NC-SA 4.0.

- **Non-commercial:** no ads, no paid tiers, no paid features.
- **Attribution:** credit Goat, Wolf & Cabbage in the footer and How to play.
- **Share-alike:** our derived game assets ship under the same license.
- Use **original art**. No real Nazi symbols anywhere. App stores reject the name; web is fine.

## 3. Architecture

Next.js route handlers cannot hold WebSockets (see `node_modules/next/dist/docs/app/guides/backend-for-frontend.md`), so realtime runs in its own Node process.

```
secret-hitler/                 npm workspaces monorepo
  apps/
    web/                       Next.js 16 (App Router) client + static pages
    server/                    Node 24 + Socket.IO 4.8 realtime game server
  packages/
    core/                      shared TS, zero runtime deps except zod
      src/engine/              pure game rules: state machine, reducer, projections
      src/protocol/            socket event names + zod payload schemas + view types
  docs/                        PLAN.md, GAME_RULES.md
  .cursor/rules/               AI + team conventions
```

Why this split:

- **Engine is pure.** No IO, no clock, injected RNG. Testable in isolation, runnable on server, reusable for replays and tutorials on the client.
- **Server is authoritative.** Clients send _intents_; server validates and applies them via the engine; server sends each player a _redacted view_. A modified client can't cheat or peek.
- **Protocol is shared.** One zod schema per event used by both sides. Breaking changes fail typecheck.

### Data flow

```
client intent ──socket──▶ server handler ──zod parse──▶ roomService
                                                         │ engine.apply(state, action, rng)
                                                         ▼
                              per-player engine.project(state, playerId)
client store ◀──socket── `room:view` snapshot (versioned) ◀┘
```

- Server pushes a **full PlayerView snapshot** on every change, with a monotonically increasing `version` and a `lastEvent` (for animations). No diffs, no client-side game logic, no desync class of bugs. Views are small (<5 KB).
- Every intent uses a Socket.IO **ack** returning `{ ok: true } | { ok: false, code }`.

### Engine (`packages/core/src/engine`)

- `GameState` is a discriminated union on `phase`: `lobby | nominating | voting | legislativePresident | legislativeChancellor | vetoPending | executive | gameOver`.
- `legalActions(state, playerId)` enumerates every legal move. It is the single source of legality for `apply`, the UI hints in `project`, and the fuzz test.
- `apply(state, action, rng): GameState` is the only mutation entry. Throws typed `EngineError` on illegal actions (`notYourTurn`, `invalidTarget`, `gameOver`). The public log in state doubles as the event stream for animations.
- `project(state, viewerId): PlayerView` is the only way state leaves the server.
- `createRng(seed?)` wraps `crypto.randomInt`; tests pass a seeded RNG.
- Tests: `node:test`. Unit tests per rule in `GAME_RULES.md`, plus a fuzz test that plays random legal games (2k per run, 20k before release) and asserts invariants (17 cards always, consistent winner, no deadlock, no leaked roles in any projection).

### Server (`apps/server`)

- Plain `node:http` + Socket.IO. One `GET /healthz`. No Express (no REST needed in v1).
- Rooms live **in memory** behind a `roomStore` interface. Swap for Redis only when running >1 instance.
- Identity: on join, server issues a random 128-bit `seatToken` per room seat; client keeps it in `localStorage` keyed by room code and sends it on reconnect. It's a capability for one seat in one room, not an account.
- Disconnect: in the lobby the seat is held for 90 s, then freed. In a game the seat is kept for good (the game simply waits, the UI shows "waiting for X"), and after 90 s host passes to a connected player so someone can always end the game. A second tab with the same seat token takes over and the old tab is told why.
- Rooms are deleted once nobody has been connected for 10 min. A quiet room with people in it never expires. Codes: 4 letters, no I or O.
- Hardening: zod on every inbound payload, per-socket rate limit, CORS allowlist, max 10 seats, max name length 16, no user HTML.
- Run TS directly with Node 24 type stripping (`node --env-file=.env --watch src/index.ts`). No build step.

### Client (`apps/web`)

- Next.js 16 App Router, React 19, Tailwind v4, TypeScript strict.
- `socket.io-client` + **Zustand** store holding the latest `PlayerView`. No TanStack Query in v1 (state is pushed, not fetched).
- **CSS only** for motion: transitions, keyframes, card flips, `@starting-style` entrances and the stage camera. No animation library: swipe, hold and tilt are pointer events, flips are `@starting-style`.
- Static, server-rendered: `/`, `/how-to-play`. Client-heavy: `/r/[code]` (lobby + game).
- Lobby QR code: `uqr` (zero dependencies, MIT). No platform API makes QR codes; its `encode()` returns a module matrix we render as React SVG, so no `dangerouslySetInnerHTML`.
- Hosting: web on Vercel Hobby (free, non-commercial). Server on Render free via `render.yaml` (Fly.io dropped its free tier). Render sleeps after 15 idle minutes, so the first room of a session waits a 30 to 60 s cold start; live games keep it awake (WebSocket traffic) and empty rooms expire after 10 min anyway, so sleeping loses nothing. Upgrade path if cold starts hurt: Oracle Always Free VM behind Caddy. Cost: $0. Steps in `README.md`.

## 4. Protocol (v1 events)

Client → server (all with ack):

| Event         | Payload                                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `room:create` | `{ name, avatar }` → `{ code, seatToken }`                                                                                                                          |
| `room:join`   | `{ code, name, avatar, seatToken? }` → `{ seatToken }`                                                                                                              |
| `room:leave`  | `{}`                                                                                                                                                                |
| `lobby:kick`  | `{ playerId }` (host)                                                                                                                                               |
| `game:start`  | `{}` (host, 5–10 players)                                                                                                                                           |
| `game:action` | an engine action minus `actorId`: `nominate`, `vote`, `discard`, `proposeVeto`, `respondVeto`, `usePower`, `claim`. The server adds the sender's seat as `actorId`. |
| `game:end`    | `{}` (host)                                                                                                                                                         |

Server → client: `room:view` (`PlayerView` snapshot), `room:closed` (`{ reason }`).

## 5. UX and visual direction

### Concept: "The Assembly"

A 1930s Art Deco parliament chamber, drawn in CSS 3D. Black lacquer and obsidian, marble floors, gold foil, velvet benches and a jade speaker's lamp on the rostrum. Players sit on benches in a horseshoe seen in perspective; brass split-flap boards carry the room code, the tracks and the big headlines. Players are original character silhouettes. Two faction colors carry the whole game: lapis for Liberals, oxblood for Fascists.

The revamp lands screen by screen (landing, lobby, then the game). Screens not yet revamped keep their Poster Noir pieces (kraft card backs, stamps) until their step; they share the retuned tokens, so the app stays coherent in between.

- Colors (OKLCH tokens, names kept): ink (cool obsidian), paper (marble ivory), Liberal lapis with a deep print lapis, Fascist oxblood with a deep print oxblood, Hitler accent, `brass` as gold foil for the one interactive accent, `marble` for floors, `jade` for the speaker's lamp. `wood` and `kraft` stay until the stage is rebuilt.
- 3D is CSS only: one perspective scene, a floor plane tilted with `rotateX`, lighting baked into gradients, nothing that loops. Static once the entrance plays, so idle pages cost no battery. No WebGL.
- Factions are never color-only: Liberal = dove + stripe pattern, Fascist = lizard + dot pattern, Hitler = lizard with a small crown. Original marks, no real symbols. Works for colorblind players.
- Type: `Bodoni Moda` (headlines, the wordmark) + `Big Shoulders` (buttons, cards, numerals, split-flap characters) + `Geist` (UI text) via `next/font`.
- Motion: physical. Cards flip, slide, and stack with spring physics. Big moments (enactment, execution, win) get a 1-2 s staged sequence; everything else under 250 ms. All of it respects `prefers-reduced-motion`.
- Haptics via `navigator.vibrate` where supported (Android). Optional sound, off by default, behind one Sound button in the landing, lobby and game headers: effects in the game, and a looping theme on the landing and lobby that fades out when the game starts (loaded only once sound is on). The track is the official Secret Hitler trailer music, credited in the footer and How to play; its licence is unconfirmed, so permission from Goat, Wolf & Cabbage is pending and the track is replaced if they decline.

### Layout: one full-screen stage

```
┌──────────────────────────────┐
│                        (☰)   │  the menu (room code, invite, sound, rules, end
│L│ rostrum: lamp·deck·bin │F│ │  game) floats top-right; the Liberal track is a
│▣│ tracker ○○●            │▣│ │  rail pinned to the left edge, the Fascist track
│▢│ bench  bench   bench   │▣│ │  to the right, filling top to bottom (tap: the
│▢│ ┌ close-up: your cards┐│▢│ │  boards sheet); the room sits between them;
│ ░ PICK YOUR CHANCELLOR      ░│  your move rises from the bottom edge; caption,
│ ░ [ Nominate Alex ] · log   ░│  commit and log float on a fade, not a bar
└──────────────────────────────┘
```

No letterbox bars and no top bar: the chessboard floor fills the screen to every edge at every zoom (it extends past the room, under the top controls, the rails and the caption), the top controls float on it, and the only fixed chrome is the two policy rails, the menu button and the caption fade. The policy rails are pinned to the screen's side edges and centred vertically between the top controls and the caption, outside the camera, so the score is always in view: the Liberal rail on the left (5 lapis slots), the Fascist rail on the right (6 oxblood slots with their power icons and the veto mark), each filling from the top down to a crowned win slot at the bottom (so the filled slots stay in view when a close-up rises over the rails' lower end), with its count at the top. A newly enacted policy stamps into its slot once, when it lands on screen. Tapping either rail opens the boards sheet. The room sits between the rails: the rostrum at the far end with the jade lamp, the deck (a stack of lacquer backs whose height follows its count) and the discard tray, the election tracker three lamps on the rostrum front (tap: the boards sheet). Players sit at their benches (chair, hands on the desk) and their desk shows what they are doing: a brass President or Chancellor sign, a raised ballot while the table votes, the dispatch box, the dossier; your desk holds your sealed role envelope (tap: your role). Tapping another player's seat, when you are not picking, opens their public record (offices, votes, claims). Performance budget: the floor is one gradient layer, no backdrop blur, no animated filters or shadows, layers isolated with `contain`, benches re-render only when their own facts change, nothing loops.

The game is the lobby's chamber, in session: the same room, so starting a game changes nothing about where anyone sits. The benches are the seats (character, desk with a vote lamp on its rim, brass plaque; the bench is the tap target), you on the front bench, the others round the horseshoe in turn order, the rostrum at the far end. The chamber is drawn flat in the stage's own coordinates (stage percents), with depth baked into gradients and bench scale, so the camera, the seats and every travelling object share one coordinate system. The camera is derived from the view (`view.log` and `view.phase`): it moves on your turn and at big moments, cuts otherwise, and drifts slowly toward whoever the table is waiting on; it never frames you or the acting player out of the stage. Desktop uses the same stage, wider, with the caption and commit floating along the bottom.

### Key moments

1. **Landing: take your seat.** A small chamber in perspective with your lit seat at the front, a neighbour on each side and four benches up each arm of the horseshoe, evenly spaced, so 11 seats show and none stands empty. Your gold nameplate shows the name you type and the character you pick sits in your seat (a spare character takes their bench). A Host a game / Join a game switch picks the one action: Create room, or Join room with a 4-letter code typed into split-flap tiles. Phones: the chamber on top, the form below, the action in a sticky bottom bar. Desktop (64rem+): a full-height split, the chamber and the wordmark on the left, the form in a gold-framed panel on the right, no page scroll.
2. **Lobby: the chamber fills.** The landing's chamber, seated from the room: you in the lit front seat, and each player who joins sits down on the next bench as its lamp turns on. Nine benches, so ten seats in all; empty ones stay dark, so the room shows how many are missing. Each seated bench carries a brass-lettered lacquer plaque set into its desk front, under the vote lamp on the rim; on phones its letters stop shrinking at a readable size and it may overhang the desk. The room code sits on brass split-flap tiles above it. The speaker's jade lamp on the rostrum stays dark until the room has 5 players, then lights once: the house has quorum. Around it: the summons (Invite via Web Share API with clipboard fallback, Copy link, and a brass-framed QR), the roll call (a five-by-two grid of dossier portraits: yours first with a brass rim, then join order; the host's photo carries a brass Host band, an away player's photo fades with a disconnected mark, and the host can kick from a photo's corner; empty seats lie face down as a lacquer card back (brass rays, an inner rule and a diamond seal, the panel in miniature) and flip over to the portrait when someone takes them, so the grid always shows all ten), and a quorum of ten desk lamps that light as players arrive, marked after the fifth and labelled "5 to start" with the head count beside it (Need 2 more, then 5 players in); Start when 5+. Arriving from the landing (create or join) is one continuous shot: the chamber glides from the landing's spot to the lobby's (a shared-element view transition), the wordmark rises away as the code board drops in, and the form panel slides out as the lobby panel slides in; leaving plays it in reverse. While the socket connects, the lobby is already on screen with your seat, so there is no separate connecting screen. Phones: code, invite row (QR in a dialog), chamber, list, with Start in a sticky bottom bar. Desktop (64rem+): one stage, no columns and no page scroll. The chamber fills the screen and its benches are the roll call: each seated bench carries a tag with the host's brass Host band, an away mark and the host's kick button, read out as the players list, so the dossier grid isn't shown. The code board hangs top-left and the brass-framed QR with the link and Invite top-right, flanking the rostrum. A bottom bar like the game's holds the quorum lamps on the left and Start (or who you're waiting on) on the right.
3. **Role reveal**: sealed envelope with a wax seal. **Press and hold** to see your role and teammates; releases to hide. Same peek-guard on every private screen so people next to you can't read it.
4. **Nominate**: the President taps a bench (a ghost Chancellor placard springs to it), then holds the button to nominate; ineligible benches are dimmed with the reason on long-press. The President and Chancellor placards sit at their benches; the President's passes bench to bench round the horseshoe.
5. **Vote**: two ballots (Ja! and Nein, lacquer and brass) rise from the bottom edge. Tap one, hold to vote, or swipe it up. While votes come in, a bench shows only that its player has voted, never how. When all are in, the house divides: every bench's vote lamp lights at the same instant, with Ja! or Nein on the desk, and the caption reads the count.
6. **Legislative**: a sealed red dispatch box travels from the deck to the President, then to the Chancellor; the hand is the box opened in your tray. Cards stay face down; hold a card to tilt it up and look, tap to pick, hold the button to commit. Swipe up is the shortcut. Veto button appears when unlocked.
7. **Enactment**: the Assembly Register, a one-line front page: the masthead, then the headline ticking in on split-flap letters and naming the government ("Lin and Max enact a Fascist policy"), and both tracks. Skippable; reduced motion shows it complete.
8. **Powers**: investigate shows a party card in a dossier under the peek guard; peek fans 3 cards; execution has a dramatic confirm (hold to confirm, 1.5 s), then the bench's lamp goes out and it stays draped for the rest of the game.
9. **Claims**: one-tap chips after each session, posted to the log. If an officer's claim is still open when their next turn starts, the move comes first in the tray and the chips sit after it.
10. **Game over**: winner banner, house lights up, all roles turn face up on the benches, then a film-strip replay: one frame per round (government, vote, policy, power, claims), ending on the cast with every role. Swipe or step through it.

### Accessibility

Semantic HTML, full keyboard play, 44 px minimum targets, `aria-live` announcements for phase changes ("Sam nominated Alex. Vote now."), visible focus, reduced motion, text contrast AA on all tokens.

## 6. Milestones

| #   | Deliverable                                                                                                                  | Done when                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 0   | Monorepo scaffold: move Next app to `apps/web`, add `apps/server`, `packages/core`, shared tsconfig, lint, prettier, scripts | `npm run dev` runs web + server; `npm run check` passes       |
| 1   | Engine complete + tests                                                                                                      | All `GAME_RULES.md` rules covered; 10k-game fuzz passes       |
| 2   | Protocol + server: rooms, lobby, reconnect, projections, rate limit                                                          | Integration test plays a full 5-player game over real sockets |
| 3   | Design system: tokens, fonts, Button, Card, Sheet, PeekGuard, Avatar, Dialog                                                 | Storybook-free: a `/dev/ui` page lists them (dev only)        |
| 4   | Game screens end to end on mobile                                                                                            | 5 phones can play a full game                                 |
| 5   | Polish: animations, haptics, sounds, claims, log, replay, tutorial                                                           | Lighthouse mobile ≥ 95 perf/a11y                              |
| 6   | Deploy web + server, attribution, error pages                                                                                | Public URL, $0/month                                          |

## 7. Root scripts (milestone 0)

`dev` (web + server in parallel), `check` (typecheck + lint + test across workspaces), `test` (`node --test` in core and server), `format` (prettier).
