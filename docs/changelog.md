# Changelog

## 2026-12-24

### Game: fighter arm drawing fix
The fighters' arms now look more natural.

- **Arms:** elbows point down or back, hands no longer fold into the shoulder, and the rear fist is held at the ribs during punches.
- **Victory poses:** two of them no longer stack one arm on the other.
- **Overhead moves:** raised hands go either side of the head, so arms no longer cross the face.
- **Art and hit areas:** the fighter pictures were regenerated, and the areas that hit and can be hit were measured again from them.

**Status:** 230 automated tests and the type check pass. The browser tests were not rerun.

### Game: Unique Combat Identity Expansion
Each of the twelve fighters now plays in their own way, on top of the World Warriors update below.

- **Own moves:** every fighter has a signature mechanic, six techniques, a special, an ultimate with its own finishing scene, suggested combos and their own sound voice.
- **New SKILL button:** H or ; on the keyboard, button 4 on a gamepad, SKILL on touch screens. Add a direction to choose a technique. GUARD + SKILL is the signature action for the fighters that have one (RYUJI, SERAPHINA, ZAHARA and DRAEVEN). The [full move lists](fighters-and-art.md#moves) are in the docs, the pause menu and the showcase.
- **Combat Showcase:** a new screen on the main menu where fighters perform their moves, one at a time or all in turn.
- **Computer opponent:** it uses the new moves.
- **Balance:** each fighter's health and damage were adjusted so that, computer against computer, overall win rates are 46% to 55%. Some single matchups are still as uneven as 27% to 73%. People may play differently.

**What to watch:** hand-painted sheets need the new frames. Export a new template before painting. Put the game server and the website online together, since both run the same fight rules.

**Status:** the automated tests (192 engine, 22 sprite, 16 server), the browser tests and the production build pass. Not yet checked: a real Supabase project, a live deployment, play between two networks, and how the sounds come across to a person.

### Game: World Warriors update
More fighters and stages, a second big move for everyone, and a record of your results.

- **Twelve fighters:** FROST, VOLT, RYUJI, SERAPHINA, ZAHARA, DRAEVEN, MARINA and ZERO join the first four. SHADOW is now called KAGE. Fighters saved under the old name still work.
- **Ultimates:** every fighter has a special (SPACE, half the meter) and an ultimate (O or ENTER, full meter). Tap forward twice to run.
- **Fairer hits:** the areas that hit and can be hit are now measured from the drawings.
- **Costumes:** ORIGINAL, ELITE and LEGENDARY for each fighter, plus colours. The game remembers your outfit per fighter. The creator has new helmets, capes, wings and weapons. None of these change strength.
- **Eleven stages:** eight new ones inspired by world landmarks, plus the first three. The new ones appear at different times of day. Every stage has its own music and background sound.
- **New screens:** versus-style character select with a demo of each special and ultimate, stage select with a live preview and a random choice, HOW TO PLAY, and LEADERBOARD. ACCOUNT now shows your level, records and last matches.
- **Online matches:** when both players are ready, the game proposes the fighters, stage and time of day. The fight starts only when both accept. A rematch keeps the same setup.
- **Matchmaking:** public matches look for an opponent with a similar rating, and accept a wider gap the longer you wait.
- **Levels and ratings:** matches give experience. Guests' results stay on their device. For accounts, only the game server can write them. Everything is unlocked from the start.

**What to do:**
- Run the new migration `20261224000001_world_warriors.sql` after the first two, before deploying the game server ([deployment guide](deployment.md)). It renames SHADOW to KAGE in saved fighters. There is no undo script, so back up the database first if it already holds data.
- Hand-painted sheets from the first version no longer fit the new frame size, and the game shows the generated art instead. Export a new template and repaint it.

**Status:** all automated tests pass on this computer. Not yet checked: a real Supabase project (accounts, ranked matches and the leaderboard have only run against a local test database), a live deployment, play between two networks, and how the music sounds to a person.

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
