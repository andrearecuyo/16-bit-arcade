import type { Appearance } from "@p1/shared";
import { Raster, toHex, type RGB } from "./raster.ts";

export interface Pixels { data: Uint8ClampedArray | Uint8Array; width: number; height: number }
export interface Reading {
  /** colours and hair length read from the picture */
  patch: { skin?: string; hair?: { color?: string; length?: number }; eyes?: string; colors: Partial<Appearance["colors"]> };
  framing: "full" | "bust";
  /** the background could not be separated, so colours may come from the scenery */
  busy: boolean;
  /** suggested portrait crop in source pixels */
  crop: { x: number; y: number; size: number };
}
const dist = (a: RGB, b: RGB) => Math.hypot((a[0] - b[0]) * 0.8, a[1] - b[1], (a[2] - b[2]) * 0.7);
export const isSkin = ([r, g, b]: RGB) => { const cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b; return cb > 77 && cb < 130 && cr > 134 && cr < 176 && r > 60 && r > b; };

/** Foreground mask: uses transparency if there is any, otherwise floods in from the edges through similar colours. */
export function foreground(p: Pixels): Uint8Array {
  const { width: w, height: h, data: d } = p, fg = new Uint8Array(w * h).fill(1); let clear = 0;
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] < 128) { fg[i] = 0; clear++; }
  if (clear > w * h * 0.04) return fg;
  const at = (i: number): RGB => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], st: number[] = [], seen = new Uint8Array(w * h);
  const seed = (i: number) => { if (!seen[i]) { seen[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) seed(x);
  for (let y = 0; y < h * 0.85; y++) { seed(y * w); seed(y * w + w - 1); }
  while (st.length) { const i = st.pop()!, c = at(i), x = i % w; fg[i] = 0; for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < w * h && !seen[n] && dist(at(n), c) < 13) { seen[n] = 1; st.push(n); } }
  const left = fg.reduce((n, v) => n + v, 0);
  return left < w * h * 0.06 ? new Uint8Array(w * h).fill(1) : fg; // could not separate: treat everything as the subject
}

/** Most common colours in a region, similar shades merged. */
function dominant(px: RGB[], n: number): RGB[] {
  const bins: { c: RGB; n: number }[] = [];
  for (const c of px) { const b = bins.find((x) => dist(x.c, c) < 34); if (b) { b.n++; const k = 1 / Math.min(b.n, 400); b.c = [b.c[0] + (c[0] - b.c[0]) * k, b.c[1] + (c[1] - b.c[1]) * k, b.c[2] + (c[2] - b.c[2]) * k]; } else if (bins.length < 60) bins.push({ c: [...c] as RGB, n: 1 }); }
  return bins.sort((a, b) => b.n - a.n).slice(0, n).map((b) => b.c);
}

