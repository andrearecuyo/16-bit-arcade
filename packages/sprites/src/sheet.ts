import { FIGHTERS, frameIndex, type Archetype, type Appearance } from "@p1/shared";
import { FRAME_H, FRAME_W, drawFighter, type Layer } from "./body.ts";
import { buildAnims, type Anim, type AnimName } from "./poses.ts";
import { Raster } from "./raster.ts";

export const COLS = 11;
export interface AnimRef { name: AnimName; start: number; count: number; mode: Anim["mode"]; every: number; split?: [number, number, number] }
/** Same order and frame counts for every fighter, so a sheet painted by hand or by another tool drops in. */
export function layoutOf(anims: Anim[]): AnimRef[] { let start = 0; return anims.map((a) => { const r = { name: a.name, start, count: a.frames.length, mode: a.mode, every: a.every, split: a.split }; start += a.frames.length; return r; }); }

export interface Sheet { raster: Raster; layout: AnimRef[]; frames: number }
export function renderSheet(look: Appearance, kind: Archetype, layers?: ReadonlySet<Layer>): Sheet {
  const anims = buildAnims(look, kind), poses = anims.flatMap((a) => a.frames);
  const raster = new Raster(COLS * FRAME_W, Math.ceil(poses.length / COLS) * FRAME_H);
  poses.forEach((p, i) => { const f = new Raster(FRAME_W, FRAME_H); drawFighter(f, look, p, layers); raster.blit(f, (i % COLS) * FRAME_W, Math.floor(i / COLS) * FRAME_H); });
  return { raster, layout: layoutOf(anims), frames: poses.length };
}
export function renderFrame(look: Appearance, kind: Archetype, name: AnimName, i = 0): Raster {
  const a = buildAnims(look, kind).find((x) => x.name === name)!, r = new Raster(FRAME_W, FRAME_H);
  drawFighter(r, look, a.frames[i % a.frames.length]); return r;
}
/** Wings, horns and weapons must not count as the head. */
const plain = (look: Appearance): Appearance => ({ ...look, back: "none", helm: "none", weapon: "none" });
/** Finds the head: the first rows that contain anything, centred on their pixels. */
function headAt(f: Raster, size: number): [number, number] {
  let top = 0; const filled = (y: number) => { let n = 0; for (let x = 0; x < f.w; x++) if (f.data[(y * f.w + x) * 4 + 3]) n++; return n; }; while (top < f.h - 1 && filled(top) < 5) top++;
  let sum = 0, n = 0; for (let y = top; y < top + 18; y++) for (let x = 0; x < f.w; x++) if (f.data[(y * f.w + x) * 4 + 3]) { sum += x; n++; }
  return [Math.round(sum / Math.max(1, n)) - Math.floor(size / 2), top - Math.max(2, Math.floor(size * 0.12))];
}
/** Head and shoulders, for the HUD and roster of fighters without an uploaded reference. */
export function renderPortrait(look: Appearance, kind: Archetype, size = 48): Raster {
  const f = renderFrame(look, kind, "idle", 0), out = new Raster(size, size), [x0, y0] = headAt(renderFrame(plain(look), kind, "idle", 0), size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const sx = x0 + x, sy = y0 + y, i = (sy * f.w + sx) * 4; if (f.data[i + 3]) out.set(x, y, [f.data[i], f.data[i + 1], f.data[i + 2]]); }
  return out;
}

/** The idle animation seen from close by: one row of square portraits. */
export function renderFace(look: Appearance, kind: Archetype, size = 48): Raster {
  const n = buildAnims(look, kind).find((a) => a.name === "idle")!.frames.length, out = new Raster(size * n, size); const [x0, y0] = headAt(renderFrame(plain(look), kind, "idle", 0), size);
  for (let k = 0; k < n; k++) { const f = renderFrame(look, kind, "idle", k); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = ((y0 + y) * f.w + x0 + x) * 4; if (x0 + x >= 0 && y0 + y >= 0 && y0 + y < f.h && f.data[i + 3]) out.set(k * size + x, y, [f.data[i], f.data[i + 1], f.data[i + 2]]); } }
  return out;
}
/** A fingerprint of what a fighter looks like: a few telling frames in every costume. Tells when exported files are stale. */
export function artKey(kind: Archetype): string {
  let h = 2166136261; const eat = (v: number) => { h = Math.imul(h ^ v, 16777619) >>> 0; };
  for (const c of FIGHTERS[kind].costumes) { const anims = buildAnims(c.appearance, kind); eat(anims.reduce((n, a) => n + a.frames.length, 0)); for (const ch of JSON.stringify(anims)) eat(ch.charCodeAt(0)); for (const a of ["idle", "sp", "ult"] as const) { const d = renderFrame(c.appearance, kind, a, 3).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) eat((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); } }
  return h.toString(16);
}

/** Which frame shows for a fighter in state `act` after `f` ticks. Attack frames follow the real startup/active/recovery timing. */
export function frameAt(layout: AnimRef[], act: AnimName, f: number, kind: Archetype): number {
  const a = layout.find((x) => x.name === act) ?? layout[0];
  return a.start + frameIndex(a, act, f, kind);
}
