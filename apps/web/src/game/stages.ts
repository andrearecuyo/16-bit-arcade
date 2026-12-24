import type Phaser from "phaser";
import { STAGE_INFO, STAGE_W, VIEW_H, VIEW_W, type StageId } from "@p1/shared";
import { FLOOR, W, cloudStrip, drift, layer, leaves, on, rays, type StageArt } from "./kit.ts";
import { R, canvas, disc, dither, planks, ridge, rng, type Ctx } from "./paint.ts";
import { isWorld, world } from "./worlds.ts";

export { FLOOR, type StageArt };
// ---------- 1. Sakura Temple ----------
function blossom(c: Ctx, x: number, y: number, s: number, seed: number) {
  const r = rng(seed), limb = (x0: number, y0: number, a: number, l: number, w: number, d: number) => { for (let i = 0; i < l; i++) { a += (r() - 0.5) * 0.14; x0 += Math.cos(a); y0 -= Math.sin(a); R(c, "#2c1424", x0 - w / 2 - 1, y0, w + 2, 2); R(c, "#54283a", x0 - w / 2, y0, w, 2); R(c, "#7c4048", x0 - w / 2, y0, Math.max(1, w / 3), 1); } if (d) { limb(x0, y0, a + 0.5 + r() * 0.3, l * 0.72, w * 0.62, d - 1); limb(x0, y0, a - 0.5 - r() * 0.3, l * 0.72, w * 0.62, d - 1); } else tips.push([x0, y0]); }, tips: number[][] = [];
  limb(x, y, 1.57 + (r() - 0.5) * 0.3, 34 * s, 9 * s, 3);
  for (const [col, dx, dy, k] of [["#8c2c5c", 1, 5, 1.05], ["#d05484", 0, 1, 1], ["#f48cac", -2, -3, 0.72], ["#ffc4d4", -4, -6, 0.36]] as const) { const q = rng(seed + 9); for (const [tx, ty] of tips) for (let i = 0; i < 4; i++) disc(c, col, tx + dx + (q() - 0.5) * 26 * s, ty + dy + (q() - 0.5) * 17 * s, (6 + q() * 6) * s * k); }
  const q = rng(seed + 3); for (const [tx, ty] of tips) for (let i = 0; i < 22; i++) R(c, q() > 0.5 ? "#ffe4ec" : "#e8709c", tx + (q() - 0.5) * 40 * s, ty + (q() - 0.6) * 28 * s, 1, 1);
}
function pagoda(c: Ctx, x: number, base: number, s: number) {
  let y = base, w = 74 * s;
  for (let i = 0; i < 4; i++) {
    const h = 21 * s; R(c, "#3c1828", x - w * 0.31, y - h, w * 0.62, h); R(c, "#44284c", x - w * 0.3, y - h, w * 0.6, h); for (let k = 0; k < 5; k++) R(c, "#2c1838", x - w * 0.3 + (k * w * 0.6) / 4 - 1, y - h, 2, h); for (let k = 0; k < 4; k++) R(c, "#ffc860", x - w * 0.26 + (k * w * 0.6) / 4, y - h + 6 * s, w * 0.07, h - 10 * s);
    y -= h; const rh = 11 * s; for (let j = 0; j < rh; j++) { const t = j / rh, ww = w * (0.34 + 0.32 * t * t); R(c, j < 2 ? "#7078b0" : j > rh - 3 ? "#1c1428" : j % 3 ? "#303464" : "#48508c", x - ww, y - rh + j + 2, ww * 2, 1); } for (const m of [-1, 1]) { R(c, "#1c1428", x + m * w * 0.66 - 2, y - 1, 4, 2); R(c, "#ffb040", x + m * w * 0.6 - 1, y + 3, 2, 4); } y -= rh - 3; w *= 0.84;
  }
  R(c, "#1c1428", x - 1, y - 16 * s, 3, 18 * s); for (let i = 0; i < 4; i++) R(c, "#e0a040", x - 3, y - 13 * s + i * 3 * s, 7, 1);
}
/** 戦 (battle), rasterised once so it does not depend on the player's fonts. */
const IKUSA = [198848,1292494,3907036,7544220,6491144,204796,204796,16767436,16767436,516092,1253372,7805388,4135372,4136956,2039804,1966528,917952,5193726,13615102,14541248,16576960,7893440,7344576];
function fuji(c: Ctx, w: number) {
  const cx = 338, top = 112, r = rng(21);
  for (let y = top; y < 215; y++) { const t = y - top, half = 17 + t * 1.12 + t * t * 0.0125, snow = 27 + Math.sin(y) * 2; for (let x = Math.max(0, Math.floor(cx - half)); x < Math.min(w, cx + half); x++) { const u = (x - cx) / half, rib = Math.sin(u * 26 + Math.sin(t * 0.16) * 1.2), lim = snow + 13 * Math.sin(u * 19) + 7 * Math.sin(u * 43); let col = t < lim && rib > -0.5 ? (u > 0.1 ? "#c4a8e0" : "#8c74c0") : u > 0.12 ? (rib > 0.35 ? "#5c4c98" : "#463c80") : rib > 0.5 ? "#443878" : "#342c64"; if (t < lim && u > 0.3 && rib > 0.3) col = "#ecd4f0"; if (r() > 0.965) col = "#2c2454"; R(c, col, x, y, 1, 1); } }
  R(c, "#ecd4f0", cx - 16, top, 33, 1);
}
function bush(c: Ctx, w: number, y: number, seed: number, cols: string[], size: number, n: number) { const r = rng(seed); for (const [i, col] of cols.entries()) { const q = rng(seed + 1); for (let k = 0; k < n; k++) { const x = q() * w, s = size * (0.6 + q() * 0.7); for (let j = 0; j < 4; j++) disc(c, col, x + (q() - 0.5) * s * 2 - i * 1.5, y + (q() - 0.7) * s - i * 2.5, s * (0.62 - i * 0.14)); } } for (let k = 0; k < n * 16; k++) R(c, cols[cols.length - 1], r() * w, y - r() * size * 1.5, 1, 1); }
function lantern(c: Ctx, x: number, b: number) {
  const D = "#241c28", S = "#6c6068", L = "#a4948c", H = "#c8b8a4", tex = rng(x), row = (y: number, h: number, w: number, col = S) => { R(c, D, x - w / 2 - 1, y - 1, w + 2, h + 2); R(c, col, x - w / 2, y, w, h); R(c, L, x - w / 2, y, w * 0.4, h); R(c, H, x - w / 2, y, w, 1); for (let i = 0; i < w * h * 0.1; i++) R(c, tex() > 0.5 ? "#544a54" : H, x - w / 2 + tex() * w, y + tex() * h, 1, 1); };
  row(b - 13, 13, 40); row(b - 20, 7, 30); row(b - 46, 26, 17); row(b - 53, 7, 32); row(b - 74, 21, 24); R(c, D, x - 8, b - 71, 16, 15); R(c, "#ffb030", x - 7, b - 70, 14, 13); R(c, "#ffe070", x - 5, b - 68, 9, 9); R(c, "#fff8c8", x - 3, b - 66, 4, 5); R(c, D, x + 1, b - 70, 1, 13);
  for (let j = 0; j < 10; j++) { const w = 14 + j * 3.6; R(c, D, x - w / 2 - 1, b - 84 + j, w + 2, 2); R(c, j > 7 ? H : S, x - w / 2, b - 84 + j, w, 1); R(c, L, x - w / 2, b - 84 + j, w * 0.45, 1); } disc(c, D, x, b - 89, 6, 6); disc(c, L, x, b - 89, 5, 5); disc(c, H, x - 1, b - 91, 2, 2); R(c, S, x - 1, b - 97, 3, 4);
}
function bridge(c: Ctx, x0: number, x1: number, y: number) {
  const yy = (x: number) => y - Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 19;
  for (let x = x0; x < x1; x++) { const v = yy(x); R(c, "#6c1420", x, v + 24, 1, 6); R(c, "#c83028", x, v + 22, 1, 3); R(c, "#4c1020", x, v + 9, 1, 3); R(c, "#d03c2c", x, v + 8, 1, 2); R(c, "#6c1420", x, v + 1, 1, 3); R(c, "#e04830", x, v - 1, 1, 3); R(c, "#ff7c50", x, v - 1, 1, 1); }
  for (let x = x0 + 5; x < x1; x += 21) { const v = yy(x); R(c, "#3c0c18", x - 1, v - 4, 7, 28); R(c, "#c03028", x, v - 3, 5, 27); R(c, "#f06848", x, v - 3, 2, 27); }
}
function temple(c: Ctx) {
  const D = "#1c0c1c"; for (const x of [2, 74, 112]) { R(c, D, x - 1, 96, 11, 124); R(c, "#5c2828", x, 96, 9, 124); R(c, "#884038", x, 96, 3, 124); }
  R(c, "rgba(24,10,30,.72)", 0, 104, 74, 108);
  for (const y of [102, 170, 188]) { R(c, D, 0, y - 1, 124, 8); R(c, "#74342c", 0, y, 123, 6); R(c, "#a85440", 0, y, 123, 1); } for (let x = 8; x < 120; x += 13) { R(c, D, x, 176, 4, 40); R(c, "#643030", x, 176, 3, 40); }
  for (let j = 0; j < 40; j++) { const t = j / 40, e = 66 + t * t * 78; for (let x = 0; x < e; x++) { const m = Math.floor(x + j * 0.7) % 7; R(c, j > 36 ? D : m === 0 ? "#201c40" : m < 3 ? "#5c68a0" : m < 5 ? "#404c80" : "#303464", x, 62 + j, 1, 1); } if (j % 9 === 8) R(c, "#242044", 0, 62 + j, e, 1); } R(c, "#7884b8", 0, 60, 67, 3); R(c, D, 0, 58, 68, 2); for (let i = 0; i < 8; i++) R(c, i < 2 ? "#7884b8" : D, 142 + i, 101 - i, 5, 3);
  const bx = 20; for (let y = 104; y < 186; y++) { const wv = Math.sin(y * 0.09) * 2; R(c, "#5c0c18", bx - 1 + wv, y, 48, 1); R(c, "#c02420", bx + wv, y, 46, 1); R(c, "#e8402c", bx + 4 + wv, y, 9, 1); R(c, "#98181c", bx + 35 + wv, y, 5, 1); } R(c, D, bx - 4, 101, 54, 4);
  IKUSA.forEach((row, y) => { for (let x = 0; x < 26; x++) if (row & (1 << x)) R(c, "#1c0810", bx + 4 + x * 1.5 + Math.sin((118 + y * 2) * 0.09) * 2, 118 + y * 2, 2, 2); });
}
function sakura(): StageArt {
  return { light: 0xffffff, layers: [
    layer(0, (c, w) => {
      dither(c, 0, 0, w, 206, ["#2c1c58", "#40246c", "#5c2c78", "#843878", "#c04c68", "#f07448", "#ff9c44"]); disc(c, "#f08848", 332, 92, 50); disc(c, "#ffb050", 332, 92, 47); disc(c, "#ffc868", 330, 90, 41);
      const r = rng(4); for (let i = 0; i < 24; i++) { const y = 30 + r() * 118, x = r() * w - 30, l = 46 + r() * 96, hot = y > 72; for (let j = 0; j < 5; j++) { const s = Math.abs(j - 2) * 9; R(c, hot ? ["#ffb860", "#ff9848", "#f07c44", "#d06050", "#a04c64"][j] : ["#a04c80", "#84407c", "#743874", "#64306c", "#582c68"][j], x + s + r() * 8, y + j, l - s * 2, 1); } }
    }),
    layer(0.08, (c, w) => { fuji(c, w); for (let y = 176; y < 214; y += 2) R(c, "rgba(130,70,140,.18)", 0, y, w, 1); }),
    layer(0.3, (c, w) => { bush(c, w, 214, 40, ["#1c1c3c", "#2c2c54", "#3c3c64"], 17, 34); pagoda(c, 462, 214, 1.32); bush(c, w, 222, 71, ["#181834", "#28284c", "#3c4058"], 12, 30); bush(c, w, 224, 12, ["#74285c", "#c04c80", "#f07ca4", "#ffb0c8"], 9, 12); }),
    layer(0.62, (c, w) => { bridge(c, 306, 506, 203); blossom(c, 256, 224, 1.1, 5); blossom(c, w - 18, 222, 1.2, 17); R(c, "#1c0c1c", 0, 96, 62, 124); c.save(); c.translate(60, 0); temple(c); c.restore(); bush(c, 290, 224, 33, ["#74285c", "#c04c80", "#f07ca4", "#ffb8cc"], 11, 9); R(c, "#241430", 0, 219, w, 8); }),
    layer(1, (c, w) => {
      planks(c, w, 217, 53, ["#6c3024", "#a8582c", "#c4743c", "#50241c"]); for (let y = 217; y < 270; y += 2) { const l = 100 - Math.abs(y - 234) * 2; if (l > 0) R(c, "rgba(255,190,90,.2)", 430 - l, y, l * 2, 1); } for (let y = 217; y < 224; y++) R(c, `rgba(40,10,40,${0.45 - (y - 217) * 0.06})`, 0, y, w, 1);
      const r = rng(2); for (let i = 0; i < 80; i++) R(c, r() > 0.5 ? "#ffb0c4" : "#e8709c", r() * w, 222 + r() * 46, 2, 1); lantern(c, 668, 226); lantern(c, 34, 226);
    }),
  ], animate(s) {
    on(s.add.particles(0, 0, "px", { x: { min: -20, max: VIEW_W + 120 }, y: -6, lifespan: 9000, speedX: { min: -46, max: -14 }, speedY: { min: 14, max: 34 }, scaleX: { min: 1, max: 1.6 }, scaleY: { min: 0.6, max: 1.2 }, rotate: { start: 0, end: 540 }, tint: [0xffc4d4, 0xf48cac, 0xffe4ec], frequency: 130, advance: 9000 }), 0.5, 40);
    for (const x of [668, 34]) { const g = on(s.add.image(x, 163, "glow"), 1, -5).setTint(0xffa040).setBlendMode("ADD").setScale(1.7).setAlpha(0.5); s.tweens.add({ targets: g, alpha: 0.3, duration: 900 + x, yoyo: true, repeat: -1, ease: "Sine.inOut" }); }
    const sun = on(s.add.image(332, 92, "glow"), 0, -49).setTint(0xff9040).setBlendMode("ADD").setScale(5).setAlpha(0.26); s.tweens.add({ targets: sun, alpha: 0.16, duration: 3200, yoyo: true, repeat: -1 });
    drift(s, "skc", { y: 14, h: 40, f: 0.04, depth: -49, speed: 5, alpha: 0.6 }, cloudStrip(["#8c4470", "#e07c5c", "#ffc078"], 5, 78, 9)); rays(s, "skr", 250, 0xffb070, 0.3, -14, 0.12, 4); birds(s);
  }, front: [layer(1.2, (c, w) => { for (const x of [0, w - 84, 410]) leaves(c, x, 263, 78, 8, ["#4c1838", "#a83c6c", "#f07ca4", "#ffc8d8"], x + 3, 17, 7); })] };
}
function birds(s: Phaser.Scene) { for (let i = 0; i < 4; i++) { const b = on(s.add.rectangle(-30 - i * 11, 62 + (i % 2) * 7, 5, 1, 0x3c1c40), 0.05, -48); s.tweens.add({ targets: b, x: VIEW_W + 60, duration: 34000, repeat: -1, delay: i * 260, repeatDelay: 9000 }); s.tweens.add({ targets: b, scaleX: 0.4, duration: 260, yoyo: true, repeat: -1, delay: i * 90 }); } }

