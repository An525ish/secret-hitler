# Web client design (`apps/web`)

How the phone and browser side works: what it holds, how it talks to the server, how the game screen is built, and why it's built that way. Read [overview.md](overview.md) first for the big picture, and [server.md](server.md) for the other end of the wire.

The rules that enforce this are `.cursor/rules/client-architecture.mdc`, `client-code-quality.mdc` and `ui-design.mdc`. The look and feel is `PLAN.md` § 5. The latest review, with open findings, is [reviews/2026-12-web.md](../reviews/2026-12-web.md).

---

## 1. The idea in one picture

```
 Browser tab
 ┌──────────────────────────────────────────────────────────────┐
 │  app/            routes: landing, how to play, room, errors  │
 │    │                                                         │
 │  features/       room · game · identity · tutorial           │
 │    │   room ──► useRoomConnection ──► roomStore (latest view)│
 │    │   game ◄── props (room view, game view)                 │
 │    │                                                         │
 │  shared/         ui kit · art · socket · hooks · styles      │
 │                    │                                         │
 └────────────────────┼─────────────────────────────────────────┘
                      │  one Socket.IO connection per tab
                      ▼
              game server (apps/server)
```

The client is a **viewer with buttons**. The server sends the whole redacted view of the room on every change; the client draws it. A tap sends an intent and waits for the ack. The client never decides what's legal and never holds a secret the server didn't send to this seat.

## 2. Words used in this doc

| Word       | Meaning                                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| View       | The `RoomView` the server sends: lobby seats plus, in a game, this player's `PlayerView` under `game`.     |
| Intent     | A request to the server ("vote Ja!"), sent with `request()`. Always answered with an ack.                  |
| Seat token | 32 random hex characters made in the browser and kept in `localStorage`. Proves a seat is yours.           |
| Stage      | The fixed-size room drawing (the chamber), scaled to fit the screen.                                       |
| Shot       | Where the camera points and how close: a target, a zoom, an optional slow drift. Worked out from the view. |
| Close-up   | The tray that rises for your move: your hand, your ballot, the peek, the dossier.                          |
| Moment     | A short full-screen beat for a big event: enactment, execution, a win. Queued, one at a time.              |
| Frame      | What sits on top of the stage and never moves with the camera: rails, turn banner, menu, log, caption.     |
| Hold       | Press and keep pressing. Used to commit a move (700 ms, execution 1500 ms) and to reveal a secret.         |

## 3. Folder map

```
apps/web/
  app/                       routes only: page.tsx files, layout, errors, SEO files
    page.tsx                 landing
    how-to-play/             rules page (static)
    r/[code]/                the room
    dev/ui/                  design gallery (404 in production)
    admin/                   operator panel (noindex, never linked)
    error.tsx, global-error.tsx, not-found.tsx
    opengraph-image.tsx, robots.ts, sitemap.ts, llms.txt
    globals.css              Tailwind import and every design token (@theme)
  features/
    room/                    landing actions, join form, lobby, the connection hook, roomStore
    game/                    the game screen: stage, camera, frame, close-ups, moments, log, record, replay
    identity/                name, character, sound, seat tokens (persisted store)
    tutorial/                how to play page and the first-game overlay
    admin/                   token gate, live counts, SVG charts, rooms list with hold-to-close
    design-gallery/          every component in every state, for design work (dev only)
  shared/
    components/ui/           Button, HoldButton, Dialog, Sheet, Toaster, Input, QrCode ...
    components/art/          original SVG art: chamber, characters, insignia, policy faces
    hooks/                   useIntent, usePeekHold, useReducedMotion, useSettled
    lib/                     socket, session gate, music, toast
    utils/                   small pure helpers: urls, error copy, haptics, sound, view transitions
    styles/                  one CSS file per surface (ballot, boards, chamber, hud ...)
    constants/               game and SEO constants
  test/
    unit/                    node:test, mirrors the source tree
    integration/             Playwright against a real server and a production build
    helpers/                 views built with the real engine, screen sizes, framing cases
```

About 16,200 lines of TypeScript and 3,400 lines of CSS in 208 files.

## 4. Layers, and the one thing each must not do

