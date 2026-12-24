# Fighters and art

## The roster
Twelve fighters, one folder each in `packages/shared/src/characters/`. Attributes are ATTACK / DEFENSE / SPEED / RANGE / SPECIAL, 1 to 10.

| Fighter | Attributes | Special (half meter) | Ultimate (full meter) |
|---|---|---|---|
| PLAYER 1 | 7 / 7 / 7 / 6 / 8 | CRIMSON NOVA | NOVA OBLITERATION |
| KAGE | 6 / 4 / 10 / 6 / 6 | SHADOW STRIKE | THOUSAND NIGHT BLADES |
| TITAN | 9 / 9 / 3 / 5 / 5 | EARTHQUAKE | WORLDBREAKER |
| PHOENIX | 9 / 6 / 8 / 6 / 8 | FLAME BURST | REBIRTH OF FLAMES |
| FROST | 6 / 6 / 5 / 8 / 7 | ICE SPEAR | ABSOLUTE ZERO |
| VOLT | 7 / 5 / 10 / 5 / 8 | LIGHTNING DASH | THUNDER OVERDRIVE |
| RYUJI | 9 / 6 / 4 / 8 / 5 | DRAGON FIRE | CELESTIAL DRAGON |
| SERAPHINA | 6 / 7 / 7 / 9 / 9 | HOLY SPEAR | JUDGMENT OF HEAVEN |
| ZAHARA | 6 / 4 / 9 / 7 / 7 | SAND VORTEX | DESERT BURIAL |
| DRAEVEN | 7 / 5 / 5 / 8 / 6 | BLOOD SLASH | CRIMSON ECLIPSE |
| MARINA | 7 / 7 / 6 / 9 / 7 | TIDAL WAVE | TIDAL CATACLYSM |
| ZERO | 7 / 8 / 4 / 7 / 7 | PLASMA CANNON | SYSTEM OVERLOAD |

KAGE was called SHADOW. Fighters saved under the old name still work.

Each fighter has three costumes, ORIGINAL, ELITE and LEGENDARY, plus colour variants. The game remembers the last outfit per fighter on the device (`p1.wardrobe`). Costumes do not change stats.

## Moves
Keyboard: A/D move (tap twice to run), W jump, S crouch, J/K light and heavy punch, U/I light and heavy kick, L guard, H or ; SKILL, SPACE special (half meter), O or ENTER ultimate (full meter). SKILL plus a direction picks a technique; FORWARD and BACK are relative to the opponent. Gamepad SKILL is button 4, and touch screens have a SKILL button.

Every fighter's list is also in the pause menu and the combat showcase. Specials and ultimates are in the table above.

### PLAYER 1
**CRIMSON RESONANCE:** Consecutive hits, counters and momentum raise five levels: red trails, impact bursts, longer energy attacks, combo finishers, then the Crimson Nova state.

| Buttons | Move |
|---|---|
| H | CRIMSON JAB |
| FORWARD + H | CRIMSON DASH |
| BACK + H | CRIMSON COUNTER |
| DOWN + H | NOVA BREAKER |
| UP + H | RISING PHOENIX |
| JUMP, H | SCARLET CRESCENT |

Combos: RESONANCE STARTER (J > U > H > SPACE); BREAKER (J > K > DOWN + H); SKY CHAIN (U > K > UP + H).

### KAGE
**SHADOW ECHO:** Shadow Step leaves a shadow behind. Your next heavy strike is repeated from that spot a moment later. Being hit clears every shadow.

| Buttons | Move |
|---|---|
| H | PHANTOM CLAW |
| FORWARD + H | SHADOW STEP |
| BACK + H | NIGHTFALL COUNTER |
| DOWN + H | PHANTOM CLONE |
| UP + H | VOID REVERSAL |
| JUMP, H | ECLIPSE KICK |

Combos: ECHO TRAP (FORWARD + H > J > I); DOUBLE CUT (J > U > H > SPACE); CLONE PRESSURE (DOWN + H > U > K).

### TITAN
**MOMENTUM AND MASS:** Grows from heavy blows, throws and hits taken on armour. Heavy attacks gain armour and weight.

| Buttons | Move |
|---|---|
| H | MOUNTAIN FIST |
| FORWARD + H | BOULDER CHARGE |
| BACK + H | IRON GRIP |
| DOWN + H | GROUND BREAKER |
| UP + H | SEISMIC THROW |
| JUMP, H | TITAN DROP |

Combos: AVALANCHE (J > K > FORWARD + H); THE MOUNTAIN (U > H); PRESSURE THEN GRAB (J > U).

### PHOENIX
**FLAME ASCENSION:** Kicks and hits in the air build Flame Charge: faster movement, fire trails, bigger bursts and a stronger ultimate.

| Buttons | Move |
|---|---|
| H | EMBER KICK |
| FORWARD + H | BURNING RUSH |
| BACK + H | ASH COUNTER |
| UP + H | RISING INFERNO |
| JUMP, H | FLAME SPIRAL |
| JUMP, DOWN + H | PHOENIX DIVE |

