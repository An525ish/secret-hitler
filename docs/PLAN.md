# Plan: Secret Hitler (web)

Mobile-first, realtime, browser-only. No install, no account. Open a link, pick a name, play.

## 1. Product scope

### v1 (ship this)

- Create a room, share a link or 4-letter code, 5 to 10 players.
- Full official rules (`docs/GAME_RULES.md`), server-authoritative.
- Reconnect after refresh, lock screen, or network drop.
- Structured **claims**: after a session, President and Chancellor tap what they say they saw ("3 Fascist", "2F 1L"...). Claims show in the game log. Replaces free-text chat.
- **Game log + end-of-game replay**: every government, vote, claim, power, then all roles revealed.
- Optional **voice call link**: the host can add a Google Meet link in the lobby (`meet.new` opens a fresh one, the host pastes it back) and everyone sees "Join the call". No Google API, no accounts. A bad link never blocks the room.
- How-to-play page and a 60-second interactive tutorial overlay on first game.
- **Admin panel** for whoever runs the server, at `/admin`, behind `ADMIN_TOKEN`: players online and rooms right now, 24-hour and 7-day charts, how games ended, every open room with its players, and closing a room. Operator tooling, not a player feature; never linked from the game. See [D30](decisions.md#d30-an-admin-panel-with-no-database).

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

The deep version of this section, with the reasons and alternatives behind each choice, is in `docs/architecture/` and `docs/decisions.md` (start at `docs/README.md`).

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
  .github/workflows/ci.yml     typecheck, lint, unit tests, prettier, then Playwright, on every push and PR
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

- Server pushes a **full `RoomView` snapshot** (lobby seats, plus the `PlayerView` under `game`) on every change, with a monotonically increasing `version`. Animations read new entries in the view's public log. No diffs, no client-side game logic, no desync class of bugs. Views are small: about 5 KB on average, up to about 11 KB late in a long 10-player game.
- Every intent uses a Socket.IO **ack** returning `{ ok: true, data } | { ok: false, code }`.

### Engine (`packages/core/src/engine`)

- `GameState` holds the players, board, log and history, and a `turn` that is a discriminated union on `phase`: `nominating | voting | legislativePresident | legislativeChancellor | vetoPending | executive | gameOver`. The lobby is not a game phase; it's a room with `game: null`.
- `legalActions(state, playerId)` enumerates every legal move. It is the single source of legality for `apply`, the UI hints in `project`, and the fuzz test.
- `apply(state, action, rng): GameState` is the only mutation entry. Throws typed `EngineError` on illegal actions (`notYourTurn`, `invalidTarget`, `gameOver`; `createGame` throws `invalidPlayers`). The public log in state doubles as the event stream for animations.
- `project(state, viewerId): PlayerView` is the only way state leaves the server.
- `createRng()` uses Web Crypto (`getRandomValues`, no modulo bias), so it runs in Node and browsers; tests pass `createSeededRng(seed)`.
- Tests: `node:test`. Unit tests per rule in `GAME_RULES.md`, plus a fuzz test that plays random legal games (2k per run, 20k before release) and asserts invariants (17 cards always, consistent winner, no deadlock, no leaked roles in any projection).

### Server (`apps/server`)

- Plain `node:http` + Socket.IO. `GET /healthz`, plus four admin routes under `/admin/` (§ 4) when `ADMIN_TOKEN` is set. No Express: five routes don't need a router.
- Rooms live **in memory** behind a `roomStore` interface. Past one instance we scale by room affinity (each room lives on one server), not a shared Redis store. See `docs/scaling.md`.
- Identity: a random 128-bit `seatToken` per room seat. The host's comes from the server on `room:create`; a joiner's browser makes its own (`crypto.getRandomValues`) and saves it in `localStorage` keyed by room code **before** its first `room:join`, then sends it on every join. The server gives a new seat that token, and the same token always lands in the same seat, so a join whose ack was lost (network drop, locked phone, remount) is simply retried and never collides with its own seat on the name. It's a capability for one seat in one room, not an account.
- Reliability: transient join failures (`timeout`, `rateLimited`, `serverBusy`, `internal`) retry with backoff before any error shows. Game moves wait (up to 15 s) for the seat to be back after a drop instead of failing. Coming back online or to a visible tab reconnects at once.
- Disconnect: in the lobby the seat is held for 90 s, then freed. In a game the seat is kept for good (the game simply waits, the UI shows "waiting for X"), and after 90 s host passes to a connected player so someone can always end the game. A second tab with the same seat token takes over and the old tab is told why.
- Rooms are deleted once nobody has been connected for 10 min. A quiet room with people in it never expires. Codes: 4 letters, no I or O.
- Hardening: zod on every inbound payload, rate limit per socket and per IP (create, join, peek), origin allowlist on every connection (WebSocket too), one seat per connection, max 10 seats, max name length 16, no user HTML.
- Run TS directly with Node 24 type stripping (`node --env-file-if-exists=.env --watch src/index.ts`). No build step.

### Client (`apps/web`)

- Next.js 16 App Router, React 19, Tailwind v4, TypeScript strict.
- `socket.io-client` + **Zustand** store holding the latest `RoomView`. No TanStack Query in v1 (state is pushed, not fetched).
- **CSS only** for motion: transitions, keyframes, card flips, `@starting-style` entrances and the stage camera. No animation library: swipe, hold and tilt are pointer events, flips are `@starting-style`.
- Static, server-rendered: `/`, `/how-to-play`. Client-heavy: `/r/[code]` (lobby + game).
- Lobby QR code: `uqr` (zero dependencies, MIT). No platform API makes QR codes; its `encode()` returns a module matrix we render as React SVG, so no `dangerouslySetInnerHTML`.
- Hosting: web on Vercel Hobby (free, non-commercial). Game server on an Oracle Always Free VM behind Caddy, run by systemd (always on, $0). A room nobody is connected to expires after 10 min; a room that empties closes at once. SEO on the web app (meta, OG, JSON-LD, sitemap, robots, llms.txt). Steps in `README.md`.

## 4. Protocol (v1 events)

Client → server (all with ack):

| Event          | Payload                                                                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `room:create`  | `{ name, avatar }` → `{ code, playerId, seatToken, avatar }`                                                                                                                                         |
| `room:join`    | `{ code, name, avatar, seatToken? }` → `{ code, playerId, seatToken, avatar }`. A character another seat holds is swapped for the first free one; a returning seat keeps its own.                    |
| `room:peek`    | `{ code }` → `{ code, playing, seats: { name, avatar, host }[] }`. Public lobby roster for the join screen before you sit: who's in, who hosts, whether a game is running. No tokens or secrets.     |
| `room:leave`   | `{}`                                                                                                                                                                                                 |
| `lobby:avatar` | `{ avatar }`: change your character in the lobby. One another seat holds is refused with `avatarTaken`.                                                                                              |
| `lobby:call`   | `{ url }` (host): the room's voice call link, a `https://meet.google.com/abc-defg-hij` URL, or `null` to remove it. Shown to everyone as `callUrl` on the room view. A bad link is `invalidPayload`. |
| `lobby:kick`   | `{ playerId }` (host)                                                                                                                                                                                |
| `game:start`   | `{}` (host, 5–10 players)                                                                                                                                                                            |
| `game:action`  | an engine action minus `actorId`: `nominate`, `vote`, `discard`, `proposeVeto`, `respondVeto`, `usePower`, `claim`. The server adds the sender's seat as `actorId`.                                  |
| `game:end`     | `{}` (host)                                                                                                                                                                                          |

Server → client: `room:view` (`RoomView` snapshot, game under `game`), `room:closed` (`{ reason }`: `kicked`, `openedElsewhere`, `serverRestart`, `closedByAdmin`).

Admin HTTP (only when `ADMIN_TOKEN` is set; otherwise 404). Every request carries `Authorization: Bearer <ADMIN_TOKEN>`; only `WEB_ORIGIN` may call them from a browser. Response types live in `packages/core/src/protocol/admin.ts`.

| Route                           | Returns                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `GET /admin/overview`           | Live counts (sockets, seated, connected, rooms, games), the last 24 hours' totals, memory, load |
| `GET /admin/history?range=24h`  | Chart points (`24h` or `7d`), peak or total per bucket, and how games ended in that range       |
| `GET /admin/rooms`              | Every open room: code, phase, policies, players (name, character, connected, host), age, idle   |
| `POST /admin/rooms/:code/close` | Closes the room; everyone in it gets `room:closed` with `closedByAdmin`                         |

There are 12 characters (`AVATAR_COUNT`), more than the 10 seats, so a free one always exists.

## 5. UX and visual direction

### Concept: "The Assembly"

A 1930s Art Deco parliament chamber, drawn in CSS 3D. Black lacquer and obsidian, marble floors, gold foil, velvet benches and a jade speaker's lamp on the rostrum. Players sit on benches in a horseshoe seen in perspective; brass split-flap boards carry the room code and the track counts; big headlines are set still in tall Big Shoulders capitals. Players are original character silhouettes. Two faction colors carry the whole game: lapis for Liberals, oxblood for Fascists.

The revamp lands screen by screen (landing, lobby, then the game). Screens not yet revamped keep their Poster Noir pieces (kraft card backs, stamps) until their step; they share the retuned tokens, so the app stays coherent in between.

- Colors (OKLCH tokens, names kept): ink (cool obsidian), paper (marble ivory), Liberal lapis with a deep print lapis, Fascist oxblood with a deep print oxblood, Hitler accent, `brass` as gold foil for the one interactive accent, `marble` for floors, `jade` for the speaker's lamp. `wood` and `kraft` stay until the stage is rebuilt.
- 3D is CSS only: one perspective scene, a floor plane tilted with `rotateX`, lighting baked into gradients, nothing that loops. Static once the entrance plays, so idle pages cost no battery. No WebGL.
- Factions are never color-only: Liberal = dove + stripe pattern, Fascist = lizard + dot pattern, Hitler = lizard with a small crown. Original marks, no real symbols. Works for colorblind players.
- Type: `Big Shoulders` (the wordmark, headlines and names in tracked capitals, buttons, cards, numerals, split-flap characters) + `Geist` (UI text, and semibold for sentence lines such as "Zoe must investigate a player") via `next/font`.
- Motion: physical. Cards flip, slide, and stack with spring physics. Big moments (enactment, execution, win) get a 1-2 s staged sequence; everything else under 250 ms. All of it respects `prefers-reduced-motion`.
- Haptics via `navigator.vibrate` where supported (Android). Optional sound, off by default, behind one Sound button in the landing, lobby and game headers: effects in the game, and a looping theme on the landing and lobby that fades out when the game starts (loaded only once sound is on). The track is the official Secret Hitler trailer music, credited in the footer and How to play; its licence is unconfirmed, so permission from Goat, Wolf & Cabbage is pending and the track is replaced if they decline.

### Layout: one full-screen stage

```
┌──────────────────────────────┐
│   ⟨ PICK YOUR CHANCELLOR ⟩(☰)│  the turn banner floats top-centre; the menu (room
│L│ rostrum: lamp·deck·bin │F│ │  code, invite, sound, rules, end game) top-right; the Liberal track is a
│▣│ tracker ○○●            │▣│ │  rail pinned to the left edge, the Fascist track
│▢│ bench  bench   bench   │▣│ │  to the right, filling top to bottom (tap: the
│▢│ ┌ close-up: your cards┐│▢│ │  boards sheet); the room sits between them;
│ ░ [ Hold: Nominate Alex ] (▤)│  your move rises from the bottom edge; the commit
│ ░                         3 ░│  floats on a fade, not a bar; the log medallion
└──────────────────────────────┘  (unread count) sits under the Fascist rail
```

No letterbox bars and no top bar: the chessboard floor fills the screen to every edge at every zoom (it extends past the room, under the top controls, the rails and the caption), the top controls float on it, and the only fixed chrome is the two policy rails, the turn banner, the menu button, the log button and the caption fade. The turn banner is a brass-edged lacquer ribbon at the top centre carrying the headline ("Pick your Chancellor", "Waiting on Ben to pick a Chancellor"); it swaps when the headline changes and is louder on your turn. The caption fade keeps only the one hold-to-commit button (or the dead or guest line). The menu and the log are engraved brass medallions in the rails' insignia set. The menu medallion sits top-right and opens a lacquer sheet with the tray's stepped crown and a "Menu" plate (dropping from the button from 40rem, a bottom sheet on phones): the room code engraved on a brass plaque with Invite beside it, a Sound switch, How to play, the host's End game (a grave hold behind a confirm) and Back to the game. The log medallion sits in the caption's right corner, under the Fascist rail's column, so no rail, banner, menu or phone tray ever covers it; it counts the entries that arrived while it was closed ("Game log, 3 new") and opens the game log panel from the right edge (beside the Fascist rail from 40rem, a full-height sheet up to 88% wide on phones): the same lacquer and crown with a "Game log" plate, the entries grouped by round as telegram slips, newest at the bottom and in view on open, and an empty state until the first nomination ("Nothing on record yet. Ada, the first President, picks a Chancellor."). New entries are still read out while it is closed. A claim reads as a claim slip, not a sentence: the claimer's name and office with the claimed hand as mini policy faces (Liberals first), in the log panel. The policy rails are pinned to the screen's side edges and centred vertically between the top controls and the caption, outside the camera, so the score is always in view: the Liberal rail on the left (5 lapis slots), the Fascist rail on the right (6 oxblood slots with their power icons and the veto mark), each filling from the top down to a crowned win slot at the bottom (so the filled slots stay in view when a close-up rises over the rails' lower end), with its count at the top. A newly enacted policy stamps into its slot once, when it lands on screen. Tapping either rail opens the boards sheet. The floor is one neutral chessboard in two tones of the room's cool obsidian ink, a marble grey and a near black, with only a faint brass pool of lamplight near the rostrum; no faction colour tints the room's floor or background (lapis and oxblood belong to the rails, cards and roles). The room sits between the rails: the rostrum at the far end with the jade lamp, the deck (a stack of lacquer backs whose height follows its count) and the discard pile (the discards lying loose on the desk as lacquer backs, no tray), each counted on an engraved brass plaque on the rostrum front (the number large, "Deck" or "Discard" engraved under it; the number ticks in only when it changes on screen), the election tracker three lamps on the rostrum front (tap: the boards sheet). Players sit at their benches (chair, hands on the desk) and their desk shows what they are doing: a brass President or Chancellor sign, a raised ballot while the table votes, the dispatch box, the dossier; your desk holds your sealed role envelope (tap: your role). Tapping another player's seat, when you are not picking, opens their public record (offices, votes, claims): a dossier whose left column is their portrait medallion, their name on an engraved brass nameplate, the office sign and stamps on file, then three engraved totals (Elected, Enacted, Voted) in one lacquer well. Each count reads number first: a big numeral in brass foil, a brass hairline with a small diamond, then its tag (the office sign, a policy face with its word, or the ballot), the numerals lined up in one column. Each count has one visible label and is spoken as one sentence ("Voted Nein once"); zeros sit dimmed, never blank. The rounds run beside it, newest first (stacked under it on phones). There is no visible Close: a tap outside the sheet or Escape closes it, and a keyboard finds a Close chip that shows only while focused. On every screen a turn tray is only as tall as its move: the title plate, its line, the headroom its card or ballot needs to rise without covering that line, and the move itself; the room keeps the rest. Phones (under 40rem) show one thing at a time so nothing crowds: a tray holds one move (open claims never share a tray with a vote or a hand there; they wait for the next tray-free turn, such as nominating, a power pick or waiting, or get their own tray), the turn banner carries who the vote is for so the tray doesn't repeat it, the caption shows the hold button only when there is something to commit (otherwise nothing, no hint pill), and a tray's title plate and content never overlap. Performance budget: the floor is one gradient layer, no backdrop blur, no animated filters or shadows, layers isolated with `contain`, benches re-render only when their own facts change, nothing loops.

