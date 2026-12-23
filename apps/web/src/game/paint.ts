export type Ctx = CanvasRenderingContext2D;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function canvas(w: number, h: number, draw: (c: Ctx) => void) { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = h; const x = c.getContext("2d")!; x.imageSmoothingEnabled = false; draw(x); return c; }
/** Vertical gradient through a fixed palette with ordered dithering between bands. */
export function dither(c: Ctx, x0: number, y0: number, w: number, h: number, cols: string[]) {
  const im = c.createImageData(w, h), p = cols.map(hexRgb);
  for (let y = 0; y < h; y++) { const t = (y / h) * (p.length - 1); for (let x = 0; x < w; x++) { const i = Math.min(p.length - 1, Math.floor(t + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16)), k = (y * w + x) * 4; im.data[k] = p[i][0]; im.data[k + 1] = p[i][1]; im.data[k + 2] = p[i][2]; im.data[k + 3] = 255; } }
  c.putImageData(im, x0, y0);
}
export const R = (c: Ctx, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export function disc(c: Ctx, col: string, x: number, y: number, r: number, ry = r) { c.fillStyle = col; for (let j = -Math.floor(ry); j <= ry; j++) { const w = Math.floor(r * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)))); c.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } }
/** Mountain ridge from midpoint noise, with a lit side. */
export function ridge(c: Ctx, w: number, base: number, amp: number, seed: number, body: string, lit: string, snow?: string) {
  const r = rng(seed), pk = Array.from({ length: Math.ceil(w / 46) + 2 }, () => 0.35 + r() * 0.65), hy: number[] = [];
  for (let x = 0; x < w; x++) { const i = Math.floor(x / 46), t = (x % 46) / 46, a = i % 2 ? pk[i] : pk[i] * 0.4, b = (i + 1) % 2 ? pk[i + 1] : pk[i + 1] * 0.4; hy.push(base - amp * (a + (b - a) * t) - Math.abs(((x * 7) % 11) - 5) * 0.35); }
  for (let x = 0; x < w; x++) { const y = Math.round(hy[x]), up = (hy[x + 1] ?? hy[x]) > hy[x]; R(c, body, x, y, 1, 400); if (up) for (let j = 0; j < 46; j++) if ((x + j * 2) % 7 < 4 - j / 14) R(c, lit, x, y + j, 1, 1); if (snow && y < base - amp * 0.55) R(c, snow, x, y, 1, Math.max(1, (base - amp * 0.55 - y) * (0.5 + ((x * 5) % 7) / 14))); }
}
export function planks(c: Ctx, w: number, y0: number, h: number, cols: [string, string, string, string]) {
  const [dark, mid, light, line] = cols; R(c, mid, 0, y0, w, h); let y = y0, i = 0;
  while (y < y0 + h) { const s = 5 + i * 2.4; R(c, i % 2 ? mid : light, 0, y, w, s); R(c, line, 0, y + s - 1, w, 1); const r = rng(i * 31 + 5); for (let x = r() * 60; x < w; x += 46 + r() * 70) { R(c, line, x, y, 1, s); R(c, dark, x + 3, y + 1, 1, 1); R(c, dark, x - 3, y + 1, 1, 1); } for (let k = 0; k < w / 14; k++) R(c, dark, r() * w, y + 1 + r() * (s - 3), 4 + r() * 14, 1); y += s; i++; }
}
