# Core design (`packages/core`)

The rules of Secret Hitler as code, plus the shared language the web app and server speak. Both apps import this package; it's never deployed on its own.

It has two halves:

- **Engine** (`src/engine/`): the game rules as pure functions. Give it a state and a move, get back a new state. No network, no clock, no randomness of its own, no logging.
- **Protocol** (`src/protocol/`): the event names, a zod schema for every message a phone can send, and the shapes of the views the server sends back.

The only runtime dependency is `zod`. The rules it implements are [GAME_RULES.md](../GAME_RULES.md); each rule there maps to code here and to at least one test.

## 1. Why a pure engine

"Pure" means the same input always gives the same output, and nothing outside the function changes. That buys a lot for a hidden-role game:

- **Trust.** The server runs the engine and is the only one holding the full state. Phones can't cheat because they never run the rules on real secrets.
- **Testing.** Any situation can be built by hand (`makeGame({ roles, deck, board })`) and checked in microseconds. A fuzz test plays thousands of random games with a seeded random generator and checks the rules never break.
- **Reuse.** The same engine could drive a replay, a tutorial, or a bot without a server.
- **Safety.** `apply()` never changes its input; it copies once and changes the copy. A failed move leaves the game exactly as it was.

## 2. Folder map

```
packages/core/src/
  engine/
    types.ts         GameState, Turn (one variant per phase), Action, LogEntry, EngineError
    constants.ts     role table, power track, deck, thresholds (data, not logic)
    setup.ts         createGame(seats, rng): deal roles, pick first President, shuffle
    legal.ts         legalActions(state, playerId): every move a player may make now
    apply.ts         apply(state, action, rng): the only way to change a game
    phases/
      election.ts    nominate, vote
      legislative.ts discard, veto, claims
      executive.ts   investigate, peek, special election, execution
      flow.ts        draw, reshuffle, enact, chaos, presidency rotation, game over
    rules.ts         small pure checks: term limits, eligible chancellors, winner, reshuffle
    project.ts       project(state, viewer): what one player is allowed to see
    rng.ts           createRng (crypto), createSeededRng (tests), shuffle
  protocol/
    events.ts        event names, ErrorCode, Ack, JoinResult, PeekResult, typed event maps
    schemas.ts       zod schema per client event, name/code/token rules
    view.ts          RoomView, PlayerView, PublicPlayer, BoardView, MySession
  index.ts           the public API: everything both apps may import
```

The largest file is 122 lines.

## 3. The four functions that matter

```mermaid
flowchart LR
  S[createGame] --> G[(GameState)]
  G --> L[legalActions]
  L --> A[apply]
  A --> G
  G --> P[project]
  L --> P
  P --> V[PlayerView for one player]
```

| Function                        | What it does                                                                                                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createGame(seats, rng)`        | Checks 5 to 10 unique seats, shuffles roles, picks a random first President, shuffles the 17-card deck, starts in `nominating`.                                                        |
| `legalActions(state, playerId)` | Lists **every** move that player may make right now, fully spelled out: each eligible nominee, both ballots, each discard index, each power target. Dead or unseated players get none. |
| `apply(state, action, rng)`     | Checks the move is in `legalActions` (if not, throws `EngineError`), copies the state once, runs the phase handler, returns the new state.                                             |
| `project(state, viewer)`        | Builds what one player may see, from an allowlist. Includes that player's `legalActions`, so the UI shows exactly the legal moves.                                                     |

**`legalActions` is the single source of legality.** `apply` checks against it, `project` hands it to the UI, the fuzz test picks from it. A new rule goes into `legalActions` first, and the server, the UI hints and the tests all follow. They can't drift apart.

How `apply` decides the error code: if the move matches a legal one exactly, it's applied. If the player has legal moves of the same type but not this one (wrong target, bad index), it's `invalidTarget`. Otherwise `notYourTurn`. After the game ends, everything is `gameOver`.

## 4. The state

```ts
interface GameState {
  players: Player[]; // seat order; { id, name, role, alive }
  board: Board; // liberal, fascist, electionTracker, drawPile, discardPile
  turn: Turn; // what's happening now (see below)
  rotationIndex: number; // whose regular turn it is; a special election doesn't move it
  lastElected: Government | null; // for term limits; cleared by chaos
  investigations: Investigation[]; // who investigated whom, and the party found
  sessions: Session[]; // private record of each legislative session (hands, enacted, claims)
  log: LogEntry[]; // public history: every nomination, vote, policy, power, claim
}
```

It is plain JSON: no classes, `Map`s, `Set`s or functions. That keeps copying trivial and makes saving a game to a file possible later.

`turn` has one shape per phase, so code can't read a hand when there isn't one:

| Phase                   | Extra data                                    |
| ----------------------- | --------------------------------------------- |
| `nominating`            | `presidentId`                                 |
| `voting`                | `presidentId`, `chancellorId`, `votes` so far |
| `legislativePresident`  | the 3-card `hand`                             |
| `legislativeChancellor` | the 2-card `hand`, `vetoRejected`             |
| `vetoPending`           | the `hand`                                    |
| `executive`             | the `power` to use                            |
| `gameOver`              | `winner`, `reason`                            |

The lobby isn't a phase. Before a game starts, the server's room simply has `game: null`.

## 5. How a game flows

```mermaid
stateDiagram-v2
  [*] --> nominating: createGame
  nominating --> voting: President nominates
  voting --> nominating: vote fails (tracker +1)
  voting --> legislativePresident: vote passes, draw 3
  voting --> gameOver: Hitler elected Chancellor (3+ Fascist policies)
  legislativePresident --> legislativeChancellor: President discards 1
  legislativeChancellor --> vetoPending: Chancellor proposes veto (5 Fascist policies)
  vetoPending --> legislativeChancellor: President refuses
  vetoPending --> nominating: President accepts (tracker +1)
  legislativeChancellor --> executive: Fascist policy with a power
  legislativeChancellor --> nominating: policy enacted, no power
  legislativeChancellor --> gameOver: 5 Liberal or 6 Fascist policies
  executive --> nominating: power used
  executive --> gameOver: Hitler executed
