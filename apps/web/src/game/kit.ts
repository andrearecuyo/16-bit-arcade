import type Phaser from "phaser";
import { STAGE_W, VIEW_H, VIEW_W } from "@p1/shared";
import { R, canvas, disc, hexRgb, rng, type Ctx } from "./paint.ts";

/** The pieces stages are built from: painted layers and small moving parts. */
export const FLOOR = 236;
export interface Layer { f: number; canvas: HTMLCanvasElement }
/** `front` layers pass in front of the fighters, low enough never to hide them. */
export interface StageArt { layers: Layer[]; front?: Layer[]; animate(s: Phaser.Scene): void; light: number }
/** Wide enough to cover the view at this parallax factor. */
export const W = (f: number) => Math.ceil(VIEW_W + (STAGE_W - VIEW_W) * f);
export type Grade = readonly [r: number, g: number, b: number];
/** Paints one layer. `grade` multiplies its colours, which is how one painting serves several times of day. */
export function layer(f: number, draw: (c: Ctx, w: number) => void, grade?: Grade): Layer {
  const cv = canvas(W(f), VIEW_H, (c) => { draw(c, W(f)); if (!grade) return; const im = c.getImageData(0, 0, W(f), VIEW_H), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] *= grade[0]; d[i + 1] *= grade[1]; d[i + 2] *= grade[2]; } c.putImageData(im, 0, 0); });
  return { f, canvas: cv };
}
/** Pins an object to a parallax layer. */
export const on = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T, f: number, d: number) => { o.setScrollFactor(f, 1); o.setDepth(d); return o; };