The game is the lobby's chamber, in session: the same room, so starting a game changes nothing about where anyone sits. The benches are the seats (character, desk with a vote lamp on its rim, brass plaque; the bench is the tap target), you on the front bench, the others round the horseshoe in turn order, the rostrum at the far end as the head of the same table: it stands on the ring's far point, the carpet's two ends run into its desk's sides, it is about two benches wide (smaller on big landscape screens, full size on phones and in portrait so its counts stay readable), the camera keeps it whole as drawn, and each arm's last bench flanks it about a bench's gap away along the same curve at every player count, so no bare floor opens before it. The two arms mirror each other about the centre line (you at the bottom, the rostrum at the top): the benches next to you and the ones flanking the rostrum are equally far from each on both sides, and with an even count of others every bench has a twin. With an odd count the left arm takes the extra bench. The chamber is drawn flat in the stage's own coordinates (stage percents), with depth baked into gradients and bench scale, so the camera, the seats and every travelling object share one coordinate system. The camera is derived from the view (`view.log` and `view.phase`): it moves on your turn and at big moments, cuts otherwise, and drifts slowly toward whoever the table is waiting on; it never frames you or the acting player out of the stage. Desktop uses the same stage, wider, with the caption and commit floating along the bottom.

### Key moments

1. **Landing: take your seat.** A small chamber in perspective, on the game's neutral chessboard, with your lit seat at the front, a neighbour on each side and four benches up each arm of the horseshoe, evenly spaced, so 11 seats show and none stands empty. Your gold nameplate shows the name you type and the character you pick sits in your seat (a spare character takes their bench). Characters are unique in a room: two players never share one. The picker shows characters already taken in the room as taken, with the owner's name; if you join with a taken character the server gives you the first free one and the lobby says so, and picking a taken one in the lobby is refused with "Ben has that character. Pick another." A Host a game / Join a game switch picks the one action: Create room, or Join room with a 4-letter code typed into split-flap tiles. Phones: the chamber on top, the form below, the action in a sticky bottom bar. Desktop (64rem+): a full-height split, the chamber and the wordmark on the left, the form in a gold-framed panel on the right, no page scroll.
2. **Lobby: the chamber fills.** The landing's chamber, seated from the room: you in the lit front seat, and each player who joins sits down on the next bench as its lamp turns on. Nine benches, so ten seats in all; empty ones stay dark, so the room shows how many are missing. Each seated bench carries a brass-lettered lacquer plaque set into its desk front, under the vote lamp on the rim; on phones its letters stop shrinking at a readable size and it may overhang the desk. The room code sits on brass split-flap tiles above it. The speaker's jade lamp on the rostrum stays dark until the room has 5 players, then lights once: the house has quorum. Around it: the summons (Invite via Web Share API with clipboard fallback, Copy link, and a brass-framed QR), the roll call (a five-by-two grid of dossier portraits: yours first with a brass rim, then join order; the host's photo carries a brass Host band, an away player's photo fades with a disconnected mark, and the host can kick from a photo's corner; empty seats lie face down as a lacquer card back (brass rays, an inner rule and a diamond seal, the panel in miniature) and flip over to the portrait when someone takes them, so the grid always shows all ten), and a quorum of ten desk lamps that light as players arrive, marked after the fifth and labelled "5 to start" with the head count beside it (Need 2 more, then 5 players in); Start when 5+. Arriving from the landing (create or join) is one continuous shot: the chamber glides from the landing's spot to the lobby's (a shared-element view transition), the wordmark rises away as the code board drops in, and the form panel slides out as the lobby panel slides in; leaving plays it in reverse. While the socket connects, the lobby is already on screen with your seat, so there is no separate connecting screen. Phones: code, invite row (QR in a dialog), chamber, list, with Start in a sticky bottom bar. Desktop (64rem+): one stage, no columns and no page scroll. The chamber fills the screen and its benches are the roll call: each seated bench carries a tag with the host's brass Host band, an away mark and the host's kick button, read out as the players list, so the dossier grid isn't shown. The code board hangs top-left and the brass-framed QR with the link and Invite top-right, flanking the rostrum. A bottom bar like the game's holds the quorum lamps on the left and Start (or who you're waiting on) on the right.
3. **Role reveal**: sealed envelope with a wax seal. **Press and hold** to see your role and teammates; releases to hide. Every private screen works the same way (hold to look, let go to hide) so people next to you can't read it.
4. **Nominate**: the President taps a bench (a ghost Chancellor placard springs to it), then holds the button to nominate; ineligible benches are dimmed with the reason on long-press. The President and Chancellor placards sit at their benches; the President's passes bench to bench round the horseshoe.
5. **Vote**: two ballot cards rise from the bottom edge and lie side by side on the tray, tilted back like the hand's policy cards: Ja! on cream ballot paper, Nein on charcoal, each a Big Shoulders word inside a fine stepped deco rule under a small brass crown, over a seal. Tap one and it tilts up toward you in a brass ring while the other stays down, dimmed; tap the other to swap. Hold to vote, or swipe the raised ballot up. A wide screen names the government on a line over them; on a phone, upright or on its side, the turn banner names it, and the tray is only as tall as a raised ballot. Under reduced motion the ballots lie flat and the picked one just shows lifted. While votes come in, a bench shows only that its player has voted, never how. When all are in, the house divides: every bench's vote lamp lights at the same instant, with Ja! or Nein on the desk, and the turn banner reads the count.
6. **Legislative**: a sealed red dispatch box travels from the deck to the President, then to the Chancellor; in your tray the hand is fanned straight on the lacquer, no box. Cards stay face down; hold a card to tilt it up and look, tap to pick, hold the button to commit. Swipe up is the shortcut. Veto button appears when unlocked.
7. **Enactment**: the Assembly Register, a proclamation from the rostrum on the close-up tray's black lacquer, its stepped brass crown carrying an engraved kicker ("Policy enacted", or "Forced by chaos" when the election tracker forced it). The policy card is set onto the panel in one move; a still headline in Big Shoulders capitals names the government ("Lin and Max pass a Fascist policy"; chaos reads "The people pass a Liberal policy"). Below it the policy's own track is a row of engraved wells, the new one stamping in once (the veto's wax seal presses onto the fifth Fascist well when it unlocks), then one line on a brass Insignia medallion for what happens next: the power and who must use it ("Ben must investigate a player"), "Chaos skips the power" when chaos fills a power slot, or the laurel and "Liberals win" / "Fascists win" on the last slot. Lapis and the dove, oxblood and the lizard, as accents only. No flipping or typed letters; skippable, and reduced motion shows it complete.
8. **Powers**: investigate shows a party card in a dossier, face down until held; peek fans 3 cards; execution has a dramatic confirm (hold to confirm, 1.5 s), then the bench's lamp goes out and it stays draped for the rest of the game.
9. **Claims**: after each session the President and the Chancellor answer "What did you see?" with one tap. Each choice is a brass-edged lacquer tile holding a small fan of mini policy faces (Liberals first) over its label ("2 Fascist, 1 Liberal"): four for the President, three for the Chancellor, one row on a phone. The tapped tile stamps "Claimed" while the others recede, and stays up a moment after the server takes it so the stamp is seen; the claim is posted to the log as a claim slip. If an officer's claim is still open when their next turn starts, the claim tiles sit beside the move, two by two, on a wide screen; on a phone, upright or on its side (a stage under 360 px tall), the move has the tray to itself and the claims rise once it is done; a nomination or a targeted power (investigate, special election, execution) is picked on the stage, so the claims tray stays up under it.
10. **Game over**: the win screen names the winner, the reason and both teams (the Fascists with Hitler first, then the Liberals) and stays until each player taps Continue. Then the house lights come up, every role goes up on a sign over its player's head (where the President's sign stands), the turn line moves to the top, and a film-strip replay rises: one frame per round (government, vote, policy, power, claims), ending on the cast with both teams. Swipe or step through it. The strip fits its tray on every screen: the tray takes as much height as it can without a bench or its role sign going under it (the whole box on a phone on its side, where the round buttons flank the strip), and a long round scrolls inside its frame. Anyone can lower the replay to its title row to see the whole table, and raise it again, by tapping its title.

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
