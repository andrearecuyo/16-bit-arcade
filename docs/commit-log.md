# Commit log

Automatic log of every change in this repository, from the first commit to the latest. Newest first. Log only: to see what a change did run `git show <hash>`; to get the code as it was then run `git checkout <hash>`. Regenerate with `pnpm commit-log` (an entry appears once its commit exists, so the newest commit shows up the next time the log is regenerated).

Commits listed: 4

## 2026-12-26

### `fda6374` 10:18 - Fix fighter arm drawing

Author: Andrea Recuyo | Full hash: `fda63749186b2af1b5308dd678b82720bca7dd5d`

Changed: 82 files, +332 / -267 lines

<details><summary>Details</summary>

Elbows point down, hands no longer fold into the shoulder, the rear fist chambers at
the ribs, and raised hands go either side of the head instead of across the face.

Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>

</details>

<details><summary>Files</summary>

- apps/web/public/assets/characters/draeven/concept.png
- apps/web/public/assets/characters/draeven/manifest.json
- apps/web/public/assets/characters/draeven/sheet-elite.png
- apps/web/public/assets/characters/draeven/sheet-legendary.png
- apps/web/public/assets/characters/draeven/sheet-original.png
- apps/web/public/assets/characters/frost/concept.png
- apps/web/public/assets/characters/frost/manifest.json
- apps/web/public/assets/characters/frost/sheet-elite.png
- apps/web/public/assets/characters/frost/sheet-legendary.png
- apps/web/public/assets/characters/frost/sheet-original.png
- apps/web/public/assets/characters/kage/concept.png
- apps/web/public/assets/characters/kage/manifest.json
- apps/web/public/assets/characters/kage/select-elite.png
- apps/web/public/assets/characters/kage/select-legendary.png
- apps/web/public/assets/characters/kage/select-original.png
- apps/web/public/assets/characters/kage/sheet-elite.png
- apps/web/public/assets/characters/kage/sheet-legendary.png
- apps/web/public/assets/characters/kage/sheet-original.png
- apps/web/public/assets/characters/marina/concept.png
- apps/web/public/assets/characters/marina/manifest.json
- apps/web/public/assets/characters/marina/sheet-elite.png
- apps/web/public/assets/characters/marina/sheet-legendary.png
- apps/web/public/assets/characters/marina/sheet-original.png
- apps/web/public/assets/characters/phoenix/concept.png
- apps/web/public/assets/characters/phoenix/manifest.json
- ... and 57 more

</details>

## 2026-12-24

### `732306c` 12:04 - Add World Warriors roster and the combat identity expansion

Author: Andrea Recuyo | Full hash: `732306c8ac3509b5d709787dd1dfd01f394476e6`

Changed: 386 files, +10350 / -774 lines

<details><summary>Details</summary>

- 12 fighters with 3 costumes each, 8 world stages, selection screens and progression
- Per-fighter mechanics, techniques, ultimates, effects and voices on shared combat systems
- SKILL button, combat showcase, CPU use of the new moves, balance tuning

Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>

</details>

<details><summary>Files</summary>

- README.md
- apps/server/src/FightRoom.ts
- apps/server/src/QueueRoom.ts
- apps/server/src/db.ts
- apps/server/src/state.ts
- apps/server/test/fullmatch.test.ts
- apps/server/test/online.test.ts
- apps/server/test/schema.test.ts
- apps/web/public/assets/characters/draeven/concept.png
- apps/web/public/assets/characters/draeven/face-elite.png
- apps/web/public/assets/characters/draeven/face-legendary.png
- apps/web/public/assets/characters/draeven/face-original.png
- apps/web/public/assets/characters/draeven/hud-elite.png
- apps/web/public/assets/characters/draeven/hud-legendary.png
- apps/web/public/assets/characters/draeven/hud-original.png
- apps/web/public/assets/characters/draeven/manifest.json
- apps/web/public/assets/characters/draeven/portrait-elite.png
- apps/web/public/assets/characters/draeven/portrait-legendary.png
- apps/web/public/assets/characters/draeven/portrait-original.png
- apps/web/public/assets/characters/draeven/select-elite.png
- apps/web/public/assets/characters/draeven/select-legendary.png
- apps/web/public/assets/characters/draeven/select-original.png
- apps/web/public/assets/characters/draeven/sheet-elite.png
- apps/web/public/assets/characters/draeven/sheet-legendary.png
- apps/web/public/assets/characters/draeven/sheet-original.png
- ... and 361 more

</details>

## 2026-12-23

### `7ed80a9` 18:11 - Add the commit log

Author: Andrea Recuyo | Full hash: `7ed80a9ad0ec3b70eb652082a98756aeb5ef14f0`

Changed: 1 file, +54 / -0 lines

<details><summary>Details</summary>

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>

</details>

<details><summary>Files</summary>

- docs/commit-log.md

</details>

### `3d2d3b8` 18:11 - Add 16-BIT ARCADE, an online 1v1 fighting game

Author: Andrea Recuyo | Full hash: `3d2d3b82db38067be0ccb4cba1a9fe78e5143d66`

Changed: 94 files, +6462 / -0 lines

<details><summary>Details</summary>

Phaser and React client, Colyseus server that decides every fight,
Supabase migrations, four painted fighters, character creator, three
stages, private rooms, matchmaking, CPU practice and touch controls.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>

</details>

<details><summary>Files</summary>

- .claude/launch.json
- .env.example
- .gitignore
- README.md
- apps/server/build.mjs
- apps/server/package.json
- apps/server/src/FightRoom.ts
- apps/server/src/QueueRoom.ts
- apps/server/src/app.ts
- apps/server/src/db.ts
- apps/server/src/env.ts
- apps/server/src/index.ts
- apps/server/src/state.ts
- apps/server/test/fullmatch.test.ts
- apps/server/test/online.test.ts
- apps/server/test/schema.test.ts
- apps/server/tsconfig.json
- apps/web/index.html
- apps/web/package.json
- apps/web/public/icon.svg
- apps/web/public/manifest.webmanifest
- apps/web/src/App.tsx
- apps/web/src/assets/player1-portrait.png
- apps/web/src/game/driver.ts
- apps/web/src/game/input.ts
- ... and 69 more

</details>
