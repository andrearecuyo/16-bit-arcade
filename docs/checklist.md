# Checklist

## Done and tested locally
- [x] 1 Foundation: workspace, Phaser scenes, design from the reference picture
- [x] 2 Characters: upload, colour reading, layered sprites, costumes, colours, sheet import and export, helmets, capes, wings and weapons
- [x] 3 Combat: moves, hitboxes, combos, counters, stun, running, CPU
- [x] 4 Multiplayer: private codes, public queue, reconnection
- [x] 5 Online fights: server decides everything, rounds, results, rematch
- [x] 6 Stages: three classics and eight world stages, with times of day, music and ambience
- [x] 7 Interface: menus, lobby, creator, HUD, results, touch controls, sound
- [x] 8a Database migrations and security rules, tested on Postgres
- [x] 8b Production builds, tested locally with 120 ms lag (first version)
- [x] 9 Roster: 12 fighters, each with a special, an ultimate and three costumes
- [x] 10 Boxes generated from the drawings, finished art files, a test that catches outdated ones
- [x] 11 Versus select with move demos, stage select with live preview, how to play, account, leaderboard
- [x] 12 Match setup that both players must accept, matchmaking by rating
- [x] 13 Experience, levels, records, seasons and ratings, tested on a local Postgres
- [x] 14 Balance check, computer against computer
- [x] 15 Unique combat identities: signature mechanics, six techniques each, finishing scenes, combat showcase

## Needs the live accounts
- [ ] Create the Supabase project and run the three migrations
- [ ] Deploy the server to Railway and the site to Vercel
- [ ] Register, log in, save a fighter, see it on a second device (written, not yet run against a real Supabase project)
- [ ] Check records, ranked matches and the leaderboard with real accounts
- [ ] Play between two different networks

## Needs a person
- [ ] Listen to the music and ambience of every stage, and each fighter's sounds
- [ ] Judge the balance with human players

## Later
- [ ] Browse other players' public fighters (`is_public` exists in the database, no screen yet)
- [ ] Levels or events that unlock fighters and costumes (the rules exist, everything is open today)
- [ ] Several server instances with Redis