| Layer       | Job                                                        | Must not                                                         |
| ----------- | ---------------------------------------------------------- | ---------------------------------------------------------------- |
| `app/`      | Routes, metadata, layout, error pages.                     | Hold logic. A page imports a feature's entry and renders it.     |
| `features/` | Everything a player sees and does, one folder per area.    | Reach into another feature's files. Only through its `index.ts`. |
| `shared/`   | Things two or more features use.                           | Import from `features/` or `app/`.                               |
| `core`      | Rules, protocol types, view types (`@secret-hitler/core`). | Be bypassed: the client never re-implements a rule.              |

Imports only flow down: `app → features → shared → core`. Inside a feature: `components` use `hooks`, `hooks` use `stores` and `utils`, `utils` are pure.

**`game` doesn't import `room`.** The room passes the view down as props (`<Game room={view} game={view.game} />`). So the game screen can be rendered from any view, which is what the design gallery, the replay and the tests do.

**Why feature folders and not `components/`, `hooks/`, `stores/` at the top?** A change to voting touches one folder, not five. And the "only through `index.ts`" rule makes the coupling between areas visible in one file. See [D25](../decisions.md#d25-feature-folders-app--features--shared).

## 5. Routes and how they render

| Route          | Rendering                                        | Talks to the server?             |
| -------------- | ------------------------------------------------ | -------------------------------- |
| `/`            | Static shell, client islands                     | Only when you tap Create or Join |
| `/how-to-play` | Static                                           | No                               |
| `/r/[code]`    | Static shell, client room                        | Yes, one socket                  |
| `/dev/ui`      | Dev only, `notFound()` in prod                   | No                               |
| `/admin-panel` | Static shell, client panel; noindex, not linked  | Yes, HTTP polling with the token |
| Errors, 404    | `error.tsx`, `global-error.tsx`, `not-found.tsx` | No                               |

**The admin panel** (`/admin-panel`) ([D30](../decisions.md#d30-an-admin-panel-with-no-database)) asks for the server's `ADMIN_TOKEN` and keeps it in `sessionStorage`, so it goes when the tab closes. It polls `/admin/overview` and `/admin/rooms` every 10 s and `/admin/history` every 60 s, and stops while the tab is hidden. Charts are plain SVG drawn from pure functions in `features/admin/utils/chart.ts` (no chart library): lines for live counts with a gap wherever the server was down, bars for counters, and a tap or hover readout. Closing a room is a `HoldButton`, like every other step you can't undo. A rejected token sends you back to the token form.

`next.config.ts` turns on `cacheComponents` and `partialPrefetching`: pages are prerendered, and only the parts that need the browser hydrate. The room route's shell is static; the room itself is a client component that reads the code from the URL.

**The socket is created on first use, never at import** (`getSocket()`), so a static page never opens a connection. The landing doesn't even download it: it imports from `features/room/home.ts`, a second entry that leaves out `Room`, and Create loads `shared/lib/socket` with `await import()` on tap. `test/integration/bundle.spec.ts` reads the built pages and fails if socket.io creeps back into the landing. Once the form is up, the landing prefetches the room route in the background. That matters: if the room's code were still downloading when you tap Create, the room would mount behind a Suspense fallback and the chamber couldn't glide (`transitions.spec.ts` catches it).

**The room loads the game screen lazily.** `Game` and the game-over `Replay` come in through `next/dynamic`, so a lobby doesn't wait for the stage and camera code. The room starts fetching `Game` as soon as it mounts, so it's ready before the host taps Start.

**The landing-to-lobby glide** uses React 19's `<ViewTransition>` with Next's `transitionTypes`: the chamber drawing on the landing becomes the lobby's chamber. Browsers without view transitions just swap pages.

## 6. A room visit, start to finish

1. **Landing.** You pick a name and a character (stored in `identityStore`, persisted). Create sends `room:create` and goes to `/r/CODE`. Join checks the code with `room:peek` (who's in, which characters are taken) and goes to `/r/CODE`.
2. **Join gate.** `Room` waits for the identity store to load from `localStorage`, showing the room frame meanwhile (header, code tiles, an empty chamber, a screen-reader-only "Connecting" status), so the next screen replaces it without a jump. If you have a seat token for this code, or just confirmed your name for it, it connects. Otherwise it shows the join screen (a shared link lands here). It's laid out like the lobby: the code tiles, "Sam is hosting", and the chamber with everyone already seated (the host wears a brass Host band over their bench, here and in the lobby, at every size), your character at the front desk and your name plate following what you type. `room:peek` refreshes it every 4 seconds; a status line says how many are seated, and a running game or a full room disables Join before you try. The preview is kept in `roomStore`, so the lobby shows the same benches while your join is on its way instead of flashing empty ones.
3. **Connect.** `useRoomConnection(code)` is the only effect that touches the socket. It resets the room store, connects, and on every `connect` runs `join()`:
   - makes and saves the seat token for this code before the first try (`seatTokenFor`), so a retried join is the same join;
   - sends `room:join { code, name, avatar, seatToken }`;
   - on success saves `{ playerId, token }`, tells you if the server gave you a different character (someone already had yours), and opens the seat gate (`setSeated(true)`);
   - on `timeout`, `rateLimited`, `serverBusy` or `internal` (one list, `isTransientJoinError`), retries after 0.5, 1, 2 and 4 seconds, then shows the error with a Retry button;
   - on any other refusal (`roomNotFound`, `roomFull`, `nameTaken` ...) forgets the token, shows the error and stops.
4. **Views.** Every `room:view` goes to `roomStore.setView`, which keeps it only if its `version` is newer (`acceptView`). After a rejoin the store expects a fresh view and takes the next one whatever its version, because the server may have restarted its counter.
5. **Lobby or game.** `view.game` is null: the lobby. Otherwise: the game screen. The lobby stays mounted while connecting, so the view arriving doesn't flash.
6. **Drops.** On `disconnect` the seat gate closes and a "Connection lost. Reconnecting…" bar shows. Socket.IO reconnects with backoff; the hook also nudges a reconnect when the phone comes back online or the tab becomes visible, instead of waiting out the backoff. Each reconnect runs `join()` again with the same token. If there's still no connection after 10 seconds (first connect or a drop), the bar becomes "Can't reach the server. Check your connection." with **Try again**, while Socket.IO keeps retrying behind it.
7. **Closed.** `room:closed` (`kicked`, `openedElsewhere`, `serverRestart`, `closedByAdmin`) shows a room notice and stops reconnecting. "In another tab" offers "Play in this tab", which takes the seat back; a kick names the host ("Ada removed you.").

**Room notices** (`RoomNotice`, copy in `RoomNotices.tsx`) are every dead end in a room: a closed room, a refused join, a shared link to a room that's gone. They keep the join screen's frame (header, code tiles, chamber) with the chamber dimmed and set by `noticeChamber` to match what happened (a gone room stands empty, a full one has every bench taken, a kicked player's desk is empty while the others stay, a fixable refusal keeps you at your desk), and put the message on a lacquer `record-sheet` card whose `tray-title` plate is the page's `<h1>`. 8. **Leave.** The lobby's Leave goes home at once, even offline. It sends `room:leave` only if the socket is connected (`sendIfConnected`, which doesn't wait for the seat), so a queued leave can't fire later into the next room you join. If it never arrives, the server's grace timer frees the seat. Leaving, a kick and "Back home" all use `router.replace('/')`, so Back from home never lands in a room you left.

**Two tabs share one profile.** `identityStore` persists to `localStorage` and rehydrates when another tab writes it (the `storage` event). Without that, a stale tab saving a name change would write back its old seat list and erase the seat token this tab is playing with.

**Why rejoin on every connect instead of resuming a session?** A rejoin with the seat token is one idempotent path that covers a lost ack, a refresh, a new tab, a locked phone and a server restart. A separate "resume" protocol would be a second path to test. Server side: [server.md § 7](server.md#7-lifecycles).

## 7. What the client holds

| Where                                | What                                                                       | Lives                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `roomStore` (Zustand)                | The latest accepted view, the "expect fresh" flag, the closed reason.      | The tab                                                                             |
| `identityStore` (Zustand, persisted) | Name, character, sound on or off, tutorial seen, seat tokens by room code. | `localStorage` (`secret-hitler:identity`, version 2, migrated by `migrateIdentity`) |
| `socket.ts` module                   | The socket and the seat gate (is the seat confirmed right now?).           | The tab                                                                             |
| Component state                      | Open sheets, the held card, the moment queue, the camera's last shot.      | The component                                                                       |

Nothing else. No cache of past views, no client copy of the game state, no derived "what can I do" logic: `view.game.actions` says what this seat may do.

**Why Zustand?** The server pushes state; nothing is fetched, so a fetch cache has no job. Zustand is small, needs no provider, and components subscribe to narrow slices so a vote doesn't re-render the whole room. See [D14](../decisions.md#d14-zustand-for-client-state-no-tanstack-query).

**Seat tokens in `localStorage`, not cookies.** The token is only ever sent inside a join over the socket, never automatically with a request, so there's no CSRF surface. The cost: anyone with access to the browser profile can take the seat, which is the same trust as the phone itself. See [D7](../decisions.md#d7-a-seat-token-per-seat-no-accounts).

## 8. Sending a move

```
tap or hold ─► useIntent(event) ─► request(event, payload)
                                     │ connect if needed
                                     │ wait for the seat gate (up to 15 s), unless create/join/peek
                                     │ emitWithAck with an 8 s timeout
                                     ▼
                         { ok: true, data } or { ok: false, code }
```

- **Never optimistic.** The screen changes when the new view arrives, not when you tap. The server sends the view before the ack ([D21](../decisions.md#d21-the-new-view-goes-out-before-the-ack)), so by the time the button stops spinning the screen has moved on.
- **Never throws.** A lost ack or a seat that doesn't come back becomes `{ ok: false, code: 'timeout' }`. Callers show the error copy from `errorMessage()` as a toast: it says what to do next ("Slow down a little", "Room not found. Check the code.").
- **The seat gate** stops a move from going out on a fresh socket before the rejoin has finished. Without it, a vote right after a reconnect would hit the server with no seat and fail.

## 9. The game screen

`Game` composes four layers, back to front:

1. **Stage** (`components/stage/`). One fixed-size drawing of the chamber in stage coordinates: the floor, the rostrum with the deck, discard and election tracker, and the benches with each player at their desk. `useStageSize` scales it to the screen. Desk props show what each player is doing (President sign, raised ballot, dossier). Tapping a seat opens that player's public record, or picks them when you're choosing.
2. **Camera** (`utils/camera.ts`, `framing.ts`, `fitting.ts`, `hooks/useCamera.ts`). `shotFor(game, viewer, moment)` turns the view into a shot: who to frame, how close, whether to drift. `framing` and `fitting` make sure every framed seat and the close-up tray fit on every screen shape from 320 × 568 up, with nothing hidden under the rails. `useCamera` decides between a smooth move, a cut, or staying put, and applies it as one CSS `transform`.
3. **Frame** (`components/frame/`). Fixed chrome outside the camera: the Liberal and Fascist rails on the screen edges, the turn banner at the top ("Pick your Chancellor"), the menu and log medallions, and the caption with the one hold-to-commit button.
4. **Close-ups and moments.** `CloseUpHost` raises the tray for your move (hand, vote, peek, investigation, veto, game over). `MomentHost` plays queued moments (the Register for an enactment, execution, the win) one at a time over everything.

Around them: the game log (telegram slips by round, read out to screen readers), the boards sheet, the player record, the role sheet (a sealed envelope you hold to open), structured claims after a session, the first-game tutorial overlay, and the replay after the game ends (a film strip of every round, in a tray the player can lower to its title row; `Game` holds that state and `GameFrame` passes it to `coverFor`).

**Why one full-screen stage with a camera, not a scrolling page per phase?** Everyone at the table watches the same room, so the screen always shows where the action is, and a phone never needs scrolling mid-turn. The cost is the camera code (about 1,390 lines with framing and fitting), kept as pure functions with heavy tests. See [D26](../decisions.md#d26-one-full-screen-stage-with-a-css-camera).

**Why 2D art in stage coordinates and CSS transforms, not WebGL?** Seats stay real buttons a screen reader can reach, it runs on every phone's GPU without a library, and battery stays fine. See [D15](../decisions.md#d15-css-only-motion-css-3d-not-webgl).

## 10. Private information on a shared table

The server already strips what this seat may not see. The client adds the table-side rules, because phones lie face up and people lean over:

- **Mounted only while held.** Your role, your hand and the peek render through `usePeekHold`: the secret is in the DOM only while your finger is down. Release and it's gone, not hidden.
- **Every commit is a hold.** Picking a Chancellor, voting, discarding, enacting, using a power: hold the button for 700 ms (an execution for 1500 ms). A brush against the screen does nothing. Propose veto is a hold too. `HoldButton` and the veto key share one hook, `shared/hooks/useHold.ts`. The exceptions are taps that can be changed or that reveal nothing: picking a claim, and Done after a peek.
- **Nothing secret in copy.** Toasts, the turn banner and the `aria-live` log read from the same redacted view as the screen.
- **No secret in the URL, title or storage.** `localStorage` holds only profile and seat tokens.

**Why hold and not "tap, then confirm"?** A confirm dialog doubles every move and still gets tapped through. A hold is one gesture that's hard to do by accident, and a reveal-on-hold is something your neighbour can't trigger. See [D27](../decisions.md#d27-hold-to-reveal-hold-to-commit).

## 11. Look, motion and sound

- **Tokens** live only in `app/globals.css` under `@theme`: colours (the Assembly palette: lacquer, brass, lapis, oxblood, jade), fonts, radii, shadows. Components use token classes, never raw hex.
- **Styles** for the big surfaces live in `shared/styles/*.css`, one file per surface (ballot, boards, chamber, claims, dispatch, hud, record, register, role ...). Everything else is Tailwind classes. `ui-design.mdc` names every class and what it's for.
- **Art** is original SVG in `shared/components/art` (chamber, characters, insignia, policy faces). No real Nazi symbols, ever (license and taste).
- **Fonts** come through `next/font/google`: Big Shoulders for headlines, Geist for text, Special Elite for typed record lines. Self-hosted at build, no request to Google at runtime.
- **Motion** is CSS only: transitions, keyframes, `@starting-style`, view transitions. Only `transform` and `opacity` animate; no `backdrop-filter`, nothing loops. `prefers-reduced-motion` turns big moves into fades. See [D15](../decisions.md#d15-css-only-motion-css-3d-not-webgl).
- **Sound** is off until you turn it on (`identityStore.sound`). Short cues through `HTMLAudioElement`, and a music bed through Web Audio (`shared/lib/music.ts`) so it can fade.
- **Haptics** use the Vibration API where it exists (`shared/utils/haptics.ts`); iOS Safari has none, so it's silently skipped.

## 12. Accessibility

- Seats, cards and ballots are real `<button>`s with names ("Pick Alex as Chancellor"). The camera moves them; it never replaces them with pixels.
- Every sheet is a native modal `<dialog>`: focus moves in and back, Escape closes, the page behind is inert. Records have a visible Close only on keyboard focus. Only a tap on the real backdrop closes a sheet: the click point must be outside the dialog's box, so a tap in its padding does nothing.
- A full-screen moment (an enactment, an execution, the win) closes any open sheet first (`closeSheets()`), so nobody misses it behind the log. The tutorial is marked `persistent` and stays. Escape skips a moment only when no sheet is open. The win has no timer (`MOMENT_MS.win` is `null`): it lists both teams and waits for Continue.
- One `aria-live` region, in the game log, reads every line that came in with the last view (an enactment and a reshuffle arrive together). Moment posters don't announce; the log already does.
- Touch targets are at least 44 px. Layouts use `dvh` so mobile browser bars never hide the commit button. Text never truncates a name; long names wrap.
- Holds work by keyboard too (keep Space or Enter down).
- Target: Lighthouse mobile accessibility 95 or more.

## 13. Errors and odd states

| Situation                    | What the player sees                                                                                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Join refused                 | The reason in plain words ("Room not found. Check the code.") with Back, Retry or Change name as fits.                                                                                                                                   |
| Connection lost              | A bar: "Connection lost. Reconnecting…". Moves wait for the seat.                                                                                                                                                                        |
| Server unreachable           | After 10 s: "Can't reach the server. Check your connection." with Try again. Retries keep running behind it.                                                                                                                             |
| Kicked / other tab / restart | A closed screen with what happened and what to do.                                                                                                                                                                                       |
| A move fails                 | A toast with what to do next.                                                                                                                                                                                                            |
| A render crashes             | `error.tsx` ("Something broke. Try again. Your seat is saved, so you can rejoin the room."); `global-error.tsx` if the layout itself fails. Both use `ErrorScreen`, styled like the 404 (a brass "Error" kicker, the last word in foil). |
| Unknown route                | `not-found.tsx`.                                                                                                                                                                                                                         |

## 14. Security model

The client is untrusted by design: the server checks every intent, takes `actorId` from the seat, and sends only redacted views. So the client's job is narrow:

- **Don't make things worse.** No `dangerouslySetInnerHTML` anywhere, no third-party scripts, no analytics, no ads. Player names render as text.
- **Keep the seat token to itself.** It's sent only inside `room:join` over the socket, never in a URL.
- **Headers** (`next.config.ts`, on every route):
  - A Content-Security-Policy: everything from this site only, and the socket may connect only to the game server. That's the origin in `NEXT_PUBLIC_SERVER_URL`, or any host on port 4000 when it's unset (LAN dev).
  - `frame-ancestors 'none'` and `X-Frame-Options: DENY`, so no other site can frame the hold buttons.
  - `nosniff`, `strict-origin-when-cross-origin`, and a `Permissions-Policy` turning off camera, microphone, geolocation and payment.
  - No `x-powered-by`.
  - Inline scripts stay allowed: nonces would make every page dynamic and lose prerendering. That's acceptable because nothing renders raw HTML.
  - `test/integration/headers.spec.ts` checks the headers.
- **Origin.** The server refuses WebSocket upgrades from origins not in `ALLOWED_ORIGINS` ([server.md § 9](server.md#9-security-model)), so another site can't open a socket as your browser.

## 15. Performance

- **Budgets:** Lighthouse mobile 95 or more for performance and accessibility (`client-code-quality.mdc`). One gradient for the floor, layers isolated with `contain`, benches re-render only when their own facts change.
- **Views are small** (about 5 KB, up to 11 KB late in a long game), so sending the whole view every time costs less than a diff protocol would in code.
- **Narrow subscriptions.** Components select the slice they need from the store; a vote re-renders the vote, not the room.
- **Measured (December 2026, production build, gzipped scripts in each page's HTML):** the landing 254 KB (321 KB before the W15 fix), `/how-to-play` 249 KB, the room 275 KB without the game screen. Most of the rest is React and Next themselves; the shared barrels behind `/how-to-play` are the next thing to trim.

## 16. Tests

| Kind        | Tool                        | What                                                                                                                                                                                                                                                                 |
| ----------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | `node:test` + `node:assert` | Pure utils and stores: camera shots, framing on every screen size, log lines, the Register, claims, view acceptance, error copy, URLs, admin chart maths and API errors. 307 tests.                                                                                  |
| Integration | Playwright                  | A real game server and a production web build on their own ports: full games, rooms, joining from a shared link, reconnects, dialogs, claims, the cinematic camera, sound, tutorial, errors, the admin panel, plus the built bundles and security headers. 13 specs. |

- Test helpers build views with the **real engine** from `@secret-hitler/core`, so a protocol change breaks tests at once instead of passing on stale fixtures.
- **No React rendering library** (no Testing Library, no jsdom). Logic lives in pure functions and is unit-tested; anything that needs a browser is tested in a real browser. See [D29](../decisions.md#d29-tests-without-a-rendering-library).
- `BASE_URL=https://… npx playwright test fullGame` smoke-tests a deployment.
- `framing.test` takes about 45 s (it checks every screen shape); it's most of the unit run.

## 17. Configuration and running

| Variable                        | Used for                                      | Default                 |
| ------------------------------- | --------------------------------------------- | ----------------------- |
| `NEXT_PUBLIC_SERVER_URL`        | The game server's URL.                        | Same host, port 4000    |
| `NEXT_PUBLIC_SITE_URL`          | Canonical URLs, sitemap, Open Graph.          | Vercel's production URL |
| `VERCEL_PROJECT_PRODUCTION_URL` | Set by Vercel; the fallback for the site URL. |                         |

- `npm run dev -w @secret-hitler/web`, or `npm run dev` at the root for web and server together.
- `npm run check` at the root: typecheck, lint, every workspace's tests (web's include Playwright, so it builds the app and starts a server), then Prettier.
- `npm run test:unit -w @secret-hitler/web` for the quick loop.
- `playwright.config.ts` uses the installed Chrome (`channel: 'chrome'`), as CI does. If local Chrome crashes with several phones open, `playwright.local.config.ts` uses Playwright's own Chromium instead: `npx playwright install chromium`, then `npx playwright test -c playwright.local.config.ts`.
- **CI:** `.github/workflows/ci.yml` runs on every push to main and every pull request. One job runs typecheck, lint, every unit test and Prettier. A second runs the Playwright suite against a real server and a production build, and keeps the traces for 7 days if it fails.
- **Compiler:** the web tsconfig has the same strict flags as server and core (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`).
- **Deploy:** Vercel Hobby, root directory `apps/web`, `NEXT_PUBLIC_SERVER_URL` set to the Oracle VM's `https://` address. See the README.

## 18. Choices, and what else was on the table

| Area          | Chose                               | Over                                          | Entry                                                                 |
| ------------- | ----------------------------------- | --------------------------------------------- | --------------------------------------------------------------------- |
| Framework     | Next.js App Router                  | Vite SPA, Remix, SvelteKit                    | [D13](../decisions.md#d13-nextjs-app-router-for-the-web-app)          |
| State         | Zustand                             | Redux Toolkit, Jotai, Context, TanStack Query | [D14](../decisions.md#d14-zustand-for-client-state-no-tanstack-query) |
| Motion        | CSS only, 2D art                    | Framer Motion, GSAP, WebGL                    | [D15](../decisions.md#d15-css-only-motion-css-3d-not-webgl)           |
| Folders       | Feature folders                     | Folders by type, atomic design                | [D25](../decisions.md#d25-feature-folders-app--features--shared)      |
| Screen        | One stage with a camera             | A scrolling page per phase                    | [D26](../decisions.md#d26-one-full-screen-stage-with-a-css-camera)    |
| Gestures      | Hold to reveal, hold to commit      | Tap then confirm                              | [D27](../decisions.md#d27-hold-to-reveal-hold-to-commit)              |
| UI primitives | Native `<dialog>`, view transitions | Radix, Headless UI, a component kit           | [D28](../decisions.md#d28-the-platform-before-a-library)              |
| Tests         | `node:test` + Playwright            | Jest or Vitest with Testing Library           | [D29](../decisions.md#d29-tests-without-a-rendering-library)          |

## 19. Scaling

The web app is static files and client code on Vercel's CDN, so more players cost nothing here: every browser runs its own copy. What scales is the game server ([scaling.md](../scaling.md)). Two things on the client would matter if the server ever ran as several instances:

- The client already reconnects and rejoins on any drop, so moving a room between instances (or restoring it from a snapshot) needs no client change.
- `NEXT_PUBLIC_SERVER_URL` is one address. Several instances would sit behind one address that routes by room code.

## 20. Where the client is going

The December 2026 review's fixes are in (see its status block in [reviews/2026-12-web.md](../reviews/2026-12-web.md)). Still open from it, to do while touching each area: checking the room code before joining (W6), one join loop per reconnect (W7), moving the Register's rule lookups into core's log entry (W11), duplication (the rest of W14), the stylesheet tidy (the rest of W19), and the lighter barrels for `/how-to-play`.

Later, in [roadmap.md](../roadmap.md): the restart snapshot (the client already rejoins, so it only needs the "server restarted" copy to go away), table mode as a shared TV board, and installable PWA polish.