// ---------- 2. Neon District ----------
const SIGN = ["#ff3c94", "#30e4ff", "#ffe048", "#7cff6c", "#b864ff", "#ff7838"];
function glyphs(c: Ctx, x: number, y: number, n: number, col: string, seed: number, vert = true, u = 2) { const r = rng(seed); for (let i = 0; i < n; i++) { const gx = vert ? x : x + i * u * 6, gy = vert ? y + i * u * 6 : y; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (a === 2 || b === (i % 3) + 1 || r() > 0.62) R(c, col, gx + a * u, gy + b * u, u, u); } }
const SIGNS: [f: number, x: number, y: number, n: number, col: number, vert: boolean, u: number][] = [[0.55, 58, 78, 5, 0, true, 2], [0.55, 196, 58, 4, 1, true, 2], [0.55, 262, 118, 4, 2, false, 2], [0.55, 402, 66, 5, 4, true, 2], [0.55, 500, 96, 3, 5, false, 2], [0.28, 128, 96, 4, 3, true, 1], [0.28, 330, 84, 5, 0, true, 1]];
function neon(): StageArt {
  const block = (c: Ctx, w: number, base: number, seed: number, min: number, max: number, body: string, edge: string, wins: string[], dens: number) => { const r = rng(seed); for (let x = -8; x < w; ) { const bw = 26 + r() * 40, bh = min + r() * (max - min); R(c, body, x, base - bh, bw, 300); R(c, edge, x, base - bh, 1, 300); R(c, edge, x, base - bh, bw, 1); if (r() > 0.5) { R(c, body, x + bw * 0.4, base - bh - 14, 2, 14); R(c, "#ff4058", x + bw * 0.4, base - bh - 15, 2, 1); } for (let j = 5; j < bh; j += 6) for (let i = 4; i < bw - 4; i += 5) if (r() < dens) R(c, wins[Math.floor(r() * wins.length)], x + i, base - bh + j, 2, 3); x += bw + r() * 5; } };
  return { light: 0xc8d4ff, layers: [
    layer(0, (c, w) => { dither(c, 0, 0, w, 220, ["#080818", "#10102c", "#1c1444", "#341a5c", "#5c2070", "#94307c"]); const r = rng(3); for (let i = 0; i < 40; i++) R(c, "#8c90c8", r() * w, r() * 80, 1, 1); disc(c, "#3c2468", 96, 54, 25); disc(c, "#c0a0e8", 96, 54, 22); disc(c, "#e4d0ff", 92, 50, 16); for (let i = 0; i < 6; i++) R(c, "#3c2468", 60, 48 + i * 6, 80, 1); }),
    layer(0.12, (c, w) => { block(c, w, 214, 5, 60, 150, "#1c1640", "#30245c", ["#5c4890", "#7850a0", "#3c70a8"], 0.22); for (let y = 150; y < 214; y += 2) R(c, `rgba(190,60,150,${(y - 150) / 420})`, 0, y, w, 2); }),
    layer(0.28, (c, w) => { block(c, w, 214, 12, 50, 128, "#14102c", "#2c2458", ["#ffd070", "#58c8f0", "#f068b0"], 0.18); R(c, "#201848", 0, 142, w, 5); R(c, "#4c3c88", 0, 142, w, 1); for (let x = 10; x < w; x += 58) R(c, "#201848", x, 146, 5, 80); }),
    layer(0.55, (c, w) => { const r = rng(6); for (let x = -6, i = 0; x < w; i++) { const bw = 62 + r() * 34, h = 96 + r() * 62; R(c, "#0c0a1c", x, 214 - h, bw, 300); R(c, "#1c1834", x + 2, 216 - h, bw - 4, 300); for (let j = 0; j < h - 46; j += 13) { R(c, "#0c0a1c", x + 2, 226 - h + j, bw - 4, 1); for (let k = 7; k < bw - 9; k += 13) R(c, r() > 0.6 ? ["#ffc060", "#50b8e0", "#c86098"][Math.floor(r() * 3)] : "#141028", x + k, 218 - h + j, 7, 6); } R(c, "#080614", x + 4, 178, bw - 8, 40); R(c, SIGN[i % 6], x + 4, 176, bw - 8, 2); R(c, ["#4c2050", "#1c4460", "#54401c"][i % 3], x + 8, 184, bw - 16, 26); for (let k = 0; k < 5; k++) R(c, ["#a04880", "#3c90b0", "#c0903c"][i % 3], x + 11 + k * ((bw - 22) / 5), 188, 3 + r() * 5, 6 + r() * 14); x += bw + 4; } for (const [f, x, y, n, col, v, u] of SIGNS) if (f === 0.55) { R(c, "#06040e", x - 3, y - 3, v ? 16 : n * 12 + 4, v ? n * 12 + 4 : 16); glyphs(c, x, y, n, SIGN[col] + "66", x, v, u); } }),
    layer(1, (c, w) => { dither(c, 0, 212, w, 58, ["#181430", "#1c1838", "#242044", "#2c2450"]); R(c, "#383068", 0, 212, w, 1); R(c, "#0c0a1c", 0, 217, w, 1); const r = rng(9); for (let i = 0; i < 60; i++) { const x = r() * w, col = SIGN[Math.floor(r() * 6)], h = 10 + r() * 34; for (let j = 0; j < h; j += 2) R(c, col + (j > h * 0.6 ? "18" : "30"), x + (r() - 0.5) * 4, 219 + j, 4 + r() * 9, 1); } for (let i = 0; i < 12; i++) { const x = r() * w, y = 226 + r() * 40, l = 18 + r() * 34; disc(c, "#38306c", x, y, l, 2); disc(c, "#5c4c9c", x - 3, y - 1, l * 0.6, 0.6); } for (let x = 20; x < w; x += 90) R(c, "#6c5c30", x, 262, 44, 2); }),
  ], animate(s) {
    SIGNS.forEach(([f, x, y, n, col, v, u], i) => { const key = `sign${i}`; if (!s.textures.exists(key)) s.textures.addCanvas(key, canvas(v ? 5 * u : n * 6 * u, v ? n * 6 * u : 5 * u, (c) => glyphs(c, 0, 0, n, SIGN[col], x, v, u))); const g = on(s.add.image(x, y, key).setOrigin(0), f, f > 0.4 ? -28 : -38), h = on(s.add.image(x + (v ? 5 : n * 6), y + (v ? n * 6 : 5), "glow"), f, -27).setTint(parseInt(SIGN[col].slice(1), 16)).setBlendMode("ADD").setAlpha(0.34).setScale(v ? 1 : 1.8, v ? 2 : 0.9); s.time.addEvent({ delay: 90, loop: true, callback: () => { const lit = i % 3 === 0 ? Math.random() > 0.06 : i % 3 === 1 ? Math.floor(s.time.now / 640) % 4 !== 3 : true; g.setAlpha(lit ? 1 : 0.15); h.setAlpha(lit ? 0.34 : 0.05); } }); });
    on(s.add.particles(0, 0, "drop", { x: { min: -20, max: VIEW_W + 90 }, y: -12, lifespan: 620, speedY: { min: 430, max: 540 }, speedX: -80, alpha: { min: 0.2, max: 0.55 }, quantity: 4, frequency: 18, tint: 0x9cc4ff }), 0.3, 41);
    on(s.add.particles(0, 0, "px", { x: { min: 0, max: STAGE_W }, y: { min: 222, max: 268 }, lifespan: 190, speedY: { min: -26, max: -8 }, speedX: { min: -14, max: 14 }, alpha: { start: 0.6, end: 0 }, scale: 0.5, quantity: 2, frequency: 26, tint: 0xa8ccff }), 1, -5);
    for (let i = 0; i < 5; i++) { const car = on(s.add.rectangle(-40, 143 - (i % 2) * 14, 14, 3, i % 2 ? 0xff5070 : 0xffe8a0), 0.28, -36); s.tweens.add({ targets: car, x: { from: i % 2 ? W(0.28) + 40 : -40, to: i % 2 ? -40 : W(0.28) + 40 }, duration: 5200 + i * 1300, delay: i * 1700, repeat: -1 }); }
  }, front: [layer(1.2, (c, w) => { R(c, "#06040e", 0, 262, w, 3); R(c, "#4c3c88", 0, 262, w, 1); for (let x = 12; x < w; x += 66) { R(c, "#06040e", x, 256, 4, 20); R(c, x % 4 ? "#30e4ff" : "#ff3c94", x + 1, 257, 2, 2); } })] };
}

