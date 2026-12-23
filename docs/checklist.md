# Checklist

## Done and tested locally
- [x] 1 Foundation: workspace, Phaser scenes, design from the reference picture
- [x] 2 Characters: upload, colour reading, layered sprites, costumes, colours, sheet import and export
- [x] 3 Combat: moves, hitboxes, combos, counters, stun, four specials, CPU
- [x] 4 Multiplayer: private codes, public queue, reconnection
- [x] 5 Online fights: server decides everything, rounds, results, rematch
- [x] 6 Stages: Sakura Temple, Neon District, Dragon Arena
- [x] 7 Interface: menus, lobby, creator, HUD, results, touch controls, sound
- [x] 8a Database migrations and security rules, tested on Postgres
- [x] 8b Production builds, tested locally with 120 ms lag

## Needs the live accounts
- [ ] Create the Supabase project and run the migrations
- [ ] Deploy the server to Railway and the site to Vercel
- [ ] Register, log in, save a fighter, see it on a second device (written, not yet run against a real Supabase project)
- [ ] Play between two different networks

## Later
- [ ] Browse other players' public fighters (`is_public` exists in the database, no screen yet)
- [ ] Several server instances with Redis
