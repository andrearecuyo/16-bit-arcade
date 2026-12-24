# Architecture

## One engine, three places
`packages/shared/src/sim.ts` is a deterministic fight: state plus two input numbers in, new state plus events out, 60 times a second. The server runs it as the referee, the client runs it to predict, practice mode runs it alone.

## Who decides what
| Server | Client |
|---|---|
| Positions, hits, damage, health, energy, clock, rounds, winner | Which buttons are held |
| The proposed stage and time of day | Its fighter, costume and stage choice, and whether it accepts the setup |
| Experience, records and rating of signed-in players | Guests' own results, kept on their device |

A client can only send button states. No message carries health, damage or position. Fighter stats come from the built-in fighter it is based on, on the server, so a custom character cannot be stronger than that fighter. Costumes and levels never change stats.

## Fighters are data
Each fighter is a folder, `characters/<id>/`, with four files: Config (numbers, movement and looks), Abilities (techniques, special, ultimate and its finishing scene), Combos (signature mechanic and combo routes) and Effects (colours and sound voice). `roster.ts` lists them. `TUNING` in `fighters.ts` turns attributes into health, speed and damage, and `balance.ts` scales health and damage per fighter. Moves are timed cues (shot, dash, blink, counter and so on, listed in `abilities.ts`). The shared systems in `combat/` run them for `sim.ts` without knowing any fighter by name. `inputs.ts` maps a move to the buttons that ask for it, so the computer and the showcase press the same buttons a player would. Hit and body boxes in `boxes.ts` are generated from the drawings. All these files are in `packages/shared/src`. The web app draws the effects in `apps/web/src/game/vfx.ts` and the finishing scenes in `cinematics.ts`.

## Netcode: rollback against the server
1. Your input applies on your screen at once and is sent with a sequence number.
2. The server queues it and uses exactly one input per player per tick. Sending faster does not move you faster.
3. Thirty times a second the server sends the full fight state and the last input it used from you.
4. Your client rewinds to that state and replays the inputs the server has not used yet.
5. Small corrections slide over a few frames.

Health, energy, clock and results on the HUD always show the confirmed state. Hits and sounds may show early. KO and round results never do.

Pure peer-to-peer rollback was considered. It feels slightly faster at high ping, but both clients would decide hits, which the project rules out. Here your own fighter responds just as fast, and the opponent is shown with their network delay.

## Rooms
- `fight`: `waiting > select > agree > starting > fighting > finished`. Client-made rooms are private with a random six-character code.
- `queue`: public matchmaking by rating, 60 second timeout. The longest waiting player gets the closest rating. The allowed gap starts at 100 points and grows by 40 per second. Guests count as 1000.

## Agreeing on a match
When both players are ready, the server proposes one setup: both fighters, a stage and a time of day. If both picked a stage, it draws one of the two. If one chose RANDOM, the other's stage is used. If both did, any stage can come up. The time of day is drawn from those the stage has.

The match starts only when both accept. Either player can send both back to the selection. A rematch keeps the agreed setup.

## Progress and ranking
`progress.ts` holds the rules for experience, levels, unlocks and rating. Everything is unlocked today: add a rule to `UNLOCKS` to lock something.

- **Guests:** results stay in the browser (`p1.career`).
- **Accounts:** the game server stores each result with one database call, `record_result`, which updates the match, experience, records and rating together and counts a match only once. Players can read their own records but not write them.
- **Ranked:** public matches between two different accounts, within the current season. Ratings start at 1000.
- **Leaderboard:** shows names, ratings, games and wins, no ids.

## Disconnects
A dropped player has up to 25 seconds to return, 45 in total per match. The fight freezes meanwhile. The client reconnects by itself, also after a page refresh. No return means a forfeit.

## Running more than one server
One instance holds many rooms. To run several, add Colyseus' Redis presence and driver and set the same `INTERNAL_KEY` on all of them. Until then keep Railway at one replica: rooms live in memory.
