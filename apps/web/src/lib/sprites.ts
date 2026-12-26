import player1Portrait from "../assets/player1-portrait.png";
import { ARCHETYPES, FIGHTERS, sanitizeAppearance, type Appearance, type Archetype, type Loadout } from "@p1/shared";
import { COLS, FRAME_H, FRAME_W, buildAnims, layoutOf, renderPortrait, renderSheet, type AnimRef, type Raster } from "@p1/sprites";
import { ART_VERSION } from "./stock.gen.ts";

export function toCanvas(r: Raster): HTMLCanvasElement { const c = document.createElement("canvas"); c.width = r.w; c.height = r.h; c.getContext("2d")!.putImageData(new ImageData(r.data, r.w, r.h), 0, 0); return c; }
export interface SpriteSet { canvas: HTMLCanvasElement; layout: AnimRef[]; frames: number }

/** Every built-in costume is a finished file, so the common case is a download and not a drawing job. */
export const stockUrl = (kind: Archetype, file: string) => `${import.meta.env.BASE_URL}assets/characters/${kind}/${file}.png?v=${ART_VERSION}`;
const keyOf = (look: Appearance, kind: Archetype) => kind + JSON.stringify(sanitizeAppearance(look));
const stock = new Map(ARCHETYPES.flatMap((k) => FIGHTERS[k].costumes.map((c) => [keyOf(c.appearance, k), c.id] as const)));
/** The built-in costume that looks exactly like this, if there is one. */
export const stockCostume = (look: Appearance, kind: Archetype) => stock.get(keyOf(look, kind));

const refs = (look: Appearance, kind: Archetype) => layoutOf(buildAnims(look, kind));
const countOf = (l: AnimRef[]) => l.at(-1)!.start + l.at(-1)!.count;
export const frameCount = (look: Appearance, kind: Archetype) => countOf(refs(look, kind));
/** Paints a sheet right here. Slow: only for exports and saving. */
export function spriteSet(look: Appearance, kind: Archetype): SpriteSet { const sh = renderSheet(look, kind); return { canvas: toCanvas(sh.raster), layout: sh.layout, frames: sh.frames }; }

let worker: Worker | null = null, job = 0; const waiting = new Map<number, { ok(c: HTMLCanvasElement): void; no(e: unknown): void }>();
function paint(look: Appearance, kind: Archetype): Promise<HTMLCanvasElement> {
  if (!worker) {
    worker = new Worker(new URL("./sheet.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; data: Uint8ClampedArray<ArrayBuffer>; w: number; h: number }>) => { const c = document.createElement("canvas"); c.width = e.data.w; c.height = e.data.h; c.getContext("2d")!.putImageData(new ImageData(e.data.data, e.data.w, e.data.h), 0, 0); waiting.get(e.data.id)?.ok(c); waiting.delete(e.data.id); };
    worker.onerror = (e) => { waiting.forEach((w) => w.no(e)); waiting.clear(); worker?.terminate(); worker = null; };
  }
  return new Promise((ok, no) => { const id = ++job; waiting.set(id, { ok, no }); worker!.postMessage({ id, look, kind }); });
}
const sets = new Map<string, Promise<SpriteSet>>();
/** The sheet for a look: its file when it is a built-in costume, otherwise drawn in the background. The last few are kept. */
export function loadSet(look: Appearance, kind: Archetype): Promise<SpriteSet> {
  const key = keyOf(look, kind); let s = sets.get(key);
  if (!s) {
    const layout = refs(look, kind), frames = countOf(layout), size = sheetSize(frames), id = stock.get(key);
    s = (async () => {
      if (id) { const im = await loadImage(stockUrl(kind, `sheet-${id}`)); if (im?.naturalWidth === size.w && im.naturalHeight === size.h) { const canvas = document.createElement("canvas"); canvas.width = size.w; canvas.height = size.h; canvas.getContext("2d")!.drawImage(im, 0, 0); return { canvas, layout, frames }; } }
      try { return { canvas: await paint(look, kind), layout, frames }; } catch { return spriteSet(look, kind); }
    })();
    if (sets.size > 9) sets.delete(sets.keys().next().value!);
  } else sets.delete(key);
  sets.set(key, s); return s;
}
const custom = new Map<string, Promise<HTMLImageElement | null>>();
export const loadImage = (url: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.crossOrigin = "anonymous"; const t = setTimeout(() => res(null), 8000); i.onload = () => { clearTimeout(t); res(i); }; i.onerror = () => { clearTimeout(t); res(null); }; i.src = url; });
export const sheetSize = (frames: number) => ({ w: COLS * FRAME_W, h: Math.ceil(frames / COLS) * FRAME_H });

/** The sheet to fight with: the player's own artwork when it loads and has the right size, the generated one otherwise. */
export async function spritesFor(l: Loadout): Promise<SpriteSet> {
  const made = await loadSet(l.appearance, l.archetype);
  if (!l.sheetUrl) return made;
  if (!custom.has(l.sheetUrl)) custom.set(l.sheetUrl, loadImage(l.sheetUrl));
  const img = await custom.get(l.sheetUrl)!, size = sheetSize(made.frames);
  if (!img || img.naturalWidth !== size.w || img.naturalHeight !== size.h) return made;
  const c = document.createElement("canvas"); c.width = size.w; c.height = size.h; c.getContext("2d")!.drawImage(img, 0, 0);
  return { canvas: c, layout: made.layout, frames: made.frames };
}

const portraits = new Map<string, string>();
export function portraitUrl(look: Appearance, kind: Archetype, size = 48): string {
  const id = stockCostume(look, kind); if (id && (size === 48 || size === 36)) return stockUrl(kind, `${size === 36 ? "hud" : "portrait"}-${id}`);
  const key = size + kind + JSON.stringify(look); let u = portraits.get(key);
  if (!u) { u = toCanvas(renderPortrait(look, kind, size)).toDataURL(); if (portraits.size > 80) portraits.clear(); portraits.set(key, u); }
  return u;
}
/** PLAYER 1 keeps the face from the original reference picture. */
export const loadoutPortrait = (l: Loadout, size = 48) => l.portrait || (l.characterId === "player1" && stockCostume(l.appearance, l.archetype) === "original" ? player1Portrait : "") || portraitUrl(l.appearance, l.archetype, size);
export { FIGHTERS };