// ---------- painting ----------
export type Pal = readonly [dark: string, mid: string, light: string, high: string];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixHex = (a: string, b: string, t: number) => { const p = hexRgb(a), q = hexRgb(b); return "#" + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, "0")).join(""); };
export const at = (pts: readonly (readonly [number, number])[], t: number) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return lerp(u, v, (t - a) / (b - a || 1)); } return pts[pts.length - 1][1]; };
/** Courses of cut stone. */
export function stone(c: Ctx, x: number, y: number, w: number, h: number, [dark, mid, light, high]: Pal, seed: number, bh = 7, bw = 14) {
  R(c, dark, x, y, w, h); const r = rng(seed), low = mixHex(dark, mid, 0.55), up = mixHex(mid, light, 0.5); let n = 0;
  for (let yy = y; yy < y + h; yy += bh, n++) for (let xx = x - (n % 2) * bw * 0.5; xx < x + w; ) { const l = bw * (0.7 + r() * 0.6), a = Math.max(xx, x), b = Math.min(xx + l - 1, x + w), hh = Math.min(bh - 1, y + h - yy), t = r(); if (b > a) { R(c, t > 0.72 ? up : t < 0.2 ? low : mid, a, yy, b - a, hh); R(c, light, a, yy, b - a, 1); if (t > 0.9) R(c, high, a, yy, (b - a) * 0.6, 1); if (r() > 0.55) R(c, low, a + r() * (b - a - 2), yy + 1 + r() * (hh - 2), 2, 1); } xx += l; }
}
/** Darkens or lightens one side, so a block reads as solid. */
export const shade = (c: Ctx, x: number, y: number, w: number, h: number, rgb: string, a0: number, a1: number) => { for (let i = 0; i < w; i += 2) R(c, `rgba(${rgb},${lerp(a0, a1, i / w)})`, x + i, y, Math.min(2, w - i), h); };
export const haze = (c: Ctx, w: number, y0: number, y1: number, rgb: string, a: number) => { for (let y = y0; y < y1; y += 2) R(c, `rgba(${rgb},${(a * (y - y0)) / (y1 - y0)})`, 0, y, w, 2); };
export function arch(c: Ctx, col: string, x: number, y: number, w: number, h: number, point = 0) { const r = w / 2; for (let j = 0; j < h; j++) { const k = Math.min(1, j / (r + point)), ww = j < r + point ? r * (point ? Math.pow(k, 0.62) : Math.sqrt(1 - (1 - k) ** 2)) : r; R(c, col, x + r - ww, y + j, ww * 2, 1); } }
/** A round body: half width by height, lit from the right. */
export function lathe(c: Ctx, cx: number, top: number, h: number, hw: number, pts: readonly (readonly [number, number])[], [dark, mid, light, high]: Pal, o: { rib?: number; jag?: number; lit?: 1 | -1 } = {}) {
  const lit = o.lit ?? 1;
  for (let j = 0; j < h; j++) {
    const wd = hw * at(pts, j / h) + (o.jag && o.rib ? ((j % o.rib) / o.rib) * o.jag : 0); if (wd < 0.5) { R(c, light, cx, top + j, 1, 1); continue; }
    const rib = !!o.rib && j % o.rib === o.rib - 1;
    for (let x = -Math.round(wd); x < Math.round(wd); x++) { const u = (x / wd) * lit + (((x + j) & 1) ? 0.07 : -0.07); R(c, rib ? dark : u < -0.5 ? dark : u < 0.1 ? mid : u < 0.66 ? light : high, cx + x, top + j, 1, 1); }
  }
}
export function column(c: Ctx, x: number, y: number, w: number, h: number, [dark, mid, light, high]: Pal, flute = true) { R(c, dark, x - 1, y, w + 2, h); R(c, mid, x, y, w, h); R(c, light, x + w * 0.45, y, w * 0.4, h); R(c, high, x + w * 0.62, y, 1, h); if (flute) for (let i = 2; i < w; i += 3) R(c, dark + "88", x + i, y, 1, h); for (const [yy, k] of [[y - 4, 3], [y, 1], [y + h - 4, 2]]) { R(c, dark, x - k - 1, yy, w + k * 2 + 2, 5); R(c, light, x - k, yy, w + k * 2, 3); R(c, high, x - k, yy, w + k * 2, 1); } }
export function puff(c: Ctx, x: number, y: number, w: number, h: number, cols: readonly string[], seed: number) { for (const [i, col] of cols.entries()) { const r = rng(seed); for (let k = 0; k < 9; k++) { const u = r(), q = Math.sin(u * 3.1); disc(c, col, x + u * w, y - q * h * 0.5 * r() - i * h * 0.13, (h * (0.28 + q * 0.34)) * (1 - i * 0.2), h * (0.22 + q * 0.26) * (1 - i * 0.2)); } } }
/** Leaves: clumps of discs from dark to light with single lit pixels on top. */
export function leaves(c: Ctx, x: number, y: number, w: number, h: number, cols: readonly string[], seed: number, n = 14, s = 7) { for (const [i, col] of cols.entries()) { const r = rng(seed); for (let k = 0; k < n; k++) { const px = x + r() * w, py = y + r() * h, q = s * (0.6 + r() * 0.7); disc(c, col, px - i * 1.2, py - i * 2, q * (1 - i * 0.22), q * 0.8 * (1 - i * 0.22)); } } const r = rng(seed + 5); for (let k = 0; k < n * 7; k++) R(c, cols[cols.length - 1 - (k % 2)], x - s * 0.7 + r() * (w + s * 1.4), y - s + r() * (h + s), 1, 1); }
export function palm(c: Ctx, x: number, base: number, h: number, lean: number, cols: Pal, trunk: Pal, seed = 1) { let tx = x; for (let j = 0; j < h; j++) { const t = j / h; tx = x + lean * t * t; const w = lerp(6, 3, t); R(c, trunk[0], tx - 1, base - j, w + 2, 1); R(c, j % 5 ? trunk[1] : trunk[0], tx, base - j, w, 1); R(c, trunk[2], tx + w * 0.6, base - j, 1, 1); } const r = rng(seed), y = base - h; for (let i = 0; i < 11; i++) { const a = -0.35 + (i / 10) * 3.8, l = 26 + r() * 12; for (let d = 0; d < l; d++) { const t = d / l, px = tx + Math.cos(a) * d, py = y - Math.sin(a) * d * 0.7 + t * t * 22, th = Math.sin(t * 3) * 5; R(c, cols[0], px, py, 2, th + 1); R(c, cols[1 + (i % 2)], px, py, 1, th); if (d % 3 === 0) R(c, cols[3], px, py, 1, 1); } } }
/** Copies what is above `y` upside down below it, broken into ripples. */
export function mirror(c: Ctx, x: number, y: number, w: number, h: number, squash: number, tint: string) { const src = document.createElement("canvas"); src.width = w; src.height = Math.ceil(h * squash); src.getContext("2d")!.drawImage(c.canvas, x, y - h * squash, w, h * squash, 0, 0, w, h * squash); for (let j = 0; j < h; j++) c.drawImage(src, 0, Math.max(0, Math.floor(src.height - 1 - j * squash)), w, 1, x + Math.round(Math.sin(j * 1.3) * (j / h) * 2.4), y + j, w, 1); c.save(); c.fillStyle = tint; c.fillRect(x, y, w, h); c.restore(); }
/** Perspective paving: courses get taller towards the viewer. */
export function paving(c: Ctx, w: number, y0: number, [dark, mid, light, high]: Pal, seed: number, o: { size?: number; wear?: number; accent?: string } = {}) {
  R(c, dark, 0, y0, w, VIEW_H - y0); const r = rng(seed); let y = y0, n = 0; const low = mixHex(dark, mid, 0.6), up = mixHex(mid, light, 0.4);
  while (y < VIEW_H) { const h = 5 + n * 3, bw = (o.size ?? 34) + n * 12; for (let x = -((n * 23) % bw); x < w; ) { const l = bw * (0.75 + r() * 0.5), t = r(); R(c, o.accent && t > 0.93 ? o.accent : t > 0.68 ? up : t < 0.25 ? low : mid, x, y, l - 1, h - 1); R(c, light, x, y, l - 1, 1); if (t > 0.8) R(c, high, x + 1, y, l * 0.5, 1); for (let k = 0; k < (o.wear ?? 4); k++) R(c, k % 2 ? low : up, x + r() * l, y + 1 + r() * (h - 3), 2 + r() * 5, 1); x += l; } y += h; n++; }
  for (let y = y0; y < y0 + 8; y++) R(c, `rgba(10,4,20,${0.4 - (y - y0) * 0.05})`, 0, y, w, 1);
}