Combos: IGNITION (U > I > H); SKYFIRE (U > UP + H); BURNING LINE (J > U > FORWARD + H > SPACE).

### FROST
**FROSTBITE:** Sword and ice hits stack cold: slower steps and slower recovery. A heavy ice attack on a nearly full stack freezes briefly. Cold melts if you stop.

| Buttons | Move |
|---|---|
| H | FROZEN EDGE |
| FORWARD + H | SHATTER STEP |
| BACK + H | WINTER COUNTER |
| DOWN + H | GLACIER GUARD |
| UP + H | ICE CRESCENT |
| JUMP, H | FROST LANCE |

Combos: FIRST FROST (J > K > H); DEEP WINTER (U > K > SPACE); EDGE TO CRESCENT (J > H > SPACE).

### VOLT
**OVERCHARGE:** Keep moving and keep hitting. At full charge she enters Overdrive: faster, dashes chain and combos run longer. Stand still and it drains.

| Buttons | Move |
|---|---|
| H | SPARK JAB |
| FORWARD + H | FLASH DASH |
| BACK + H | STATIC COUNTER |
| DOWN + H | THUNDER KICK |
| UP + H | VOLT LAUNCHER |
| JUMP, H | CIRCUIT BREAKER |

Combos: STATIC CHAIN (J > U > H > SPACE); SKY CIRCUIT (U > K > UP + H); ROUNDHOUSE (J > K > DOWN + H).

### RYUJI
**DRAGON STANCE:** GUARD + SKILL changes stance. Tiger is fast and chains, Crane takes less and can jump out of its hits, Dragon hits hard and shrugs off light blows.

| Buttons | Move |
|---|---|
| H | TIGER FANG |
| FORWARD + H | DRAGON STEP |
| BACK + H | CRANE REVERSAL |
| DOWN + H | BURNING KATANA |
| UP + H | RISING DRAGON |
| JUMP, H | HEAVEN SPLITTER |
| L + H | CHANGE STANCE |

Combos: TIGER RUSH (J > U > H > FORWARD + H); CRANE ASCENT (U > UP + H); DRAGON WRATH (J > K > DOWN + H > SPACE).

### SERAPHINA
**DIVINE JUDGMENT:** Blocks, perfect guards, counters and precise hits earn Divine Charges. Spend them on a brighter Radiant Palm, or GUARD + SKILL for judgment and a shield.

| Buttons | Move |
|---|---|
| H | RADIANT PALM |
| FORWARD + H | HEAVEN'S REACH |
| BACK + H | DIVINE COUNTER |
| DOWN + H | HALO GUARD |
| UP + H | CELESTIAL STEP |
| JUMP, H | ANGELIC DESCENT |
| L + H | JUDGMENT |

Combos: RADIANCE (J > K > H); KEEP THEM OUT (U > H > SPACE); ASCENDING LIGHT (J > U > K).

### ZAHARA
**SHIFTING SANDS:** Buried Trap leaves marks in the sand. They catch whoever stands on them, GUARD + SKILL sets them all off, and Sand Step travels to them.

| Buttons | Move |
|---|---|
| H | DUNE SLASH |
| FORWARD + H | DESERT FANG |
| BACK + H | SAND STEP |
| DOWN + H | BURIED TRAP |
| UP + H | MIRAGE CLONE |
| JUMP, H | TORNADO CUT |
| L + H | SHIFT THE SANDS |

Combos: DUNE DANCE (J > U > H > SPACE); BURY AND BITE (DOWN + H > J > K); LOW ROAD (U > K > FORWARD + H).

### DRAEVEN
**BLOOD PACT:** Hits and counters earn blood energy, which empowers cuts and feeds his healing. GUARD + SKILL trades a little health for more. Healing is limited each round.

| Buttons | Move |
|---|---|
| H | CRIMSON SLASH |
| FORWARD + H | CRIMSON RUSH |
| BACK + H | SANGUINE COUNTER |
| DOWN + H | REAPER HOOK |
| UP + H | BLOOD CHAIN |
| JUMP, H | DARK HARVEST |
| L + H | PAY THE PRICE |

Combos: REAPING (J > U > H > SPACE); THE HOOK (J > K > DOWN + H); DRAG AND CUT (UP + H > J > K).

### MARINA
**TIDAL FLOW:** Each attack that runs into the next raises the tide: faster, fluid chains and jumps straight out of hits. Pause or get hit and it falls.

| Buttons | Move |
|---|---|
| H | AQUA THRUST |
| FORWARD + H | UNDERTOW |
| BACK + H | WHIRLPOOL GUARD |
| DOWN + H | WAVE SWEEP |
| UP + H | TIDAL LEAP |
| JUMP, H | OCEAN BREAKER |

Combos: RISING TIDE (J > U > H > SPACE); SWEEPING CURRENT (U > K > DOWN + H); OVER THE REEF (J > K > UP + H).

### ZERO
**ADAPTIVE COMBAT:** Studies attacks it has watched. Repeat the same one and it takes less from it. Data also sharpens its bolts and recharge. It never reads inputs.