```

Where each rule lives:

| Rule                                                                                                                                        | Code                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| A vote passes only with more Ja! than half the living players (a tie fails)                                                                 | `phases/election.ts`                     |
| Three failed elections in a row: the top card is enacted, no power, term limits reset                                                       | `advanceTracker` in `phases/flow.ts`     |
| Reshuffle when fewer than 3 cards are left: before every draw and after every enactment                                                     | `reshuffleIfNeeded` in `phases/flow.ts`  |
| Term limits: the last elected Chancellor always; the last elected President only while more than 5 players are alive                        | `isTermLimited` in `rules.ts`            |
| Veto unlocks at 5 Fascist policies; once refused, not again in that session                                                                 | `legal.ts`, `phases/legislative.ts`      |
| Powers come from the slot on the track for the **starting** player count                                                                    | `powerTrack` in `constants.ts`           |
| Investigation shows the party (Hitler shows as Fascist); nobody can be investigated twice                                                   | `phases/executive.ts`, `legal.ts`        |
| Special election: the chosen player is next President, then rotation resumes left of the President who called it                            | `phases/executive.ts`, `rotationIndex`   |
| Win checks, in order: Hitler elected (on a passed vote), policy tracks (on every enactment, chaos included), Hitler executed (on execution) | `election.ts`, `flow.ts`, `executive.ts` |

### Claims

After a session, the President may claim how many Liberal cards they saw (0 to 3) and the Chancellor how many they were passed (0 to 2), once each. Claims don't change the turn; they're added to the log. They stay open until the next session starts. Dead officers can't claim. Claims are a product feature from `PLAN.md` § 1, not part of the board game, so they aren't in `GAME_RULES.md`.

## 6. Hidden information: `project()`

`project(state, viewer)` is the only way game state leaves the server. It builds a new object field by field from what the viewer is entitled to. It never copies the state and deletes secrets (one forgotten delete would leak).

| Field        | Rule                                                                                                                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roles        | Your own. Fascists see Fascists and Hitler. Hitler sees the Fascists only when the game started with 5 or 6 players. Nobody sees a Liberal's role. Everyone sees every role at game over. |
| Party        | From a known role, or from an investigation **you** made.                                                                                                                                 |
| `hand`       | Only the President during `legislativePresident`; only the Chancellor during `legislativeChancellor` and `vetoPending`.                                                                   |
| `peek`       | The top 3 cards, only to the President using the peek power, only during that power.                                                                                                      |
| Votes        | Who has voted (`hasVoted`) while voting is open; the actual ballots only in the log once everyone has voted.                                                                              |
| Board        | Counts only for the draw and discard piles. Never their contents.                                                                                                                         |
| `actions`    | Your own `legalActions`.                                                                                                                                                                  |
| `mySessions` | The cards you saw in sessions where you were an officer.                                                                                                                                  |
| `log`        | The full public log (it never contains secrets: no investigation results, no executed player's role).                                                                                     |

A viewer with no seat gets only public information. Tests check every rule above, and the fuzz test checks random games for leaks.

## 7. Randomness

- `createRng()`: Web Crypto `getRandomValues` with rejection sampling, so every outcome is equally likely (no modulo bias). Runs in Node and browsers. Used by the server for real games.
- `createSeededRng(seed)`: a small deterministic generator (mulberry32). Same seed, same game. Tests and fuzzing only, never real games.
- Randomness is used in exactly three places: dealing roles, choosing the first President, and shuffling (at setup and on every reshuffle).

## 8. Protocol

### Client to server

Every event carries a reply callback (ack). Payloads are checked by the zod schema with the same name.

| Event          | Payload                                        | Reply data                              |
| -------------- | ---------------------------------------------- | --------------------------------------- |
| `room:create`  | `{ name, avatar }`                             | `{ code, playerId, seatToken, avatar }` |
| `room:join`    | `{ code, name, avatar, seatToken? }`           | `{ code, playerId, seatToken, avatar }` |
| `room:peek`    | `{ code }`                                     | `{ code, seats: [{ name, avatar }] }`   |
| `room:leave`   | `{}`                                           |                                         |
| `lobby:avatar` | `{ avatar }`                                   |                                         |
| `lobby:kick`   | `{ playerId }`                                 |                                         |
| `game:start`   | `{}`                                           |                                         |
| `game:action`  | an engine action without `actorId` (see below) |                                         |
| `game:end`     | `{}`                                           |                                         |

`game:action` is one of: `nominate { chancellorId }`, `vote { vote: 'ja' | 'nein' }`, `discard { index: 0 to 2 }`, `proposeVeto`, `respondVeto { accept }`, `usePower { targetId | null }`, `claim { liberals: 0 to 3 }`. Unknown keys, including a sneaky `actorId`, are stripped.

### Server to client

- `room:view`: a `RoomView`: room code, `version`, your seat id, host id, every seat (`id, name, avatar, connected`), and `game`: your `PlayerView`, or `null` in the lobby.
- `room:closed`: `{ reason }`, why this connection lost its seat (`kicked`, `openedElsewhere`; two more values are defined but unused, see the review).

### Replies

`{ ok: true, data }` or `{ ok: false, code }`. Every code is in the `ErrorCode` union in `events.ts`: the engine's (`notYourTurn`, `invalidTarget`, `gameOver`, `invalidPlayers`) plus the server's (`invalidPayload`, `roomNotFound`, `roomFull`, `nameTaken`, `avatarTaken`, `gameInProgress`, `notEnoughPlayers`, `noGame`, `notHost`, `notInRoom`, `serverBusy`, `rateLimited`, `internal`). The web app maps each to one sentence in `shared/utils/errorMessage.ts`.

### Input rules

| Field                | Rule                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------- |
| Name                 | Invisible and control characters stripped, spaces collapsed, trimmed, 1 to 16 characters. |
| Character (`avatar`) | Integer 0 to 11 (12 characters, more than the 10 seats).                                  |
| Room code            | 4 letters, upper-cased.                                                                   |
| Seat token           | Exactly 32 lowercase hex characters (128 bits).                                           |
| Player id            | 1 to 64 characters.                                                                       |

Types come from the schemas with `z.infer`, so the server's parsed payload and the client's request type are the same type.

## 9. Constants

| Players | Liberals | Fascists (plus Hitler) | Fascist track powers, slots 1 to 5                               |
| ------- | -------- | ---------------------- | ---------------------------------------------------------------- |
| 5       | 3        | 1                      | none, none, peek, execution, execution                           |
| 6       | 4        | 1                      | none, none, peek, execution, execution                           |
| 7       | 4        | 2                      | none, investigate, special election, execution, execution        |
| 8       | 5        | 2                      | none, investigate, special election, execution, execution        |
| 9       | 5        | 3                      | investigate, investigate, special election, execution, execution |
| 10      | 6        | 3                      | investigate, investigate, special election, execution, execution |

Deck: 6 Liberal, 11 Fascist. Win: 5 Liberal or 6 Fascist policies. Hitler zone from 3 Fascist policies. Veto from 5. Chaos at 3 failed elections. Hand size 3.

## 10. Tests

`npm test -w packages/core`: 115 tests, all passing, about 12 s (the fuzz test is most of it).

- `test/unit/engine/`: one file per area (`setup`, `election`, `legislative`, `executive`, `project`, `rng`), one `describe` per rule section of `GAME_RULES.md`. Scenarios are built exactly with `makeGame({ roles, deck, board })`, never by replaying random setups.
- `test/unit/protocol/schemas.test.ts`: name cleaning, codes, tokens, every action shape, `actorId` stripped.
- `test/integration/fuzz.test.ts`: 2,000 random legal games per run (20,000 with `npm run test:fuzz` before a release), with seeded randomness so a failure is reproducible. After every move it checks: 17 cards in total, election tracker 0 to 2, exactly one Hitler, the winner matches the board, no deadlock, every game ends. In a share of games it also checks for leaks in every player's view and that `apply` never changed its input. It asserts every win reason, every power, a veto, a reshuffle and chaos were all reached.
- A fuzz seed that ever fails becomes a named regression test.

## 11. Known gaps

From the [December 2026 review](../reviews/2026-12-server.md#3-findings-in-packagescore). Fixed: the `switch` statements in `apply.ts` and `executive.ts` end in `default: x satisfies never`, so a new action or power that isn't handled is a compile error (C1), and `schemas.ts` asserts at compile time that `gameActionSchema` matches `Action` minus `actorId` (C2). Still open: leak checks in the fuzz test cover only a share of games (C3); a few small edge cases (C4). None are rule bugs.
