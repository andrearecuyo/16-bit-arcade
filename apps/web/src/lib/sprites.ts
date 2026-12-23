import player1Portrait from "../assets/player1-portrait.png";
import { FIGHTERS, type Appearance, type Archetype, type Loadout } from "@p1/shared";
import { COLS, FRAME_H, FRAME_W, buildAnims, layoutOf, renderPortrait, renderSheet, type AnimRef, type Raster } from "@p1/sprites";

export function toCanvas(r: Raster): HTMLCanvasElement { const c = document.createElement("canvas"); c.width = r.w; c.height = r.h; c.getContext("2d")!.putImageData(new ImageData(r.data, r.w, r.h), 0, 0); return c; }
export interface SpriteSet { canvas: HTMLCanvasElement; layout: AnimRef[]; frames: number }

const sets = new Map<string, SpriteSet>();
/** Sheets are generated on demand and the last few are kept. */
export function spriteSet(look: Appearance, kind: Archetype): SpriteSet {
  const key = kind + JSON.stringify(look); let s = sets.get(key);
  if (!s) { const sh = renderSheet(look, kind); s = { canvas: toCanvas(sh.raster), layout: sh.layout, frames: sh.frames }; if (sets.size > 14) sets.delete(sets.keys().next().value!); }
  else sets.delete(key);
  sets.set(key, s); return s;
}
const custom = new Map<string, Promise<HTMLImageElement | null>>();
export const loadImage = (url: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.crossOrigin = "anonymous"; const t = setTimeout(() => res(null), 8000); i.onload = () => { clearTimeout(t); res(i); }; i.onerror = () => { clearTimeout(t); res(null); }; i.src = url; });
export const sheetSize = (frames: number) => ({ w: COLS * FRAME_W, h: Math.ceil(frames / COLS) * FRAME_H });

/** The sheet to fight with: the player's own artwork when it loads and has the right size, the generated one otherwise. */
export async function spritesFor(l: Loadout): Promise<SpriteSet> {
  const made = spriteSet(l.appearance, l.archetype);
  if (!l.sheetUrl) return made;
  if (!custom.has(l.sheetUrl)) custom.set(l.sheetUrl, loadImage(l.sheetUrl));
  const img = await custom.get(l.sheetUrl)!, size = sheetSize(made.frames);
  if (!img || img.naturalWidth !== size.w || img.naturalHeight !== size.h) return made;
  const c = document.createElement("canvas"); c.width = size.w; c.height = size.h; c.getContext("2d")!.drawImage(img, 0, 0);
  return { canvas: c, layout: layoutOf(buildAnims(l.appearance, l.archetype)), frames: made.frames };
}

const portraits = new Map<string, string>();
export function portraitUrl(look: Appearance, kind: Archetype, size = 48): string {
  const key = size + kind + JSON.stringify(look); let u = portraits.get(key);
  if (!u) { u = toCanvas(renderPortrait(look, kind, size)).toDataURL(); if (portraits.size > 80) portraits.clear(); portraits.set(key, u); }
  return u;
}
/** PLAYER 1 keeps the face from the original reference picture. */
export const loadoutPortrait = (l: Loadout, size = 48) => l.portrait || (l.characterId === "player1" ? player1Portrait : "") || portraitUrl(l.appearance, l.archetype, size);
export { FIGHTERS };
