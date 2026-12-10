# Docs: start here

Everything you need to understand the app: what it does, how it's built, why it's built that way, and where it's going. Written so someone new can read it top to bottom in an hour.

## Reading order

| #   | Doc                                                  | Read it to learn                                                                          |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | [PLAN.md](PLAN.md)                                   | What we're building, for whom, what's in and out of v1, the look and feel, milestones.    |
| 2   | [GAME_RULES.md](GAME_RULES.md)                       | The board game's rules, exactly as the engine implements them.                            |
| 3   | [architecture/overview.md](architecture/overview.md) | The big picture: the three parts, how a move travels, the tech stack and why.             |
| 4   | [architecture/server.md](architecture/server.md)     | The game server in detail: layers, lifecycles, security, limits.                          |
| 5   | [architecture/client.md](architecture/client.md)     | The web app in detail: routes, state, connection, the game screen, private info, tests.   |
| 6   | [architecture/core.md](architecture/core.md)         | The rules engine and the shared protocol.                                                 |
| 7   | [decisions.md](decisions.md)                         | Every big choice: what we picked, what else we could have used, why, and when to revisit. |
| 8   | [scaling.md](scaling.md)                             | How far one server goes, what breaks first, the steps after that.                         |
| 9   | [roadmap.md](roadmap.md)                             | What's next and what would trigger each item.                                             |
| 10  | [reviews/](reviews/)                                 | Dated code reviews with findings and fix plans: server and web, December 2026.            |

## Rules for code and for AI agents

`.cursor/rules/*.mdc` holds the enforceable conventions (layout, layering, code quality, design system, product voice). The docs explain the why; the rules say the must. If they disagree, fix one of them in the same change.

## Keeping docs true

- A change that alters behaviour described here updates the doc in the same PR.
- A new big choice gets an entry in `decisions.md`.
- Reviews are dated snapshots. Don't edit old ones; write a new one.
- User-facing voice rules (`product-voice.mdc`) apply here too: short, direct, no em dashes.

## Glossary

| Term          | Meaning                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Room          | One table, 1 to 10 players, found by a 4-letter code.                                                                                       |
| Seat          | A player's place in a room.                                                                                                                 |
| Seat token    | The random secret that proves a seat is yours. Kept in your browser. The only "login".                                                      |
| Host          | The seat that can start, kick and end. Passes on if the host leaves.                                                                        |
| Intent        | A request from a phone ("vote Ja!"). Always answered with an ack.                                                                           |
| Ack           | The server's reply to an intent: ok, or an error code.                                                                                      |
| View          | Everything one player is allowed to see, sent whole after every change.                                                                     |
| Projection    | Building a view from the full game state (`project()` in core).                                                                             |
| Engine        | The pure rules code in `packages/core`. No network, no clock, no randomness of its own.                                                     |
| Legal actions | The list of moves a player may make right now. The single source of what's allowed.                                                         |
| Commit        | The server function every change goes through: version up, send views.                                                                      |
| Grace         | The 90 s the server waits on a disconnected seat: then it frees the seat in the lobby, or passes host on in a game if that player was host. |
| Room affinity | Scaling by keeping every room on exactly one server.                                                                                        |