// ---------- moving parts ----------
const tex = (s: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void) => { if (!s.textures.exists(key)) s.textures.addCanvas(key, canvas(w, h, draw)); return key; };
/** A strip of cloud or mist that slides past for ever. */
export function drift(s: Phaser.Scene, key: string, o: { y: number; h: number; f: number; depth: number; speed: number; alpha?: number }, draw: (c: Ctx, w: number, h: number) => void) {
  const w = 512, t = tex(s, key, w, o.h, (c) => { draw(c, w, o.h); }), a = on(s.add.tileSprite(0, o.y, W(o.f), o.h, t).setOrigin(0), o.f, o.depth).setAlpha(o.alpha ?? 1);
  s.events.on("update", (_t: number, dt: number) => { a.tilePositionX += (o.speed * dt) / 1000; }); return a;
}
/** Clouds that wrap round the edge of their strip without a seam. */
export const cloudStrip = (cols: readonly string[], n: number, size: number, seed: number) => (c: Ctx, w: number, h: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = (i / n) * w + r() * 30, l = size * (0.7 + r() * 0.8), hh = Math.min(h * 0.8, size * (0.24 + r() * 0.2)), y = h - 3 - r() * (h - hh) * 0.5, q = seed + i * 7; puff(c, x, y, l, hh, cols, q); puff(c, x - w, y, l, hh, cols, q); } };
export function flames(s: Phaser.Scene, x: number, y: number, f: number, depth: number, k = 1, tint = [0xfff0a0, 0xffb030, 0xff6020, 0xd02818], glow = 0xff7020) {
  on(s.add.particles(x, y, "px", { x: { min: -5 * k, max: 5 * k }, lifespan: { min: 240, max: 600 }, speedY: { min: -60 * k, max: -24 * k }, speedX: { min: -7, max: 7 }, scale: { start: 2.4 * k, end: 0.3 }, tint, frequency: 26, blendMode: "ADD" }), f, depth);
  const g = on(s.add.image(x, y - 6, "glow"), f, depth - 1).setTint(glow).setBlendMode("ADD").setScale(2.4 * k); s.time.addEvent({ delay: 80, loop: true, callback: () => g.setAlpha(0.32 + Math.random() * 0.15) });
}
/** Cloth in the wind: eight drawings of a flag or a hanging banner. */
export function cloth(s: Phaser.Scene, key: string, o: { x: number; y: number; w: number; h: number; f: number; depth: number; hang?: boolean; cols: Pal; mark?: (c: Ctx, w: number, h: number) => void }) {
  const N = 8, fw = o.w + 8, fh = o.h + 10;
  if (!s.textures.exists(key)) {
    const plain = canvas(o.w, o.h, (c) => { R(c, o.cols[1], 0, 0, o.w, o.h); R(c, o.cols[3], 0, 0, o.w, 1); R(c, o.cols[3], 0, o.h - 2, o.w, 1); if (o.hang) { R(c, o.cols[3], 0, 0, 1, o.h); R(c, o.cols[3], o.w - 1, 0, 1, o.h); } o.mark?.(c, o.w, o.h); });
    const t = s.textures.addCanvas(key, canvas(fw * N, fh, (c) => { for (let n = 0; n < N; n++) { const p = (n / N) * 6.283, L = o.hang ? o.h : o.w; for (let i = 0; i < L; i++) { const a = (i / L) * (o.hang ? 2.4 : 4), wv = Math.sin(i * (o.hang ? 0.1 : 0.22) - p) * a, sl = Math.cos(i * (o.hang ? 0.1 : 0.22) - p); if (o.hang) { c.drawImage(plain, 0, i, o.w, 1, n * fw + 4 + Math.round(wv), 4 + i, o.w, 1); if (sl < -0.4) R(c, "rgba(20,0,20,.25)", n * fw + 4 + Math.round(wv), 4 + i, o.w, 1); } else { c.drawImage(plain, i, 0, 1, o.h, n * fw + 4 + i, 5 + Math.round(wv), 1, o.h); if (sl < -0.3) R(c, "rgba(20,0,20,.28)", n * fw + 4 + i, 5 + Math.round(wv), 1, o.h); } } } }))!;
    for (let n = 0; n < N; n++) t.add(n, 0, n * fw, 0, fw, fh);
  }
  const im = on(s.add.image(o.x - 4, o.y - 5, key, 0).setOrigin(0), o.f, o.depth); let n = Math.floor(o.x) % N; s.time.addEvent({ delay: 90, loop: true, callback: () => im.setFrame((n = (n + 1) % N)) }); return im;
}
export function birds(s: Phaser.Scene, col: number, y: number, n = 5, f = 0.06, depth = -47) { for (let i = 0; i < n; i++) for (const m of [0, 1]) { const b = on(s.add.rectangle(-40 - i * 12 + m * 3, y + (i % 2) * 7 + (i % 3) * 3, 4, 1, col).setOrigin(m, 0.5), f, depth); s.tweens.add({ targets: b, x: "+=620", duration: 36000, repeat: -1, delay: i * 240, repeatDelay: 7000 }); s.tweens.add({ targets: b, angle: { from: m ? 24 : -24, to: m ? -20 : 20 }, duration: 240 + i * 12, yoyo: true, repeat: -1 }); } }
export function motes(s: Phaser.Scene, tint: number[], o: { f?: number; depth?: number; every?: number; vx?: [number, number]; vy?: [number, number]; from?: "top" | "bottom" | "left" | "all"; scale?: [number, number]; add?: boolean; alpha?: number; life?: number }) {
  const [vx0, vx1] = o.vx ?? [-20, 20], [vy0, vy1] = o.vy ?? [-12, 12], from = o.from ?? "all", life = o.life ?? 6000;
  on(s.add.particles(0, 0, "px", { x: from === "left" ? -8 : { min: -40, max: VIEW_W + 100 }, y: from === "top" ? -6 : from === "bottom" ? VIEW_H + 4 : { min: 30, max: 262 }, lifespan: life, speedX: { min: vx0, max: vx1 }, speedY: { min: vy0, max: vy1 }, scale: { min: (o.scale ?? [0.4, 1])[0], max: (o.scale ?? [0.4, 1])[1] }, rotate: { start: 0, end: 360 }, tint, frequency: o.every ?? 120, advance: life, alpha: from === "all" ? { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) * (o.alpha ?? 0.8) } : (o.alpha ?? 0.9), blendMode: o.add ? "ADD" : "NORMAL" }), o.f ?? 0.6, o.depth ?? 40);
}
/** Shafts of light from the top of the picture. */
export function rays(s: Phaser.Scene, key: string, x: number, tint: number, f: number, depth: number, alpha = 0.2, n = 5) { const t = tex(s, key, 90, 200, (c) => { for (let y = 0; y < 200; y++) { const w = 12 + y * 0.2; R(c, `rgba(255,255,255,${0.9 * (1 - y / 200)})`, 74 - y * 0.32 - w / 2, y, w, 1); } }); for (let i = 0; i < n; i++) { const im = on(s.add.image(x + i * 46, 18, t).setOrigin(0.5, 0), f, depth).setTint(tint).setBlendMode("ADD").setAlpha(alpha).setScale(1 + (i % 3) * 0.35, 1); s.tweens.add({ targets: im, alpha: alpha * 0.35, duration: 2600 + i * 700, yoyo: true, repeat: -1, ease: "Sine.inOut" }); } }
export function glow(s: Phaser.Scene, x: number, y: number, tint: number, scale: number, f: number, depth: number, a = 0.3, to = a * 0.6, ms = 2400) { const g = on(s.add.image(x, y, "glow"), f, depth).setTint(tint).setBlendMode("ADD").setScale(scale).setAlpha(a); s.tweens.add({ targets: g, alpha: to, duration: ms, yoyo: true, repeat: -1, ease: "Sine.inOut" }); return g; }
/** Falling water: a bright strip whose streaks run down, with spray at the foot. */
export function waterfall(s: Phaser.Scene, key: string, x: number, y: number, w: number, h: number, f: number, depth: number) { const t = tex(s, key, w, 64, (c) => { const r = rng(x); for (let i = 0; i < w; i++) for (let j = 0; j < 64; ) { const l = 4 + Math.floor(r() * 9); R(c, ["#a8d0e0", "#d0ecf4", "#ffffff", "#88b8d0"][Math.floor(r() * 4)], i, j, 1, l); j += l; } }), a = on(s.add.tileSprite(x, y, w, h, t).setOrigin(0), f, depth); s.events.on("update", (_t: number, dt: number) => { a.tilePositionY -= dt * 0.075; }); on(s.add.particles(x + w / 2, y + h, "px", { x: { min: -w, max: w }, lifespan: 700, speedY: { min: -18, max: -4 }, speedX: { min: -14, max: 14 }, alpha: { start: 0.5, end: 0 }, scale: { start: 1.4, end: 2.4 }, tint: 0xe8f8ff, frequency: 60 }), f, depth); }
/** Slow glints on still water. */
export function glints(s: Phaser.Scene, x0: number, x1: number, y0: number, y1: number, f: number, depth: number, tint: number, n = 16) { for (let i = 0; i < n; i++) { const g = on(s.add.rectangle(x0 + ((i * 97) % 100) / 100 * (x1 - x0), y0 + ((i * 41) % 100) / 100 * (y1 - y0), 5 + (i % 4) * 4, 1, tint, 0.7), f, depth); s.tweens.add({ targets: g, alpha: 0, x: "+=5", duration: 900 + (i % 5) * 320, yoyo: true, repeat: -1, delay: i * 130 }); } }
