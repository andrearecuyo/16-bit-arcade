# Testing

`pnpm test` covers the engine (moves, blocking, combos, specials, rounds, CPU matches for all pairings), prediction over a slow link, sprites, the server with real WebSocket clients (codes, matchmaking, cheating attempts, drops, a full match with rematch) and the database rules on real Postgres.

`pnpm test:e2e`, with `pnpm dev` running, opens real browsers: every screen, a private and a public match between two browsers, and a phone with touch. Options: `GAME_URL` tests another address (that build needs `VITE_E2E=1`), `SHOTS=<folder>` saves screenshots, `HEADED=1` shows the browser.

Simulate a slow connection: start the server with `COLYSEUS_LATENCY=120` (round trip in ms).

## By hand, on one computer
Open the game in a normal and a private window. PRIVATE MATCH > CREATE ROOM in one, enter the code in the other.

## By hand, on two networks (after deployment)
1. Computer on Wi-Fi: create a room, INVITE LINK.
2. Phone on mobile data: open the link, JOIN.
3. Check that moves, hits, health and the result agree on both. The ping is at the bottom of the screen.
4. Turn on flight mode for five seconds: the fight should freeze, then continue.
5. Refresh one side mid-fight: it should return to the fight.
6. Finish the match and ask for a rematch.
