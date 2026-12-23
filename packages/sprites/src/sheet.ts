import { FIGHTERS, type Archetype, type Appearance, type MoveId } from "@p1/shared";
import { FRAME_H, FRAME_W, drawFighter, type Layer } from "./body.ts";
import { buildAnims, type Anim, type AnimName } from "./poses.ts";
import { Raster } from "./raster.ts";

export const COLS = 12;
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
/** Finds the head: the first rows that contain anything, centred on their pixels. */
function headAt(f: Raster, size: number): [number, number] {
  let top = 0; const filled = (y: number) => { let n = 0; for (let x = 0; x < f.w; x++) if (f.data[(y * f.w + x) * 4 + 3]) n++; return n; }; while (top < f.h - 1 && filled(top) < 5) top++;
  let sum = 0, n = 0; for (let y = top; y < top + 18; y++) for (let x = 0; x < f.w; x++) if (f.data[(y * f.w + x) * 4 + 3]) { sum += x; n++; }
  return [Math.round(sum / Math.max(1, n)) - Math.floor(size / 2), top - Math.max(2, Math.floor(size * 0.12))];
}
/** Head and shoulders, for the HUD and roster of fighters without an uploaded reference. */
export function renderPortrait(look: Appearance, kind: Archetype, size = 48): Raster {
  const f = renderFrame(look, kind, "idle", 0), out = new Raster(size, size), [x0, y0] = headAt(f, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const sx = x0 + x, sy = y0 + y, i = (sy * f.w + sx) * 4; if (f.data[i + 3]) out.set(x, y, [f.data[i], f.data[i + 1], f.data[i + 2]]); }
  return out;
}

/** Which frame shows for a fighter in state `act` after `f` ticks. Attack frames follow the real startup/active/recovery timing. */
export function frameAt(layout: AnimRef[], act: AnimName, f: number, kind: Archetype): number {
  const a = layout.find((x) => x.name === act) ?? layout[0];
  if (a.mode === "loop") return a.start + (Math.floor(f / a.every) % a.count);
  if (a.mode === "attack" && a.split) {
    const m = FIGHTERS[kind].moves[act as MoveId], [s, ac, r] = a.split, at = (t: number, n: number, len: number) => Math.min(n - 1, Math.floor((t / Math.max(1, len)) * n));
    if (f < m.startup) return a.start + at(f, s, m.startup);
    const active = Math.max(m.active, 6);
    if (f < m.startup + active) return a.start + s + at(f - m.startup, ac, active);
    return a.start + s + ac + at(f - m.startup - active, r, Math.min(20, m.recovery));
  }
  return a.start + Math.min(a.count - 1, Math.floor(f / a.every));
}
