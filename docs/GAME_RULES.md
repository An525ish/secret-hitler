# Game Rules (canonical)

The engine in `packages/core/src/engine/` implements exactly this file. If code and this file disagree, this file wins; fix the code or update this file in the same PR.

Source: the official Secret Hitler rules (CC BY-NC-SA 4.0, Goat, Wolf & Cabbage). Original art and copy only; see `docs/PLAN.md` § License.

## Players and roles

5 to 10 players. Each player gets a secret role and a party.

| Players | Liberals | Fascists (not Hitler) | Hitler |
| ------- | -------- | --------------------- | ------ |
| 5       | 3        | 1                     | 1      |
| 6       | 4        | 1                     | 1      |
| 7       | 4        | 2                     | 1      |
| 8       | 5        | 2                     | 1      |
| 9       | 5        | 3                     | 1      |
| 10      | 6        | 3                     | 1      |

Party of Hitler is Fascist.

## Night phase (who knows what)

- Fascists always know each other and who Hitler is.
- 5 or 6 players: Hitler knows the Fascist.
- 7 to 10 players: Hitler knows nobody.
- Liberals know nobody.

## Policy deck

17 cards: 6 Liberal, 11 Fascist. Shuffled with a crypto RNG.
Whenever fewer than 3 cards remain in the draw pile, shuffle the discard pile into it. Check this at the end of every legislative session and before any draw (chaos, peek).

## Round flow

1. **Presidency passes** clockwise to the next living player (first President is random).
2. **Nomination.** The President nominates an eligible Chancellor.
   - Not eligible: the President, dead players, and the last _elected_ President and Chancellor.
   - When 5 or fewer players are alive, only the last elected Chancellor is term-limited.
3. **Election.** All living players vote Ja or Nein simultaneously. Votes are hidden until everyone has voted, then all are revealed at once.
   - Strictly more than half of living players vote Ja: government is elected.
   - Otherwise: the election fails. Election tracker +1. Presidency moves on.
4. **Hitler check.** If 3 or more Fascist policies are enacted and the elected Chancellor is Hitler, Fascists win immediately.
5. **Legislative session.**
   - President draws 3, discards 1 face down, passes 2 to the Chancellor.
   - Chancellor discards 1 face down, enacts the other.
   - Election tracker resets to 0 on any enactment by a government.
6. **Executive action.** If the enacted policy is Fascist and the slot grants a power, the President must use it before the round ends.

## Election tracker (chaos)

When the tracker reaches 3, the top policy is enacted immediately:

- Its executive power is ignored.
- Term limits are cleared (anyone can be Chancellor next round).
- Tracker resets to 0.
- The Hitler-as-Chancellor check does not apply (no Chancellor was elected).

## Veto power

Unlocked once 5 Fascist policies are enacted.

- After the President passes 2 cards, the Chancellor may propose a veto instead of enacting.
- President agrees: both cards are discarded, election tracker +1 (can trigger chaos).
- President refuses: Chancellor must enact one of the two.
- A Chancellor may propose veto at most once per session.

## Executive powers (Fascist track)

Slot = the Fascist policy count after enactment.

| Players | 1           | 2           | 3                | 4         | 5         | 6            |
| ------- | ----------- | ----------- | ---------------- | --------- | --------- | ------------ |
| 5–6     | –           | –           | Policy Peek      | Execution | Execution | Fascists win |
| 7–8     | –           | Investigate | Special Election | Execution | Execution | Fascists win |
| 9–10    | Investigate | Investigate | Special Election | Execution | Execution | Fascists win |

- **Investigate Loyalty:** President sees one other player's _party_ (Hitler shows Fascist). A player can be investigated at most once per game.
- **Policy Peek:** President privately sees the top 3 cards of the draw pile (reshuffle first if needed). Order unchanged.
- **Special Election:** President picks any other living player to be the next President. After that presidency, the order resumes from the player to the left of the President who called it.
- **Execution:** President kills another living player. If it was Hitler, Liberals win. Otherwise the dead player's role stays secret. Dead players cannot vote, be nominated, or hold office.

## Win conditions

| Liberals win               | Fascists win                                                  |
| -------------------------- | ------------------------------------------------------------- |
| 5 Liberal policies enacted | 6 Fascist policies enacted                                    |
| Hitler is executed         | Hitler is elected Chancellor with 3+ Fascist policies enacted |

## Information the app must never leak

- Roles/parties of other players, except what the night phase or Investigate grants.
- Card contents in hand, draw pile, or discard. Counts are public.
- Which card a President or Chancellor discarded.
- Individual votes before everyone has voted.
- Whether an executed player was Hitler, except via the win.
