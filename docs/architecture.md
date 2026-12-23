# Architecture

## One engine, three places
`packages/shared/src/sim.ts` is a deterministic fight: state plus two input numbers in, new state plus events out, 60 times a second. The server runs it as the referee, the client runs it to predict, practice mode runs it alone.

## Who decides what
| Server | Client |
|---|---|
| Positions, hits, damage, health, energy, clock, rounds, winner | Which buttons are held |
| Which stage is used, when both players are ready | Its stage vote and fighter choice |

A client can only send button states. No message carries health, damage or position. Fighter stats come from the fighting style on the server, so a custom character cannot be stronger than its style.

## Netcode: rollback against the server
1. Your input applies on your screen at once and is sent with a sequence number.
2. The server queues it and uses exactly one input per player per tick. Sending faster does not move you faster.
3. Thirty times a second the server sends the full fight state (about 60 numbers) and the last input it used from you.
4. Your client rewinds to that state and replays the inputs the server has not used yet.
5. Small corrections slide over a few frames.

Health, energy, clock and results on the HUD always show the confirmed state. Hits and sounds may show early. KO and round results never do.

Pure peer-to-peer rollback was considered. It feels slightly faster at high ping, but both clients would decide hits, which the project rules out. Here your own fighter responds just as fast, and the opponent is shown with their network delay.

## Rooms
- `fight`: `waiting > select > starting > fighting > finished`. Client-made rooms are private with a random six-character code.
- `queue`: public matchmaking, first come first served, 60 second timeout.

## Disconnects
A dropped player has up to 25 seconds to return, 45 in total per match. The fight freezes meanwhile. The client reconnects by itself, also after a page refresh. No return means a forfeit.

## Running more than one server
One instance holds many rooms. To run several, add Colyseus' Redis presence and driver and set the same `INTERNAL_KEY` on all of them. Until then keep Railway at one replica: rooms live in memory.
