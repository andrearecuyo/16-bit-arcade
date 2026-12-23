# Changelog

## 2026-12-23

### Game: first version of 16-BIT ARCADE
A one-on-one fighting game that runs in the browser.

- **Four original fighters:** PLAYER 1, SHADOW, TITAN and PHOENIX, each with their own stats and special move. PLAYER 1 and her fireball are cut from the [reference picture](reference/player1.webp) and animated, so she looks the same in every move. The other three, and every fighter made in the creator, are built from her painted parts in the same style with their own designs.
- **Character creator:** upload a picture to read its colours, then choose hair, outfit, costumes and fighting style. Guests' fighters are saved on their device.
- **Three stages:** Sakura Temple, Neon District and Dragon Arena.
- **Online matches:** play a friend with a six-character room code, or find an opponent in the public queue. The server decides hits, health and the winner, so players cannot cheat by changing their own screen.
- **Practice mode:** fight the CPU without going online.
- **Touch controls:** on-screen buttons for phones.
- **Database migrations:** two files in `supabase/migrations` create the tables, security rules and picture storage.

**Status:** not deployed yet, and not yet run against a real Supabase project. Accounts, saving fighters online and match history still need to be checked there.

**To go live:** run the two migrations in order, then follow the [deployment guide](deployment.md).
