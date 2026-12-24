import Phaser from "phaser";
import { VIEW_W, type Element } from "@p1/shared";
import { FLOOR } from "./kit.ts";
import type { Palette, VFXManager } from "./vfx.ts";

/** The set piece of each ultimate: drawn fresh every frame behind and in front of the two fighters. */
interface Scene { vfx: VFXManager; i: number; element: Element; t: number; len: number; k: number; pal: Palette; me: Phaser.GameObjects.Sprite; foe: Phaser.GameObjects.Sprite; back: Phaser.GameObjects.Graphics; front: Phaser.GameObjects.Graphics }
type G = Phaser.GameObjects.Graphics;
const TAU = Math.PI * 2;
const poly = (g: G, c: number, a: number, pts: [number, number][]) => g.fillStyle(c, a).fillPoints(pts.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
/** A wing as a fan of blades. */
const wing = (g: G, x: number, y: number, dir: number, spread: number, pal: Palette, flap: number) => {
  for (let n = 0; n < 7; n++) { const a = -1.25 + n * 0.27 + flap, l = spread * (1 - Math.abs(n - 2) * 0.09), tx = x + dir * Math.cos(a) * l, ty = y + Math.sin(a) * l; poly(g, n % 2 ? pal.light : pal.main, 0.75, [[x, y - 6], [tx, ty], [x + dir * Math.cos(a + 0.16) * l * 0.7, y + Math.sin(a + 0.16) * l * 0.7], [x, y + 8]]); g.lineStyle(1, pal.core, 0.7).lineBetween(x, y, tx, ty); }
};
const bolt = (g: G, pal: Palette, x0: number, y0: number, x1: number, y1: number, seed: number) => {
  let px = x0, py = y0; for (let n = 1; n <= 7; n++) { const k = n / 7, x = x0 + (x1 - x0) * k + (n < 7 ? (((seed * 37 + n * 53) % 31) - 15) : 0), y = y0 + (y1 - y0) * k; g.lineStyle(4, pal.main, 0.7).lineBetween(px, py, x, y); g.lineStyle(1, 0xffffff, 1).lineBetween(px, py, x, y); px = x; py = y; }
};
/** A serpent along a path: bright belly, dark back, a head with horns. */
const serpent = (g: G, pal: Palette, at: (u: number) => [number, number], head: number) => {
  for (let n = 40; n >= 0; n--) { const [x, y] = at(head - n * 0.055), r = 9 - n * 0.17; g.fillStyle(n % 4 < 2 ? pal.main : pal.light, 0.9).fillCircle(x, y, r); if (n % 3 === 0) poly(g, pal.dark, 0.9, [[x - 3, y - r], [x, y - r - 7], [x + 3, y - r]]); }
  const [x, y] = at(head), [bx] = at(head - 0.12), d = x >= bx ? 1 : -1; poly(g, pal.light, 1, [[x - d * 8, y - 12], [x + d * 18, y - 3], [x + d * 6, y + 2], [x + d * 16, y + 9], [x - d * 8, y + 11]]); g.fillStyle(0xffffff, 1).fillRect(x + d * 3 - 1, y - 6, 3, 3); g.lineStyle(2, pal.core, 1).lineBetween(x - d * 4, y - 11, x - d * 18, y - 22).lineBetween(x + d, y - 11, x - d * 9, y - 24);
};

export function drawFinish({ vfx, i, element, t, len, k, pal, me, foe, back, front }: Scene) {
  const fx = foe.x, fy = foe.y - 46, mx = me.x, my = me.y - 46, cam = vfx.scene.cameras.main.scrollX, fade = Math.min(1, t / 10, (len - t) / 10);
  switch (element) {
    case "nova": break;
    case "shadow": {
      for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU + t * 0.035, x = fx + Math.cos(a) * 78, y = fy + Math.sin(a) * 26 + 40; if (t > n * 6 && t % 12 === n * 2) vfx.ghost(i, me.setPosition(x, y).setFlipX(x > fx), 0x2a1050, 0.85 * fade, 300); front.fillStyle(0xc080ff, fade).fillRect(x - 6, y - 66, 3, 2).fillRect(x + 2, y - 66, 3, 2); }
      for (let n = 0; n < Math.min(34, t); n++) { const a = n * 2.39, r = 130 - ((t * 3 + n * 17) % 100), x = fx + Math.cos(a) * r, y = fy + Math.sin(a) * r * 0.6; front.lineStyle(2, n % 3 ? pal.main : pal.core, 0.8 * fade).lineBetween(x, y, x - Math.cos(a) * 13, y - Math.sin(a) * 8); }
      if (k > 0.82) for (const d of [-1, 1]) { front.lineStyle(9, 0x12001c, 0.95).lineBetween(fx - 120, fy - 90 * d, fx + 120, fy + 90 * d); front.lineStyle(3, pal.main, 1).lineBetween(fx - 120, fy - 90 * d, fx + 120, fy + 90 * d); }
      break;
    }
    case "stone": {
      const g = Math.min(1, t / 40); back.lineStyle(2, pal.light, 0.9 * fade); for (let n = -5; n <= 5; n++) back.lineBetween(fx, FLOOR, fx + n * 26 * g, FLOOR + (Math.abs(n) % 3) * 4 + 2);
      for (const [dx, h, w] of [[-92, 62, 24], [-58, 96, 18], [66, 108, 22], [100, 70, 20]]) { const up = h * Math.min(1, t / 36) * fade, x = fx + dx; poly(back, 0x4c3420, 1, [[x - w / 2, FLOOR], [x - w * 0.34, FLOOR - up], [x + w * 0.3, FLOOR - up * 0.86], [x + w / 2, FLOOR]]); poly(back, 0x7c5830, 1, [[x, FLOOR], [x - w * 0.34, FLOOR - up], [x + w * 0.3, FLOOR - up * 0.86]]); }
      if (k > 0.52) { const up = Math.min(1, (k - 0.52) / 0.2), top = FLOOR - 190 * up, x = fx - 2; poly(back, 0x3c2818, fade, [[x - 26, FLOOR], [x - 20, top + 34], [x + 20, top + 34], [x + 26, FLOOR]]); for (let n = 0; n < 4; n++) { back.fillStyle(0x7c5830, fade).fillRect(x - 30 + n * 15, top, 14, 30 + (n % 2) * 4); back.fillStyle(0xa88050, fade).fillRect(x - 30 + n * 15, top, 14, 5); } back.fillStyle(0x6c4828, fade).fillRect(x + 26, top + 22, 15, 24); back.lineStyle(2, pal.main, 0.8 * fade).lineBetween(x - 12, top + 40, x + 6, top + 120); if (t % 2 === 0) vfx.dust(x + (Math.random() - 0.5) * 60, FLOOR - 4, 4, pal.main); }
      break;
    }
    case "fire": {
      const flap = Math.sin(t * 0.22) * 0.18; if (k < 0.86) for (const d of [-1, 1]) wing(back, mx, my - 8, d, 62 * Math.min(1, t / 18), pal, flap);
      if (k > 0.45) { const q = (k - 0.45) / 0.55, x = fx - 40 + q * 40, y = 16 + q * q * (fy - 16); for (const d of [-1, 1]) wing(back, x, y, d, 130 - q * 30, pal, flap * 1.6); poly(back, pal.light, 0.85, [[x - 12, y - 8], [x, y - 34], [x + 12, y - 8], [x + 4, y + 26], [x - 4, y + 26]]); poly(back, pal.core, 0.95, [[x - 4, y - 34], [x + 10, y - 40], [x + 3, y - 30]]); for (let n = -2; n <= 2; n++) back.lineStyle(3, pal.main, 0.8).lineBetween(x, y + 20, x + n * 16, y + 62 + Math.sin(t * 0.3 + n) * 6); if (t % 2 === 0) vfx.burst(x, y, [pal.main, pal.light], 4, 90, 460); }
      break;
    }
    case "ice": {
      const r = Math.min(1, t / 46) * 96; back.fillStyle(0x9fe0ff, 0.28 * fade).fillEllipse(fx, FLOOR + 1, r * 2, r * 0.3); back.lineStyle(2, 0xffffff, 0.8 * fade).strokeEllipse(fx, FLOOR + 1, r * 2, r * 0.3);
      const g = Math.max(0, Math.min(1, (t - 30) / 40)); if (k < 0.86) for (const [dx, h, w] of [[-30, 92, 20], [28, 100, 20], [-12, 116, 16], [14, 76, 18], [-44, 50, 16], [44, 56, 14]]) { const up = h * g; poly(front, 0x80c8f0, 0.42, [[fx + dx - w / 2, FLOOR], [fx + dx * 1.25, FLOOR - up], [fx + dx + w / 2, FLOOR]]); front.lineStyle(1, 0xffffff, 0.8).lineBetween(fx + dx * 1.25, FLOOR - up, fx + dx, FLOOR); }
      if (k > 0.66) { front.lineStyle(2, 0xffffff, 0.95); for (let n = 0; n < 9; n++) { const a = n * 0.7, l = (k - 0.66) * 260; front.lineBetween(fx, fy, fx + Math.cos(a) * l * 0.5, fy + Math.sin(a) * l * 0.4).lineBetween(fx + Math.cos(a) * l * 0.3, fy + Math.sin(a) * l * 0.24, fx + Math.cos(a + 0.4) * l * 0.5, fy + Math.sin(a + 0.4) * l * 0.4); } }
      break;
    }
    case "storm": {
      if (t % 11 < 3) back.fillStyle(0x80c8ff, 0.16).fillRect(cam, 0, VIEW_W, FLOOR);
      for (let n = 0; n < 9; n++) back.fillStyle(n % 2 ? 0x102040 : 0x1c3460, 0.9 * fade).fillEllipse(fx - 150 + n * 38 + Math.sin(t * 0.05 + n) * 8, 16 + (n % 3) * 7, 74, 30);
      for (let n = 0; n < 3; n++) if ((t + n * 5) % 13 < 5) bolt(back, pal, fx - 110 + n * 110, 26, fx + (n - 1) * 46, FLOOR, t + n);
      if (k > 0.86) { front.fillStyle(pal.main, 0.55).fillRect(fx - 22, 0, 44, FLOOR); front.fillStyle(0xffffff, 0.9).fillRect(fx - 8, 0, 16, FLOOR); bolt(front, pal, fx - 16, 0, fx + 10, FLOOR, t); }
      break;
    }
    case "dragon": {
      back.lineStyle(2, pal.light, 0.9 * fade); for (const r of [66, 46]) back.strokeEllipse(fx, FLOOR + 2, r * 2, r * 0.3);
      for (let n = 0; n < 10; n++) { const a = (n / 10) * TAU + t * 0.02, x = fx + Math.cos(a) * 56, y = FLOOR + 2 + Math.sin(a) * 8.4, s = n % 3; back.lineStyle(2, pal.light, fade).lineBetween(x - 4, y - 3, x + 4, y - 3).lineBetween(x, y - 5, x + (s - 1) * 3, y + 3).lineBetween(x - 3, y + s - 1, x + 3, y + 3 - s); }
      if (k < 0.8) serpent(back, pal, (u) => [fx + Math.cos(u) * 110, 78 + Math.sin(u * 2) * 26 + Math.sin(u) * 30], t * 0.09);
      else { const q = (k - 0.8) / 0.2; serpent(front, pal, (u) => { const v = Math.max(0, q - (q * 8 - u) * 0.12); return [fx - 150 + v * 160 + Math.sin(u * 3) * 10, -10 + v * v * (fy + 20) + Math.cos(u * 3) * 8]; }, q * 8); }
      break;
    }
    case "holy": {
      for (const d of [-1, 1]) wing(back, mx, my - 6, d, 96 * Math.min(1, t / 30), pal, Math.sin(t * 0.07) * 0.08);
      back.lineStyle(2, pal.light, 0.8 * fade); for (let n = 0; n < 3; n++) back.strokeEllipse(fx, FLOOR - n * 62, 90 - n * 16, 20 - n * 3);
      if (k < 0.82) for (let n = 0; n < 5; n++) { const a = (n / 5) * Math.PI + 0.15, x = fx + Math.cos(a) * 92, y = fy - Math.sin(a) * 92, q = Math.min(1, Math.max(0, (t - 30 - n * 11) / 12)), px = x + (fx - x) * q * 0.82, py = y + (fy - y) * q * 0.82; if (t > 10 + n * 4) { front.lineStyle(3, pal.light, fade).lineBetween(px, py, px - (fx - x) * 0.3, py - (fy - y) * 0.3); front.fillStyle(0xffffff, fade).fillCircle(px, py, 3); } }
      else { const w = 26 + Math.sin(t * 0.8) * 5; front.fillStyle(pal.light, 0.5).fillRect(fx - w, 0, w * 2, FLOOR); front.fillStyle(0xfff8d0, 0.85).fillRect(fx - w * 0.55, 0, w * 1.1, FLOOR); front.fillStyle(0xffffff, 1).fillRect(fx - w * 0.22, 0, w * 0.44, FLOOR); front.fillEllipse(fx, FLOOR, 130, 14); }
      break;
    }
    case "sand": {
      const sink = Math.min(1, t / 50); back.fillStyle(0x3c2808, 0.85 * fade).fillEllipse(fx, FLOOR + 3, 150 * sink, 22 * sink); back.lineStyle(2, pal.light, fade); for (let n = 0; n < 3; n++) back.strokeEllipse(fx, FLOOR + 3, (150 - n * 42) * sink + Math.sin(t * 0.3 + n) * 4, (22 - n * 6) * sink);
      for (let n = 0; n < 9; n++) { const y = FLOOR - n * 13, w = 22 + n * 9 + Math.sin(t * 0.4 + n) * 6, x = fx + Math.sin(t * 0.3 + n * 0.8) * 6; (n % 2 ? front : back).lineStyle(3, n % 3 ? pal.main : pal.light, 0.65 * fade).strokeEllipse(x, y, w * 1.6, 8 + n); }
      if (t % 14 === 0 && k < 0.7) { const d = t % 28 ? 1 : -1; vfx.ghost(i, me.setPosition(fx + d * 74, FLOOR - (t % 42)).setFlipX(d > 0), pal.main, 0.6, 300); }
      if (t % 9 < 2) bolt(back, pal, fx - 60 + ((t * 31) % 120), 10, fx + ((t * 17) % 80) - 40, 80, t);
      break;
    }
    case "blood": {
      const r = 46 * Math.min(1, t / 40); back.fillStyle(pal.main, 0.85 * fade).fillCircle(fx - 8, 64, r); back.fillStyle(0x14020a, fade).fillCircle(fx - 8 + 9, 60, r * 0.86); back.lineStyle(2, pal.light, 0.7 * fade).strokeCircle(fx - 8, 64, r + 5 + Math.sin(t * 0.2) * 3);
      const q = Math.min(1, Math.max(0, (t - 14) / 24)); for (const [x, y] of [[-170, 20], [170, 20], [-170, FLOOR], [170, FLOOR]] as const) { const sx = fx + x, ex = sx + (fx - sx) * q, ey = y + (fy - y) * q; for (let n = 0; n <= 12; n++) { const u = n / 12; front.lineStyle(2, n % 2 ? 0x503040 : pal.main, 0.95 * fade).strokeEllipse(sx + (ex - sx) * u, y + (ey - y) * u, n % 2 ? 9 : 5, n % 2 ? 5 : 8); } }
      break;
    }
    case "water": {
      const level = 34 * Math.min(1, t / 40) * Math.min(1, (len - t) / 26); back.fillStyle(pal.dark, 0.6).fillRect(cam, FLOOR - level * 0.4, VIEW_W, level); for (let x = 0; x < VIEW_W; x += 8) { const y = FLOOR - level * 0.7 + Math.sin((x + t * 5) * 0.08) * 3; front.fillStyle(pal.main, 0.45).fillRect(cam + x, y, 8, FLOOR + 8 - y); front.fillStyle(pal.core, 0.8).fillRect(cam + x, y, 6, 1); }
      for (let n = 0; n < 30; n++) { const a = t * 0.14 + n * 0.5, q = n / 30; back.fillStyle(n % 3 ? pal.main : pal.light, 0.7 * fade).fillCircle(mx - 34 + Math.cos(a) * 62 * q, my - 14 + Math.sin(a) * 62 * q, 2 + q * 4); }
      for (let n = 0; n < 2; n++) serpent(back, { dark: pal.dark, main: pal.dark, light: pal.main, core: pal.core }, (u) => [fx + (n ? 1 : -1) * (130 - Math.cos(u) * 18), 110 + Math.sin(u + n * 2) * 46], t * 0.05 + n * 3);
      if (k > 0.6) { const q = Math.min(1, (k - 0.6) / 0.26), x = fx - 190 + q * 190, h = 170 * Math.sin(Math.min(1, q * 1.2) * 1.5) * Math.min(1, (len - t) / 20); poly(front, pal.main, 0.8, [[x - 120, FLOOR], [x - 50, FLOOR - h * 0.7], [x + 6, FLOOR - h], [x + 54, FLOOR - h * 0.84], [x + 34, FLOOR - h * 0.66], [x + 8, FLOOR - h * 0.52], [x + 26, FLOOR]]); front.lineStyle(4, pal.core, 0.95).lineBetween(x - 50, FLOOR - h * 0.7, x + 6, FLOOR - h).lineBetween(x + 6, FLOOR - h, x + 54, FLOOR - h * 0.84); if (t % 2 === 0) vfx.burst(x + 40, FLOOR - h * 0.8, [pal.core, pal.light], 6, 130, 460); }
      break;
    }
    case "plasma": {
      back.lineStyle(1, pal.main, 0.35 * fade); for (let x = 0; x <= VIEW_W; x += 32) back.lineBetween(cam + x, 0, cam + x, FLOOR); for (let y = (t * 2) % 24; y < FLOOR; y += 24) back.lineBetween(cam, y, cam + VIEW_W, y);
      for (let n = 0; n < 3; n++) { const q = Math.min(1, Math.max(0, (t - n * 10) / 22)); if (!q) continue; const x = fx + [-6, 8, 0][n], y = fy + [-22, 2, 24][n], r = 30 - q * 22; front.lineStyle(1, pal.light, 1).strokeRect(x - r, y - r, r * 2, r * 2).lineBetween(x - r - 6, y, x - r + 4, y).lineBetween(x + r - 4, y, x + r + 6, y); if (q === 1 && k < 0.6) front.lineStyle(1, 0xff4040, 0.7).lineBetween(mx, my, x, y); }
      if (k > 0.6) { const r = 6 + (k - 0.6) * 60; front.fillStyle(pal.main, 0.55).fillCircle(mx, my, r).fillStyle(pal.core, 0.95).fillCircle(mx, my, r * 0.4); for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU + t * 0.1; front.lineStyle(1, pal.light, 0.9).lineBetween(mx + Math.cos(a) * r, my + Math.sin(a) * r, mx + Math.cos(a) * (r + 12), my + Math.sin(a) * (r + 12)); } }
      break;
    }
  }
}