/** Reads a fighter's palette from a reference picture. It measures colours, it does not guess garments: those stay with the player. */
export function readReference(p: Pixels): Reading {
  const { width: w, height: h, data: d } = p, fg = foreground(p); let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fg[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0), full = bh / bw > 1.45;
  const region = (a: number, b: number, l = 0, r = 1): RGB[] => { const out: RGB[] = [], sy = Math.max(1, Math.floor(bh / 200)), sx = Math.max(1, Math.floor(bw / 160)); for (let y = Math.floor(y0 + bh * a); y < y0 + bh * b; y += sy) for (let x = Math.floor(x0 + bw * l); x < x0 + bw * r; x += sx) { const i = y * w + x; if (fg[i]) out.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); } return out; };
  const R = full ? { hair: [0, 0.07], head: [0.03, 0.17], torso: [0.2, 0.44], legs: [0.52, 0.8], feet: [0.91, 1] } : { hair: [0, 0.16], head: [0.14, 0.62], torso: [0.74, 1], legs: null, feet: null };
  const reg = (z: number[] | null, l?: number, r?: number) => (z ? region(z[0], z[1], l, r) : []), hex = (c?: RGB) => (c ? toHex(c) : undefined);
  const faceSkin = reg(R.head, 0.2, 0.8).filter(isSkin), skin = dominant(faceSkin.length > 12 ? faceSkin : region(0, 1).filter(isSkin), 1)[0];
  const cloth = (px: RGB[]) => px.filter((c) => !skin || dist(c, skin) > 40);
  const hair = dominant(cloth(reg(R.hair)), 1)[0] ?? dominant(cloth(reg(R.head)), 1)[0];
  const torso = dominant(cloth(reg(R.torso, 0.3, 0.7)), 3), sides = dominant(cloth([...reg(R.torso, 0, 0.3), ...reg(R.torso, 0.7, 1)]), 2);
  const legs = dominant(cloth(reg(R.legs)), 2), feet = dominant(cloth(reg(R.feet)), 1);
  // Hair length: how far below the head the hair colour keeps showing at the sides.
  let length: number | undefined;
  if (hair) { length = 0.25; for (let i = 1; i <= 8; i++) { const a = (full ? 0.12 : 0.45) + i * (full ? 0.035 : 0.06), row = region(a, a + 0.03); if (row.filter((c) => dist(c, hair) < 30).length > row.length * 0.1) length = 0.25 + i * 0.094; else break; } }
  const vivid = [...torso, ...sides].sort((a, b) => Math.max(...b) - Math.min(...b) - (Math.max(...a) - Math.min(...a)))[0];
  const colors: Partial<Appearance["colors"]> = {}; const put = (k: keyof Appearance["colors"], c?: RGB) => { const v = hex(c); if (v) colors[k] = v; };
  put("top", torso[0]); put("trim", torso[1] ?? torso[0]); put("jacket", sides[0]); put("gloves", sides[1] ?? sides[0]); put("pants", legs[0]); put("boots", feet[0]); put("accent", vivid);
  const size = Math.round(Math.min(w, h, full ? bh * 0.2 : Math.max(bw, bh) * 0.86)), cx = x0 + bw / 2;
  return { patch: { skin: hex(skin), hair: { color: hex(hair), length }, colors }, framing: full ? "full" : "bust", busy: fg.reduce((n, v) => n + v, 0) > w * h * 0.6, crop: { x: Math.round(Math.max(0, Math.min(w - size, cx - size / 2))), y: Math.round(Math.max(0, y0 - size * 0.04)), size } };
}

/** Pixel-art portrait straight from the reference: block averaging, a 20-colour palette and light ordered dithering. */
export function pixelPortrait(p: Pixels, crop: Reading["crop"], size = 48): Raster {
  const out = new Raster(size, size), fg = foreground(p), cell = crop.size / size, px: (RGB | null)[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s: RGB = [0, 0, 0]; let n = 0, all = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = Math.floor(crop.x + (x + (i + 0.5) / 4) * cell), Y = Math.floor(crop.y + (y + (j + 0.5) / 4) * cell); if (X < 0 || Y < 0 || X >= p.width || Y >= p.height) continue; all++; const k = Y * p.width + X; if (!fg[k]) continue; for (let c = 0; c < 3; c++) s[c] += p.data[k * 4 + c]; n++; }
    px.push(n && n >= all / 2 ? [s[0] / n, s[1] / n, s[2] / n].map((v) => Math.max(0, Math.min(255, (v - 128) * 1.12 + 130))) as RGB : null);
  }
  const solid = px.filter(Boolean) as RGB[]; if (!solid.length) return out;
  let pal: RGB[] = Array.from({ length: Math.min(20, solid.length) }, (_, i) => solid[Math.floor((i * solid.length) / 20)]);
  for (let it = 0; it < 8; it++) { const sum = pal.map(() => [0, 0, 0, 0]); for (const c of solid) { let b = 0, bd = 1e9; pal.forEach((q, i) => { const e = dist(c, q); if (e < bd) { bd = e; b = i; } }); sum[b][0] += c[0]; sum[b][1] += c[1]; sum[b][2] += c[2]; sum[b][3]++; } pal = pal.map((q, i) => (sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : q)); }
  px.forEach((c, i) => { if (!c) return; const x = i % size, y = Math.floor(i / size), o = ((x + y) % 2 ? 1 : -1) * 5, t: RGB = [c[0] + o, c[1] + o, c[2] + o]; let b = pal[0], bd = 1e9; for (const q of pal) { const e = dist(t, q); if (e < bd) { bd = e; b = q; } } out.set(x, y, b); });
  return out;
}
