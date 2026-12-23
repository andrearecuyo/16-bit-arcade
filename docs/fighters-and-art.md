# Fighters and art

## PLAYER 1 is the foundation
Her sprite is made from the artwork itself. `packages/sprites/scripts/cut-player1.py` cuts the head, hair, top, arms, trousers, sash and shoes out of `docs/reference/player1.webp` and writes them to `packages/sprites/src/player1art.ts`. Her idle stance is the picture's own pose. The HUD portrait and the CRIMSON NOVA fireball come from the same picture.

Every other fighter, and everything made in the creator, is built from her painted parts:

| File in `packages/sprites/src` | Job |
|---|---|
| `player1art.ts` | The cut parts and palette (generated) |
| `wardrobe.ts` | Restyles the parts. Cloth changes material but keeps its painted light and shade. New hair, armour, robes and gear are painted with the same outline and texture |
| `painted.ts` | Moves the parts with each pose |
| `poses.ts` | 139 poses per fighter |

- SLIM keeps her figure. ATHLETIC and HEAVY use a broader body.
- On a SLIM figure the BARE top is a chest wrap.
- The picture shows one angle, so every move uses that angle.
- To change how she is cut, edit the outlines in the script and run it from the repository root (needs Python with Pillow and numpy).

## Creating a fighter
1. CHARACTER CREATOR > upload a picture. Full body on a plain background works best.
2. The game measures skin, hair and clothing colours and makes a pixel portrait. It does **not** recognise garment or hair shapes: choose those yourself.
3. If a colour is off, open COLORS, choose a part and click it in the picture.
4. Pick a fighting style (this sets the stats and special move), add costumes, save.

## Using hand-made or AI-made art
1. SHEET > EXPORT SHEET gives a 1920 x 1536 PNG: 12 columns, 160 x 128 per frame, feet at x 66, y 121, facing right, transparent background.
2. Repaint it frame by frame. Keep every frame in its cell.
3. IMPORT SHEET. It replaces the ORIGINAL costume. Opponents see it when you are signed in.

SEPARATE LAYERS exports base, clothing, hair and accessories as separate sheets. Each holds only the visible parts: there is no skin underneath the clothes. Frame order is in `packages/sprites/src/poses.ts`.

## Where files go
| Storage | Contents | Who can read |
|---|---|---|
| `references` bucket | Uploaded pictures | Only the owner and administrators |
| `sprites` bucket | Sheets and portraits | Everyone with the link, since opponents must load them |

Uploads are redrawn before saving, which removes location data. Guests' fighters stay in the browser.