// ---------- 3. Dragon Arena ----------
const TORCH = [92, 268, 452, 628];
function dragonStatue(c: Ctx, x: number, y: number, m: number) {
  const P = (col: string, dx: number, dy: number, w: number, h: number) => R(c, col, m > 0 ? x + dx : x - dx - w, y + dy, w, h), D = "#1c1a24", S = "#4c4a58", L = "#6c6a7c", H = "#8c8a9c";
  P(D, -23, -16, 46, 40); P(S, -21, -14, 42, 38); P(L, -21, -14, 42, 3); for (let i = 0; i < 4; i++) P(D, -17 + i * 10, -7, 5, 22);
  for (let i = 0; i < 46; i++) { const a = i / 46, bx = -10 + Math.sin(a * 5.2) * 12, w = 17 - a * 6; P(D, bx - w / 2 - 1, -18 - i * 1.35, w + 2, 2); P(S, bx - w / 2, -18 - i * 1.35, w, 2); P(L, bx + w / 2 - 4, -18 - i * 1.35, 3, 2); if (i % 5 === 0) P(H, bx + w / 2 - 5, -18 - i * 1.35, 5, 1); if (i % 6 === 0) { P(D, bx - w / 2 - 5, -20 - i * 1.35, 6, 3); P(S, bx - w / 2 - 4, -19 - i * 1.35, 4, 1); } }
  P(D, -22, -98, 34, 20); P(S, -20, -96, 30, 16); P(L, -20, -96, 30, 3); P(D, 8, -93, 24, 12); P(S, 9, -92, 21, 5); P(S, 9, -85, 17, 3); P("#c83020", 10, -87, 18, 2); for (let i = 0; i < 5; i++) P(H, 12 + i * 4, -88, 1, 3); P("#ff9030", -1, -91, 5, 3); P("#fff0a0", 1, -90, 2, 1); for (let i = 0; i < 13; i++) { P(D, -21 - i * 1.3, -98 - i * 1.4, 7, 3); P(H, -20 - i * 1.3, -98 - i * 1.4, 4, 1); P(D, -12 - i, -98 - i * 1.7, 6, 3); P(L, -11 - i, -98 - i * 1.7, 3, 1); }
}
function dragon(): StageArt {
  return { light: 0xffd4b0, layers: [
    layer(0, (c, w) => { dither(c, 0, 0, w, 220, ["#0c0812", "#180c1c", "#2c1020", "#501420", "#842418", "#c44818"]); const r = rng(5); for (let i = 0; i < 9; i++) { const x = r() * w, y = 14 + r() * 80, l = 60 + r() * 90; for (let j = 0; j < 9; j++) R(c, j < 3 ? "#3c1828" : "#200f1e", x + Math.abs(j - 4) * 7 - r() * 9, y + j * 2, l - Math.abs(j - 4) * 14, 2); } }),
    layer(0.12, (c, w) => { ridge(c, w, 200, 112, 31, "#200e18", "#4c1a1c"); const x = 236; for (let i = 0; i < 16; i++) R(c, i % 2 ? "#ff7828" : "#e04818", x + Math.sin(i * 1.4) * 4, 118 + i * 5, 3 + i * 0.4, 5); }),
    layer(0.35, (c, w) => { ridge(c, w, 212, 44, 13, "#140a12", "#30141a"); for (let x = 30; x < w; x += 74) { const h = 82 + ((x * 7) % 30), brk = (x / 74) % 3 > 1.9; R(c, "#100a12", x - 11, 212 - h, 22, h); R(c, "#30282e", x - 9, 212 - h, 18, h); for (let k = 0; k < 4; k++) R(c, "#1c161c", x - 6 + k * 4, 216 - h, 1, h); R(c, "#4c3c3c", x - 9, 212 - h, 3, h); if (!brk) { R(c, "#100a12", x - 15, 204 - h, 30, 9); R(c, "#443634", x - 14, 205 - h, 28, 4); } else for (let k = 0; k < 9; k++) R(c, "#140a12", x - 11 + k * 2.6, 208 - h, 3, 3 + ((k * 5) % 9)); } R(c, "#100a10", 0, 206, w, 64); }),
    layer(0.72, (c, w) => { dragonStatue(c, 88, 204, 1); dragonStatue(c, w - 88, 204, -1); R(c, "#14101a", 0, 203, w, 30); R(c, "#38343f", 0, 204, w, 12); R(c, "#54505c", 0, 204, w, 2); const r = rng(4); for (let x = 0; x < w; x += 18 + r() * 14) R(c, "#1c1822", x, 206, 1, 10); }),
    layer(1, (c, w) => { R(c, "#100c14", 0, 214, w, 60); let y = 216, i = 0; const r = rng(12); while (y < 270) { const h = 7 + i * 4; for (let x = -((i * 23) % 50); x < w; ) { const bw = 40 + i * 12 + r() * 20, t = r(); R(c, t > 0.66 ? "#4c464e" : t > 0.33 ? "#443e48" : "#3c3640", x, y, bw - 1, h - 1); R(c, "#5c565e", x, y, bw - 1, 1); for (let k = 0; k < 5; k++) R(c, "#2c2832", x + r() * bw, y + 1 + r() * (h - 3), 2 + r() * 4, 1); if (r() > 0.72) for (let k = 0; k < 7; k++) R(c, "#1c1822", x + bw * 0.4 + k * 2, y + Math.min(h - 2, k + r() * 2), 2, 1); x += bw; } y += h; i++; } for (let k = 0; k < 90; k++) { const a = (k / 90) * 6.283; R(c, "#a03820", w / 2 + Math.cos(a) * 118, 243 + Math.sin(a) * 18, 5, 1); R(c, "#702418", w / 2 + Math.cos(a) * 92, 243 + Math.sin(a) * 13, 3, 1); } for (const x of TORCH) { R(c, "#14101a", x - 5, 170, 11, 50); R(c, "#54444c", x - 3, 178, 7, 42); R(c, "#74606a", x - 3, 178, 2, 42); R(c, "#14101a", x - 10, 166, 21, 9); R(c, "#6c5058", x - 9, 167, 19, 4); } }),
  ], animate(s) {
    for (const x of TORCH) {
      on(s.add.particles(x, 165, "px", { x: { min: -6, max: 6 }, lifespan: { min: 260, max: 620 }, speedY: { min: -62, max: -26 }, speedX: { min: -7, max: 7 }, scale: { start: 2.6, end: 0.3 }, tint: [0xfff0a0, 0xffb030, 0xff6020, 0xd02818], frequency: 22, blendMode: "ADD" }), 1, -6);
      const g = on(s.add.image(x, 158, "glow"), 1, -7).setTint(0xff7020).setBlendMode("ADD").setScale(2.7); s.time.addEvent({ delay: 70, loop: true, callback: () => g.setAlpha(0.34 + Math.random() * 0.16) });
    }
    on(s.add.particles(0, 0, "px", { x: { min: -20, max: VIEW_W + 60 }, y: VIEW_H + 4, lifespan: 6000, speedY: { min: -52, max: -20 }, speedX: { min: -16, max: 18 }, scale: { min: 0.5, max: 1.1 }, alpha: { start: 0.95, end: 0 }, tint: [0xff9030, 0xffd060, 0xff5020], frequency: 85, advance: 6000, blendMode: "ADD" }), 0.6, 40);
    const lava = on(s.add.image(240, 150, "glow"), 0.12, -45).setTint(0xff5010).setBlendMode("ADD").setScale(3.6).setAlpha(0.4); s.tweens.add({ targets: lava, alpha: 0.2, duration: 1700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  }, front: [layer(1.2, (c, w) => { const r = rng(7); for (let x = 0; x < w; x += 5) { const h = 5 + Math.abs(Math.sin(x * 0.013)) * 5 + r() * 4; R(c, "#0c080e", x, 270 - h, 5, h); R(c, "#54302c", x, 270 - h, 4, 1); } })] };
}
const CLASSIC = { sakura, neon, dragon };
/** Paints a stage at one of its times of day. */
export const stageArt = (id: StageId, time: string = STAGE_INFO[id].times[0]): StageArt => (isWorld(id) ? world(id, time) : CLASSIC[id as keyof typeof CLASSIC]());
const thumbs = new Map<string, string>();
/** A still of the stage at view size. Kept once made. */
export function stageThumb(id: StageId, time: string = STAGE_INFO[id].times[0]): string {
  const key = id + time; let u = thumbs.get(key);
  if (!u) { const a = stageArt(id, time); u = canvas(VIEW_W, VIEW_H, (c) => [...a.layers, ...(a.front ?? [])].forEach((l) => c.drawImage(l.canvas, -Math.round((STAGE_W - VIEW_W) * 0.5 * l.f), 0))).toDataURL(); thumbs.set(key, u); }
  return u;
}