| Buttons | Move |
|---|---|
| H | PLASMA JAB |
| FORWARD + H | SERVO DASH |
| BACK + H | LASER COUNTER |
| DOWN + H | CIRCUIT KICK |
| UP + H | SYSTEM LOCK |
| JUMP, H | PULSE CANNON |

Combos: CALCULATED (J > U > H > SPACE); ROTATION (J > K > DOWN + H); LOCK AND FIRE (UP + H > FORWARD + H > K).

## Changing a fighter
1. Edit the files in `characters/<id>/`. How much an attribute point is worth is set by `TUNING` in `fighters.ts`, and each fighter's health and damage scale is in `balance.ts`.
2. After changing timing, poses or looks, run `pnpm fit-boxes`, then `pnpm assets`. `pnpm test` fails while the boxes or the fighters' files are out of date.
3. Run `pnpm balance` to see the effect on win rates ([testing](testing.md)).

## Finished art files
`pnpm assets` writes `apps/web/public/assets/characters/<id>/`: per costume a sheet, portrait, HUD picture, face and select picture, plus `concept.png` and `manifest.json` (frame size, animations, timing). The game loads these files. Custom looks have no files and are painted in the background by a web worker.

## Stages
Eight world stages and three classics. Names, places and times of day are in `packages/shared/src/constants.ts`.

| Stage | Inspired by | Times of day |
|---|---|---|
| DRAGON'S PASSAGE | Great Wall, China | sunset, dawn, night |
| THE LOST KINGDOM | Petra, Jordan | sunset, night |
| ARENA OF CHAMPIONS | Colosseum, Rome | day, sunset, night |
| CLOUD KINGDOM | Machu Picchu, Peru | day, dawn |
| TEMPLE OF THE SUN | Chichen Itza, Mexico | day, sunset |
| MOONLIT SANCTUARY | Taj Mahal, India | night, dawn |
| HEAVENLY SUMMIT | Christ the Redeemer, Rio | sunset, day, night |
| FORGOTTEN EMPIRE | Angkor Wat, Cambodia | dusk, dawn |
| SAKURA TEMPLE | classic | sunset |
| NEON DISTRICT | classic | night |
| DRAGON ARENA | classic | night |

The landmarks are backdrops. The platforms where the fights happen are invented. World stages are drawn in `apps/web/src/game/worlds.ts` with the tools in `kit.ts`. Music and ambience are generated in `apps/web/src/lib/audio.ts`, with no sound files.

After changing a stage, run `pnpm assets:stages` with `pnpm dev:web` running. It writes the menu pictures to `apps/web/public/assets/stages/`. No test checks whether these are current.

## PLAYER 1 is the foundation
Her sprite is made from the artwork itself. `packages/sprites/scripts/cut-player1.py` cuts the head, hair, top, arms, trousers, sash and shoes out of `docs/reference/player1.webp` and writes them to `packages/sprites/src/player1art.ts`. Her idle stance is the picture's own pose. The HUD portrait and the CRIMSON NOVA fireball come from the same picture.

Every other fighter, and everything made in the creator, is built from her painted parts:

| File in `packages/sprites/src` | Job |
|---|---|
| `player1art.ts` | The cut parts and palette (generated) |
| `wardrobe.ts` | Restyles the parts. Cloth changes material but keeps its painted light and shade. New hair, armour, robes and gear are painted with the same outline and texture |
| `painted.ts` | Moves the parts with each pose |
| `poses.ts` | 213 frames per fighter |

- SLIM keeps her figure. ATHLETIC and HEAVY use a broader body.
- On a SLIM figure the BARE top is a chest wrap.
- The picture shows one angle, so every move uses that angle.
- To change how she is cut, edit the outlines in the script and run it from the repository root (needs Python with Pillow and numpy).

## Creating a fighter
1. CHARACTER CREATOR > upload a picture. Full body on a plain background works best.
2. The game measures skin, hair and clothing colours and makes a pixel portrait. It does **not** recognise garment or hair shapes: choose those yourself.
3. If a colour is off, open COLORS, choose a part and click it in the picture.
4. Pick a fighting style (one of the twelve fighters; this sets the stats and all moves), add costumes, save. Helmets, capes, wings and weapons are only looks.

## Using hand-made or AI-made art
1. SHEET > EXPORT SHEET gives a 2024 x 2960 PNG: 11 columns, 184 x 148 per frame, feet at x 78, y 141, facing right, transparent background.
2. Repaint it frame by frame. Keep every frame in its cell.
3. IMPORT SHEET. It replaces the ORIGINAL costume. Opponents see it when you are signed in.

Sheets of an older size no longer fit. The game shows the generated art instead. Export a new template and repaint it.

SEPARATE LAYERS exports base, clothing, hair and accessories as separate sheets. Each holds only the visible parts: there is no skin underneath the clothes. Frame order is in `packages/sprites/src/poses.ts`.

## Where files go
| Storage | Contents | Who can read |
|---|---|---|
| `references` bucket | Uploaded pictures | Only the owner and administrators |
| `sprites` bucket | Sheets and portraits | Everyone with the link, since opponents must load them |

Uploads are redrawn before saving, which removes location data. Guests' fighters stay in the browser.
