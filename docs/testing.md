# Testing

`pnpm test` covers the engine (moves, blocking, combos, running, techniques and signature mechanics, every special and ultimate, rounds, CPU matches for all pairings), levels and ratings, prediction over a slow link, sprites, whether the generated boxes and fighter files are current, the server with real WebSocket clients (codes, agreeing on a setup, matchmaking, cheating attempts, drops, a full match with rematch) and the database rules on real Postgres.

`pnpm test:e2e`, with `pnpm dev` running, opens real browsers: every screen, a private and a public match between two browsers, a phone with touch, every fighter's special and ultimate in practice, and all 11 stages online. `node e2e/roster.mjs FROST` runs one fighter. Options: `GAME_URL` tests another address (that build needs `VITE_E2E=1`), `SHOTS=<folder>` saves screenshots, `HEADED=1` shows the browser.

Simulate a slow connection: start the server with `COLYSEUS_LATENCY=120` (round trip in ms).

## Balance
`pnpm balance` (or `pnpm --filter @p1/shared balance`) plays the hard computer against itself for every pair of fighters and prints win rates. `pnpm balance 20` plays 20 matches per pair from each side, 40 in total.

Result on 2026-12-24: overall win rates from 46% to 55%, single pairings from 27% to 73%. Adjust a fighter with their number in `packages/shared/src/balance.ts`. This shows how the computer plays, not how people will.

## By hand, on one computer
Open the game in a normal and a private window. PRIVATE MATCH > CREATE ROOM in one, enter the code in the other. Press READY and then ACCEPT MATCH in both.

## By hand, on two networks (after deployment)
1. Computer on Wi-Fi: create a room, INVITE LINK.
2. Phone on mobile data: open the link, JOIN.
3. Check that moves, hits, health and the result agree on both. The ping is at the bottom of the screen.
4. Turn on flight mode for five seconds: the fight should freeze, then continue.
5. Refresh one side mid-fight: it should return to the fight.
6. Finish the match and ask for a rematch.
