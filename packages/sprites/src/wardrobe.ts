import { FIGHTERS, type Appearance } from "@p1/shared";
import { KEYS, PALETTE, PARTS, STEP } from "./player1art.ts";
import { ramp, rgb, type RGB, type V } from "./raster.ts";

/**
 * Every fighter is built from PLAYER 1's painted parts. This file restyles those parts: cloth changes material but keeps
 * its painted light and shade, and new pieces (hair, armour, robes, gear) are painted with the same outline and texture.
 * All coordinates are pixels of docs/reference/player1.webp, like the outlines in scripts/cut-player1.py.
 */
const P1 = FIGHTERS.player1.appearance;
export type Mat = "ink" | "skin" | "hair" | "top" | "trim" | "pants" | "gloves" | "boots" | "accent" | "white" | "mouth" | "jacket" | "eye" | "cape" | "weapon";
/** The picture's palette, plus the materials her outfit does not have. */
const FULL: [string, string][] = [...PALETTE, ...(["jacket", "eye", "cape", "weapon"] as const).flatMap((m) => [0, 1, 2, 3, 4, 5].map((i): [string, string] => [m, "#" + (i * 40 + 16).toString(16).padStart(2, "0").repeat(3)]))];
export const NAMES = [...new Set(FULL.map((p) => p[0]))] as Mat[];
export const MAT = FULL.map((p) => NAMES.indexOf(p[0] as Mat));
const lum = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
/** Palette entries of each material from dark to light, and each entry's place in that order (0 to 1). */
export const TONES = NAMES.map((n) => FULL.map((p, i) => [p, i] as const).filter(([p]) => p[0] === n).sort((a, b) => lum(rgb(a[0][1])) - lum(rgb(b[0][1]))).map(([, i]) => i));
const RANK = FULL.map((_, i) => { const l = TONES[MAT[i]]; return l.indexOf(i) / Math.max(1, l.length - 1); });
const entry = (m: Mat, t: number) => { const l = TONES[NAMES.indexOf(m)]; return l[Math.max(0, Math.min(l.length - 1, Math.round(t * (l.length - 1))))]; };

/** The picture's own colours, or the same light and shade in this fighter's colours. */
let last: { key: string; colors: RGB[] } | null = null;
export function colorsFor(a: Appearance): RGB[] {
  const key = JSON.stringify([a.skin, a.eyes, a.hair.color, a.colors]); if (last?.key === key) return last.colors;
  const want: Record<string, [now: string, was: string]> = { skin: [a.skin, P1.skin], hair: [a.hair.color, P1.hair.color], eye: [a.eyes, ""], jacket: [a.colors.jacket, ""], cape: [a.colors.cape, ""], weapon: [a.colors.weapon, ""] };
  for (const k of ["top", "trim", "pants", "gloves", "boots", "accent"] as const) want[k] = [a.colors[k], P1.colors[k]];
  const colors = FULL.map(([mat, hex], n) => { const c = rgb(hex), w = want[mat]; if (!w || w[0] === w[1]) return c; const t = 0.12 + RANK[n] * 3.4, r = ramp(w[0]), i = Math.min(3, Math.floor(t)), f = t - i; return [0, 1, 2].map((k) => r[i][k] + (r[i + 1][k] - r[i][k]) * f) as RGB; });
  last = { key, colors }; return colors;
}

export interface Art { x: number; y: number; w: number; h: number; cells: Uint8Array }
type PartName = keyof typeof PARTS;
const raw = new Map<PartName, Art>();
function original(n: PartName): Art {
  let a = raw.get(n); if (a) return a;
  const [x, y, w, h, code] = PARTS[n], cells = new Uint8Array(w * h); let at = 0;
  for (const m of code.matchAll(/(\D)(\d*)/g)) { const v = m[1] === "." ? 0 : KEYS.indexOf(m[1]) + 1, len = m[2] ? +m[2] : 1; cells.fill(v, at, at + len); at += len; }
  a = { x, y, w, h, cells }; raw.set(n, a); return a;
}

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Blocky mottling like the picture's cloth. */
const grain = (x: number, y: number) => (hash(Math.floor(x / 7), Math.floor(y / 9)) - 0.5) * 0.22 + (hash(Math.floor(x / 14) + 9, Math.floor(y / 15)) - 0.5) * 0.12;
type Tone = (x: number, y: number) => number;
/** Closed smooth curve through the points. */
const smooth = (p: V[]): V[] => p.flatMap((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], d = p[(i + 2) % p.length]; return [0, 0.25, 0.5, 0.75].map((t): V => [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as V); });
const within = (p: V[], x: number, y: number) => { let q = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) q = !q; return q; };

/** An editable copy of a part, or an empty sheet. */
class Sheet {
  constructor(readonly x: number, readonly y: number, readonly w: number, readonly h: number, readonly cells = new Uint8Array(w * h)) {}
  static of(n: PartName, pad = 0): Sheet { const a = original(n), g = Math.ceil(pad / STEP), s = new Sheet(a.x - g * STEP, a.y - g * STEP, a.w + g * 2, a.h + g * 2); for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) s.cells[(j + g) * s.w + i + g] = a.cells[j * a.w + i]; return s; }
  static blank(x0: number, y0: number, x1: number, y1: number) { return new Sheet(x0, y0, Math.ceil((x1 - x0) / STEP), Math.ceil((y1 - y0) / STEP)); }
  /** Visits every cell. Return a material and tone to repaint, null to erase, undefined to leave. */
  each(f: (x: number, y: number, m: Mat | "", t: number) => [Mat, number] | null | undefined) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const k = j * this.w + i, c = this.cells[k], r = f(this.x + (i + 0.5) * STEP, this.y + (j + 0.5) * STEP, c ? NAMES[MAT[c - 1]] : "", c ? RANK[c - 1] : 0); if (r !== undefined) this.cells[k] = r ? entry(r[0], r[1]) + 1 : 0; } return this; }
  /** Paints the single cell under a point. */
  each1(x: number, y: number, m: Mat, t: number) { const i = Math.floor((x - this.x) / STEP), j = Math.floor((y - this.y) / STEP); if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.cells[j * this.w + i] = entry(m, t) + 1; }
  /** Same light and shade, other material. */
  swap(from: Mat | Mat[], to: Mat, where: (x: number, y: number) => boolean = () => true, lift = 0) { const l = Array.isArray(from) ? from : [from]; return this.each((x, y, m, t) => (m && l.includes(m) && where(x, y) ? [to, t + lift] : undefined)); }
  /** Paints a shape with a dark outline. `line` is the outline's thickness in cells. */
  shape(pts: V[], mat: Mat, tone: Tone | number = 0.6, o: { line?: number; round?: boolean; clip?: (x: number, y: number) => boolean } = {}) {
    const p = o.round === false ? pts : smooth(pts), line = o.line ?? 2, ys = pts.map((v) => v[1]), xs = pts.map((v) => v[0]), y0 = Math.min(...ys), hh = Math.max(1, Math.max(...ys) - y0), x0 = Math.min(...xs), ww = Math.max(1, Math.max(...xs) - x0);
    const hit = new Uint8Array(this.w * this.h); for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const X = this.x + (i + 0.5) * STEP, Y = this.y + (j + 0.5) * STEP; if (within(p, X, Y) && (!o.clip || o.clip(X, Y))) hit[j * this.w + i] = 1; }
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const k = j * this.w + i; if (!hit[k]) continue; let rim = false; for (let d = 1; d <= line && !rim; d++) rim = i < d || j < d || i + d >= this.w || j + d >= this.h || !hit[k - d] || !hit[k + d] || !hit[k - d * this.w] || !hit[k + d * this.w]; const X = this.x + (i + 0.5) * STEP, Y = this.y + (j + 0.5) * STEP;
      this.cells[k] = rim ? entry("ink", 0) + 1 : entry(mat, typeof tone === "function" ? tone(X, Y) : tone + 0.22 - ((Y - y0) / hh) * 0.5 + ((X - x0) / ww - 0.5) * 0.24 + grain(X, Y)) + 1; }
    return this;
  }
  /** Keeps only what is inside, and closes the new edge with an outline. */
  keep(inside: (x: number, y: number) => boolean) { this.each((x, y, m) => (m && !inside(x, y) ? null : undefined)); const c = this.cells.slice(), w = this.w; return this.each1all((k, i, j) => (c[k] && [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => { const X = i + a, Y = j + b; return X < 0 || Y < 0 || X >= w || Y >= this.h || !c[Y * w + X]; }) ? entry("ink", 0) + 1 : c[k])); }
  private each1all(f: (k: number, i: number, j: number) => number) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.cells[j * this.w + i] = f(j * this.w + i, i, j); return this; }
  /** A stroke along points. */
  stroke(pts: V[], width: number, mat: Mat, tone: number, only?: (m: Mat | "") => boolean) { return this.each((x, y, m) => { if (only ? !only(m) : !m) return undefined; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) <= width / 2) return [mat, tone]; } return undefined; }); }
}

// ---------------------------------------------------------------- head
/** Strands: streaks that follow the skull, and the lit ring near the crown. */
const strands = (flow = 0): Tone => (x, y) => { const dx = x - 540, dy = y - 330, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy * 1.05); return 0.4 + Math.sin(a * 17 + d * 0.05 + flow) * 0.13 + (d > 42 && d < 58 && dy < -14 ? 0.24 : 0) + grain(x, y) * 1.1 - Math.max(0, -dx) * 0.0022; };
const FEATURES: V[] = [[512, 346], [520, 338], [590, 338], [591, 375], [582, 396], [567, 418], [545, 418], [520, 405], [508, 386]];
const SKULL: V[] = [[540, 264], [576, 268], [600, 296], [604, 330], [596, 370], [582, 398], [566, 417], [544, 417], [518, 404], [500, 392], [484, 366], [478, 330], [488, 292], [510, 271]];
type Mood = "calm" | "shout" | "hurt";
function head(a: Appearance, mood: Mood): Sheet {
  const src = Sheet.of(mood === "hurt" ? "headHurt" : "head", 90), style = a.hair.style, L = a.hair.length, man = a.build !== "slim"; let s = src;
  if (style !== "bangs" && style !== "bob") {
    // Face from the picture, on a skull of our own.
    s = Sheet.blank(400, 164, 690, 440).shape(SKULL, "skin", (x, y) => 0.8 - Math.max(0, 520 - x) * 0.006 - Math.max(0, y - 385) * 0.006 + (y < 330 ? 0.06 : 0) + grain(x, y) * 0.35);
    if (man) s.shape([[508, 360], [510, 396], [526, 418], [548, 425], [570, 423], [586, 402], [592, 366]], "skin", (x, y) => 0.76 - Math.max(0, y - 400) * 0.014 + grain(x, y) * 0.3);
    src.each((x, y, m, t) => { if (m && within(FEATURES, x, y) && !(m === "ink" && y > 380 && !(x > 540 && x < 572 && y < 412))) s.each1(x, y, m, t); return undefined; });
    s.each((x, y, m) => (m === "hair" && y > 368 ? ["skin", 0.55] : undefined));
    s.shape([[490, 352], [502, 350], [506, 366], [500, 384], [491, 378]], "skin", 0.62, { line: 1 }).stroke([[496, 360], [499, 372]], 4, "skin", 0.25);
  }
  // Lashes and pupils stay dark whatever the hair colour is.
  s.each((x, y, m) => (m === "hair" && y > 344 && y < 368 && x > 514 && x < 590 && within(FEATURES, x, y) ? ["ink", 0] : undefined));
  if (style !== "bangs" && mood === "calm") { // lips closed: every fighter has their own expression
    s.each((x, y) => (x > 540 && x < 575 && y > 385 && y < 413 ? ["skin", y > 404 ? 0.62 : 0.8] : undefined)); s.stroke([[546, 398], [558, 396], [569, 398]], 4, man ? "ink" : "mouth", man ? 0 : 0.1);
    if (!man) s.stroke([[551, 403], [564, 403]], 3, "mouth", 0.55);
  } else if (man && mood !== "hurt") s.swap("mouth", "mouth", undefined, -0.4);
  if (a.eyes !== P1.eyes && mood !== "hurt") s.each((x, y) => (y > 350 && y < 361 && ((x > 540 && x < 549) || (x > 578 && x < 584)) ? ["eye", y < 355 ? 0.45 : 0.85] : undefined));

  if (a.face === "scar") s.stroke([[528, 334], [534, 352], [530, 384]], 5, "mouth", 0.6, (m) => m === "skin").stroke([[524, 376], [538, 372]], 3, "mouth", 0.4, (m) => m === "skin");
  if (a.face === "warpaint") s.stroke([[512, 370], [544, 374]], 6, "accent", 0.85, (m) => m === "skin").stroke([[516, 382], [540, 384]], 6, "accent", 0.6, (m) => m === "skin").stroke([[574, 372], [588, 370]], 6, "accent", 0.85, (m) => m === "skin");
  if (a.face === "beard") { const mouth = (x: number, y: number) => !(x > 541 && x < 574 && y > 388 && y < (mood === "calm" ? 402 : 412)); s.shape([[500, 366], [512, 380], [530, 390], [545, 384], [560, 382], [574, 384], [586, 380], [594, 368], [592, 402], [580, 424], [562, 440 + L * 6], [542, 438 + L * 6], [518, 422], [504, 400]], "hair", (x, y) => 0.52 + Math.sin(x * 0.42 + y * 0.08) * 0.16 + grain(x, y), { clip: mouth }); }
  if (a.face === "mask") s.shape([[494, 366], [520, 372], [556, 370], [574, 364], [594, 366], [592, 392], [574, 418], [546, 424], [518, 410], [498, 394]], "top", (x, y) => 0.62 - (y - 366) * 0.008 + (x - 540) * 0.003 + (Math.abs(y - 390 - (x - 545) * 0.12) < 3 ? -0.3 : 0) + grain(x, y));
  if (a.face === "visor") s.shape([[488, 344], [540, 340], [602, 342], [603, 364], [566, 370], [520, 368], [489, 362]], "eye", (x, y) => 0.9 - (y - 342) * 0.022 + (Math.abs(x - y * 0.6 - 345) < 8 ? 0.4 : 0));

  if (a.face === "veil") { s.shape([[490, 370], [520, 376], [556, 374], [578, 368], [597, 370], [600, 398], [590, 424], [566, 440], [536, 442], [508, 428], [490, 400]], "accent", (x, y) => 0.72 - (y - 370) * 0.006 + Math.sin(x * 0.22 + y * 0.05) * 0.12 + grain(x, y) * 0.6); s.stroke([[492, 373], [520, 379], [556, 377], [596, 372]], 6, "trim", 0.9, (m) => m === "accent"); }
  if (a.face === "mech") { s.each((x, y, m) => (m && m !== "hair" && within(FEATURES, x, y) ? ["skin", 0.62 - (y - 380) * 0.004 + (x - 545) * 0.003] : undefined)); s.shape([[506, 344], [548, 340], [598, 344], [598, 360], [552, 362], [508, 360]], "eye", (x, y) => 0.95 - Math.abs(y - 351) * 0.06, { round: false }); s.stroke([[520, 378], [590, 376]], 3, "ink", 0).stroke([[546, 380], [548, 414]], 3, "ink", 0).stroke([[526, 392], [584, 390]], 3, "ink", 0).stroke([[532, 403], [578, 401]], 3, "ink", 0).stroke([[498, 338], [500, 392]], 5, "trim", 0.8, (m) => m === "skin"); }

  const cap: V[] = [[500, 366], [508, 346], [522, 328], [546, 317], [574, 318], [592, 328], [602, 350], [612, 326], [606, 292], [584, 266], [548, 254], [512, 258], [484, 280], [470, 314], [470, 346], [480, 374], [494, 384]];
  if (style === "bob") { const low = 392 + L * 26; s.each((x, y, m) => (m && (x < 505 || x > 594) && y > low ? null : undefined)); s.shape([[474, 330], [505, 350], [508, low - 8], [500, low + 6], [474, low + 4], [456, low - 6], [456, 372]], "hair", strands(1)).shape([[592, 332], [618, 336], [624, 370], [618, low - 6], [600, low], [594, 380]], "hair", strands(2)); }
  if (style === "ponytail") { s.shape(cap, "hair", strands()); s.shape([[552, 290], [596, 300], [608, 336], [600, 372], [592, 342], [580, 330], [572, 350], [562, 326]], "hair", strands(2)).shape([[540, 294], [520, 312], [508, 344], [502, 384], [498, 340], [508, 306]], "hair", strands(3)).shape([[458, 306], [476, 298], [484, 316], [470, 330], [456, 324]], "accent", 0.7); }
  if (style === "slick") s.shape([...cap.slice(0, 13), [448, 322], [432, 340 + L * 20], [456, 352], [452, 374 + L * 14], [476, 372], [492, 384]] as V[], "hair", (x, y) => 0.42 + Math.sin((y + (x - 540) * 0.28) * 0.4) * 0.16 + (y < 284 && y > 268 ? 0.26 : 0) + grain(x, y));
  if (style === "long") { s.shape(cap, "hair", strands()); s.shape([[566, 268], [534, 296], [524, 334], [510, 368], [512, 408], [494, 424 + L * 10], [470, 410], [458, 370], [470, 310], [510, 268]], "hair", strands(1)).shape([[562, 268], [590, 282], [612, 310], [622, 356], [616, 404 + L * 10], [600, 412], [596, 376], [588, 344], [570, 326], [556, 296]], "hair", strands(2)); }
  if (style === "spiky") { const k = 20 + L * 46, tips: [number, number][] = [[196, 0.7], [170, 0.95], [146, 1.1], [120, 1.15], [94, 1.1], [68, 0.95], [44, 0.7]]; for (const [g, m] of tips) { const c = Math.cos((g * Math.PI) / 180), n = -Math.sin((g * Math.PI) / 180), at = (d: number, w: number): V => [540 + c * d - n * w, 322 + n * d + c * w]; s.shape([at(40, -22), at(58 + k * m, -4), at(40, 22)], "hair", strands(g), { round: false }); } s.shape(cap, "hair", strands(), { line: 1 }); for (const [x, y] of [[528, 336], [552, 330], [576, 332], [596, 344]]) s.shape([[x - 12, 300], [x + 12, 302], [x + 2, y]], "hair", strands(x), { round: false, line: 1 }); }
  if (style === "mohawk") { s.each((x, y, m, t) => (m === "skin" && y < 336 - Math.max(0, x - 520) * 0.4 && !within(FEATURES, x, y) ? ["skin", t - 0.3 - (hash(x, y) > 0.6 ? 0.25 : 0)] : undefined)); const up = 26 + L * 56, crest: V[] = [[588, 306], [600, 282 - up * 0.35], [584, 280 - up * 0.3], [580, 262 - up * 0.85], [560, 262 - up * 0.5], [546, 254 - up], [530, 258 - up * 0.55], [508, 262 - up * 0.95], [500, 272 - up * 0.45], [474, 284 - up * 0.7], [472, 300 - up * 0.2], [446, 322 - up * 0.3], [456, 346], [444, 372], [474, 366], [492, 320], [520, 290], [556, 282]]; s.shape(crest, "hair", (x, y) => 0.5 + Math.sin(x * 0.34 + y * 0.12) * 0.2 + (300 - y) * 0.002 + grain(x, y), { round: false }); }
  if (style === "afro") { const R = 66 + L * 26, ring: V[] = Array.from({ length: 26 }, (_, i) => { const g = (i / 26) * Math.PI * 2, d = R * (i % 2 ? 1 : 0.93); return [532 + Math.cos(g) * d, 312 + Math.sin(g) * d * 0.95]; }); const open: V[] = [[508, 398], [506, 345], [520, 316], [548, 306], [578, 310], [596, 330], [596, 372], [580, 440], [520, 440]]; s.shape(ring, "hair", (x, y) => 0.42 + (hash(Math.floor(x / 6), Math.floor(y / 6)) - 0.5) * 0.5 - (y - 312) * 0.002 + (x - 532) * 0.001, { clip: (x, y) => !within(open, x, y) && y < 400 }); }

  if (a.accessory === "headband") s.shape([[472, 322], [520, 312], [566, 308], [608, 316], [609, 334], [566, 328], [520, 332], [473, 342]], "accent", (x, y) => 0.75 - Math.max(0, 510 - x) * 0.008 + grain(x, y), { round: false });
  // Headgear goes over the hair.
  const metal = (y0: number): Tone => (x, y) => 0.86 - (y - y0) * 0.005 + (x - 540) * 0.0015 + grain(x, y) * 0.6;
  switch (a.helm) {
    case "kabuto": {
      s.shape([[478, 330], [462, 356], [440, 396], [452, 420], [492, 414], [506, 380], [508, 344]], "top", (x, y) => 0.6 - (y - 330) * 0.002 + (Math.floor((y - 330) / 15) & 1 ? -0.2 : 0.08) + grain(x, y));
      s.shape([[470, 334], [474, 290], [498, 258], [540, 244], [580, 252], [604, 282], [612, 322], [566, 326], [520, 332]], "top", metal(244)); for (const x of [500, 526, 552, 580]) s.stroke([[540, 246], [x, 326]], 3, "ink", 0, (m) => m === "top");
      s.shape([[464, 336], [520, 324], [568, 318], [618, 322], [624, 336], [570, 334], [520, 340], [466, 350]], "trim", 0.85, { round: false });
      // dragon crest
      s.shape([[560, 316], [548, 286], [520, 262], [498, 222], [502, 188], [518, 226], [548, 252], [572, 282]], "trim", 0.95).shape([[572, 318], [580, 284], [604, 258], [626, 222], [628, 186], [640, 228], [622, 268], [596, 296], [588, 320]], "trim", 1).shape([[558, 322], [560, 296], [574, 284], [590, 298], [590, 322], [574, 330]], "accent", 0.9); break;
    }
    case "crown": s.shape([[476, 326], [480, 296], [500, 306], [508, 272], [528, 298], [548, 250], [566, 294], [586, 268], [594, 300], [612, 292], [610, 320], [566, 312], [520, 318]], "trim", (x, y) => 1 - (y - 250) * 0.005 + grain(x, y), { round: false }).shape([[540, 294], [550, 280], [560, 294], [550, 308]], "accent", 1, { round: false, line: 1 }); break;
    case "hood": { const open: V[] = [[506, 414], [502, 352], [518, 316], [550, 300], [584, 308], [602, 338], [600, 400], [580, 450], [520, 450]]; s.shape([[540, 236], [584, 244], [612, 282], [622, 336], [616, 396], [604, 424], [560, 440], [500, 438], [458, 420], [440, 372], [450, 306], [488, 254]], "top", (x, y) => 0.55 - (y - 250) * 0.0014 + (x - 530) * 0.0016 + Math.sin(x * 0.12 + y * 0.06) * 0.08 + grain(x, y), { clip: (x, y) => !within(open, x, y) }); s.each((x, y, m) => (m === "hair" && within(open, x, y) && y < 336 ? ["ink", 0] : undefined)); break; }
    case "halo": for (let i = 0; i < 40; i++) { const g = (i / 40) * Math.PI * 2, x = 532 + Math.cos(g) * 66, y = 208 + Math.sin(g) * 17; s.each((X, Y) => (Math.hypot(X - x, (Y - y) * 1.1) < 8 ? ["trim", Math.sin(g) > 0 ? 1 : 0.7] : undefined)); } break;
    case "horns": s.shape([[492, 296], [470, 276], [444, 236], [448, 190], [462, 226], [486, 256], [516, 274]], "accent", 0.85).shape([[572, 276], [600, 254], [622, 214], [618, 174], [642, 216], [636, 262], [600, 296]], "accent", 1).shape([[476, 316], [520, 292], [566, 288], [612, 304], [612, 322], [566, 308], [520, 312], [478, 334]], "trim", 0.7, { round: false }); break;
    case "mech": s.shape([[474, 344], [470, 298], [496, 262], [544, 248], [590, 262], [610, 304], [608, 334], [560, 330], [512, 338]], "top", metal(250)).shape([[532, 262], [540, 224], [566, 222], [576, 258], [568, 300], [548, 304]], "trim", 0.9, { round: false }).shape([[474, 334], [500, 330], [506, 372], [486, 384], [470, 366]], "top", 0.5).stroke([[486, 340], [490, 374]], 5, "trim", 1, (m) => m === "top").shape([[474, 300], [452, 252], [442, 206], [462, 244], [488, 286]], "top", 0.8, { round: false }); break;
  }
  return s;
}

// ---------------------------------------------------------------- body
const BROAD: V[] = [[508, 388], [504, 416], [480, 424], [450, 430], [438, 452], [450, 488], [468, 530], [492, 562], [498, 586], [592, 586], [598, 560], [610, 522], [622, 484], [624, 450], [608, 426], [574, 418], [558, 408], [556, 388]];
const LONG_SLEEVES = ["open", "hooded", "longcoat"];
function torso(a: Appearance): Sheet {
  const man = a.build !== "slim", top = a.top, s = man ? Sheet.blank(420, 380, 650, 600) : Sheet.of("torso", 20);
  if (man) {
    s.shape(BROAD, "skin", (x, y) => 0.78 - Math.max(0, 530 - x) * 0.0045 - (y > 500 ? 0.08 : 0) + grain(x, y) * 0.5, { round: true });
    const on = (m: Mat | "") => m === "skin", chest = top === "bare" || top === "gi", belly = chest || top === "crop" || top === "emblem"; if (chest) s.stroke([[464, 488], [490, 500], [520, 502], [546, 492]], 6, "skin", 0.22, on).stroke([[552, 492], [580, 500], [612, 488]], 6, "skin", 0.22, on).stroke([[549, 440], [548, 492]], 5, "skin", 0.32, on); if (belly) s.stroke([[548, 492], [547, 574]], 5, "skin", 0.32, on); if (belly) for (const y of [520, 540, 560]) s.stroke([[518, y], [546, y + 3], [576, y]], 4, "skin", 0.36, on); s.stroke([[510, 420], [536, 432], [566, 420]], 5, "skin", 0.3, on);
    s.each((x, y, m) => (m === "skin" && y > 566 ? ["pants", 0.4 + grain(x, y)] : undefined));
  }
  const paint = (m: Mat, where: (x: number, y: number) => boolean) => s.swap(["skin", "top", "trim"], m, where, man ? -0.12 : 0);
  const collar = (x: number, y: number) => y < 428 || (Math.abs(x - 534) < 30 && y < 442 - Math.abs(x - 534) * 0.3), side = (x: number, y: number) => (x < (man ? 470 : 482) && y < 476) || (x > (man ? 600 : 584) && y < 478);
  const vee = (x: number, y: number) => y < 430 || Math.abs(x - 538) < (man ? 500 : 474) * 0.42 - y * 0.42;
  if (!man && top !== "emblem") s.swap("trim", "top", undefined, -0.1);
  switch (top) {
    case "emblem": if (man) { paint("top", (x, y) => y < 520 && !collar(x, y) && !side(x, y)); Sheet.of("torso").each((x, y, m, t) => { if (m === "trim") s.each1(x + 28, y - 8, "trim", t); return undefined; }); s.stroke([[462, 520], [612, 520]], 6, "ink", 0); } break;
    case "crop": paint("top", (x, y) => y < 520 && !collar(x, y) && !side(x, y)); s.stroke([[456, 516], [540, 521], [604, 514]], 9, "trim", 0.75, (m) => m === "top").stroke([[494, 440], [512, 462], [548, 462], [578, 436]], 6, "trim", 0.7, (m) => m === "top"); if (man) s.stroke([[462, 524], [612, 524]], 5, "ink", 0); break;
    case "tank": paint("top", (x, y) => !collar(x, y) && !side(x, y) && y < 566); s.stroke([[492, 432], [510, 452], [536, 460], [562, 450], [580, 430]], 7, "trim", 0.7, (m) => m === "top"); break;
    case "tee": paint("top", (x, y) => !collar(x, y) && y < 566); s.stroke([[500, 428], [516, 442], [540, 446], [566, 430]], 7, "trim", 0.75, (m) => m === "top"); break;
    case "gi": { paint("top", (x, y) => !vee(x, y) && y < 566); const deep = man ? 498 : 472; s.stroke([[496, 424], [540, deep], [578, 566]], 13, "ink", 0, (m) => m === "top").stroke([[580, 422], [540, deep], [500, 566]], 13, "ink", 0, (m) => m === "top" || m === "ink").stroke([[498, 426], [538, deep]], 9, "trim", 0.55, (m) => m !== "skin" && m !== "").stroke([[578, 424], [538, deep], [502, 562]], 8, "trim", 0.8, (m) => m !== "skin" && m !== ""); break; }
    case "armor": { paint("top", (x, y) => !collar(x, y) && y < 566); s.shape([[474, 438], [508, 434], [536, 448], [566, 436], [600, 438], [612, 470], [602, 512], [548, 524], [480, 514], [458, 476]], "top", (x, y) => 0.88 - (y - 436) * 0.006 - Math.abs(x - 556) * 0.003 + grain(x, y) * 0.7); s.stroke([[543, 450], [545, 522]], 4, "ink", 0, (m) => m === "top").stroke([[549, 452], [551, 520]], 3, "top", 1, (m) => m === "top").shape([[530, 468], [558, 468], [554, 492], [544, 502], [534, 492]], "trim", 0.85, { round: false }); for (const y of [534, 550]) s.stroke([[478, y - 4], [546, y + 2], [604, y - 6]], 4, "ink", 0, (m) => m === "top").stroke([[482, y + 2], [546, y + 7], [600, y]], 3, "top", 0.95, (m) => m === "top"); break; }
    case "plate": { // fitted cuirass: chest plate, gem and lames below it
      paint("top", (x, y) => !collar(x, y) && y < 566); const w = man ? 0 : 8;
      s.stroke([[492 - w, 436], [508, 456], [538, 464], [566, 454], [584, 432]], 10, "trim", 0.85, (m) => m === "top"); s.stroke([[460, 506], [500, 520], [540, 508], [574, 520], [606, 502]], 9, "trim", 0.8, (m) => m === "top").stroke([[540, 464], [540, 508]], 5, "ink", 0, (m) => m === "top");
      s.each((x, y, m, t) => (m === "top" && y < 505 ? ["top", Math.min(1, t * 0.6 + 0.34 - Math.hypot((x - 566) / 60, (y - 470) / 40) * 0.12)] : undefined)); s.shape([[528, 462], [540, 452], [554, 462], [540, 480]], "accent", 1, { round: false, line: 1 }); for (const y of [532, 549]) s.stroke([[470, y - 3], [540, y + 5], [606, y - 5]], 4, "ink", 0, (m) => m === "top").stroke([[470, y + 4], [540, y + 11], [606, y + 1]], 3, "trim", 0.7, (m) => m === "top"); break;
    }
    case "cyber": { // hard panels with lit seams
      paint("top", (x, y) => y < 566 && !(y < 418)); s.each((x, y, m, t) => (m === "top" ? ["top", 0.34 + t * 0.5 + (y < 500 ? 0.12 : -0.06)] : undefined));
      s.stroke([[474, 446], [508, 470], [540, 478], [572, 468], [600, 444]], 5, "ink", 0, (m) => m === "top").stroke([[540, 478], [540, 564]], 5, "ink", 0, (m) => m === "top").stroke([[478, 512], [540, 524], [598, 510]], 5, "trim", 1, (m) => m === "top").stroke([[500, 432], [520, 446], [560, 446], [580, 430]], 7, "trim", 1, (m) => m === "top").stroke([[494, 530], [500, 566]], 5, "trim", 0.9, (m) => m === "top").stroke([[584, 528], [578, 566]], 5, "trim", 0.9, (m) => m === "top"); s.shape([[530, 486], [552, 486], [556, 500], [541, 512], [526, 500]], "eye", 1, { round: false, line: 1 }); break;
    }
    case "bare": if (!man) { s.swap("top", "trim", undefined, 0.15); for (let y = 446; y < 524; y += 13) s.stroke([[456, y + 8], [596, y - 6]], 3, "trim", 0.1, (m) => m === "trim"); } break;
  }
  if (a.jacket !== "none") {
    const l = (y: number) => 494 + (y - 430) * 0.1, r = (y: number) => 580 - (y - 430) * 0.06, bare = a.jacket === "sleeveless";
    s.each((x, y, m, t) => { if (!m || y < 420 || y > 574 || (y < 432 && x > 500 && x < 572)) return undefined; const e = x < 536 ? l(y) - x : x - r(y); if (e < -4) return undefined; if (e < 0) return ["ink", 0]; if (m === "ink" && (x < 470 || x > 596 || y > 560)) return undefined; return e < 9 ? ["trim", 0.72 + grain(x, y)] : ["jacket", (m === "ink" ? 0.3 : 0.3 + t * 0.5) + (x > 580 ? 0.12 : -0.05) + grain(x, y)]; });
    if (bare) s.stroke([[462, 436], [452, 462]], 6, "trim", 0.6, (m) => m === "jacket");
  }
  if (a.accessory === "necklace") for (let i = -4; i <= 4; i++) { const x = 536 + i * 10, y = 474 - i * i * 2; s.shape([[x - 6, y - 6], [x + 6, y - 6], [x + 6, y + 6], [x - 6, y + 6]], "accent", i % 2 ? 0.6 : 1, { round: false, line: 0 }); if (!i) s.shape([[x - 12, y + 6], [x + 12, y + 6], [x, y + 32]], "accent", 0.95, { round: false, line: 1 }); }
  return s;
}

type Zone = "fist" | "wrist" | "fore" | "upper";
/** Dresses an arm piece. `zone` says which part of the arm a point is, `along` runs down the forearm from 0 at the elbow to 1 at the wrist. */
function dressArm(s: Sheet, a: Appearance, zone: (x: number, y: number) => Zone, along: (x: number, y: number) => number) {
  const g = a.gloves, skinny = (m: Mat | "") => m === "skin" || m === "gloves", coat = LONG_SLEEVES.includes(a.jacket), sleeve: Mat | null = coat ? "jacket" : a.top === "gi" || a.top === "tee" || a.top === "armor" || a.top === "cyber" ? "top" : null;
  return s.each((x, y, m, t) => {
    if (!skinny(m)) return undefined; const z = zone(x, y), u = along(x, y);
    if (z === "upper") return sleeve && (coat || a.top === "gi" || u < (a.top === "tee" ? 0.6 : 0.36)) ? [sleeve, t * 0.75 + 0.05 + grain(x, y)] : sleeve && u < (a.top === "tee" ? 0.68 : 0.44) ? ["trim", 0.65] : undefined;
    if (z === "fist") return g === "gauntlet" || g === "boxing" ? ["gloves", t * 0.8 + 0.15] : g === "wraps" && u < 0.55 ? [(Math.floor(u * 11) & 1) ? "gloves" : "trim", 0.35 + t * 0.4] : g === "fingerless" && u < 0.55 ? ["gloves", 0.2 + t * 0.6] : undefined;
    if (coat && u < 0.72) return [u > 0.62 ? "trim" : "jacket", t * 0.75 + 0.05 + grain(x, y)]; if (a.top === "gi" && g !== "gauntlet" && u < 0.3) return [u > 0.2 ? "trim" : "top", t * 0.75 + 0.05];
    if (g === "gauntlet" && u > 0.22) return [u < 0.34 ? "accent" : "gloves", (m === "gloves" ? 0.35 + t * 0.4 : 0.15 + t * 0.7) + (Math.abs(u - 0.62) < 0.03 ? -0.4 : 0)];
    if (g === "wraps" && u > 0.3) return [Math.floor((u + (y % 60) * 0.002) * 13) & 1 ? "gloves" : "trim", (m === "gloves" ? 0.45 : 0.1) + t * 0.55];
    if (g === "boxing" && z === "wrist") return ["trim", 0.5 + t * 0.4];
    return m === "gloves" && g === "none" ? ["skin", 0.45 + t * 0.4] : undefined;
  });
}
const project = (a: readonly number[], b: readonly number[]) => (x: number, y: number) => ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
/** Inside of an outlined band is black in the picture where a glove is: skin needs a surface there. */
const openBand = (s: Sheet, a: Appearance, where: (x: number, y: number) => boolean) => (a.gloves === "wristbands" ? s : s.each((x, y, m) => (m === "ink" && where(x, y) ? ["gloves", 0.3] : undefined)));

function legs(a: Appearance, n: "thighBack" | "shinBack" | "thighFront" | "shinFront" | "pelvis", from: readonly number[], to: readonly number[]) {
  const s = Sheet.of(n, 24), u = project(from, to), shin = n.startsWith("shin");
  if (a.accessory !== "sash") s.swap("accent", "pants", undefined, 0.05);
  if (a.pants !== "baggy" && !(a.pants === "gi" && shin)) s.swap("trim", "pants", undefined, 0.05);
  if (n === "pelvis") {
    if (a.accessory === "belt") s.shape([[478, 572], [540, 582], [610, 566], [646, 574], [646, 594], [608, 592], [540, 606], [478, 596]], "accent", (x, y) => 0.7 + grain(x, y) - (y - 580) * 0.01, { round: false }).shape([[572, 574], [600, 570], [602, 600], [574, 604]], "trim", 0.95, { round: false });
    else if (a.top === "gi" && a.accessory !== "sash") s.shape([[478, 572], [540, 580], [610, 564], [646, 572], [646, 598], [608, 594], [540, 608], [478, 600]], "accent", (x, y) => 0.55 + (Math.abs(y - 588) < 3 ? -0.35 : 0) + grain(x, y), { round: false }).shape([[576, 570], [602, 568], [606, 596], [580, 602]], "accent", 0.8);
    if (a.accessory !== "sash") s.each((x, y, m) => (!m ? undefined : y > 686 - Math.abs(x - 566) * 0.12 ? null : m === "ink" && y > 600 ? ["pants", 0.12 + grain(x, y)] : undefined));
    return s;
  }
  if (!shin) {
    if (n === "thighFront" && a.accessory !== "sash") { const edge: V[] = [[600, 580], [640, 596], [690, 648], [732, 688], [770, 714]]; s.keep((x, y) => { for (let i = 1; i < edge.length; i++) if (x <= edge[i][0]) { const [p, q] = [edge[i - 1], edge[i]]; return y > p[1] + ((x - p[0]) / (q[0] - p[0])) * (q[1] - p[1]); } return true; }); }
    if (a.pants !== "baggy" && a.pants !== "gi") { const [kx, ky] = to; s.keep((x, y) => u(x, y) < 1 || Math.hypot(x - kx, y - ky) < 58); }
    if (a.pants === "shorts") s.each((x, y, m, t) => { const k = u(x, y); return m !== "pants" || k < 0.66 ? undefined : k < 0.73 ? ["trim", 0.35 + t * 0.6] : ["skin", 0.4 + t * 0.55]; });
    return s;
  }
  s.keep((x, y) => u(x, y) > 0 || Math.hypot(x - from[0], y - from[1]) < 40); // no lump above a bent knee
  const boot = a.boots === "boots" ? 0.42 : a.boots === "greaves" ? 0.3 : a.boots === "wraps" ? 0.5 : 9;
  s.each((x, y, m, t) => { if (!m || m === "ink") return undefined; const k = u(x, y) + (x % 9) * 0.004; if (k > boot) return a.boots === "wraps" ? [Math.floor(k * 9) & 1 ? "boots" : "trim", 0.35 + t * 0.5] : [k < boot + 0.07 ? "trim" : "boots", 0.18 + t * 0.7]; return a.pants === "shorts" ? ["skin", 0.42 + t * 0.55] : undefined; });
  if (a.boots === "greaves") { const [kx, ky] = from, [ax, ay] = to, dx = (ax - kx) / 150, dy = (ay - ky) / 150, sx = n === "shinFront" ? 1 : -1, at = (d: number, w: number): V => [kx + dx * d + dy * w * sx, ky + dy * d - dx * w * sx]; s.shape([at(-6, -8), at(-8, 46), at(40, 58), at(116, 40), at(128, 12), at(60, 0)], "boots", (x, y) => 0.85 - Math.abs(u(x, y) - 0.3) * 0.7 + grain(x, y) * 0.6).shape([at(-16, 4), at(-14, 44), at(14, 52), at(26, 24), at(12, 2)], "accent", 0.8); }
  return s;
}
function shoe(a: Appearance, front: boolean): Sheet {
  const n = front ? "shoeFront" : "shoeBack"; if (a.boots === "sneakers") return Sheet.of(n);
  if (a.boots === "boots" || a.boots === "greaves") { const s = Sheet.of(n, 6); s.each((x, y, m, t) => (m === "white" ? (y > 924 ? ["ink", 0] : ["boots", 0.25 + t * 0.5]) : m === "ink" && y < 922 ? ["boots", 0.05] : m === "boots" ? ["boots", t * 0.6 + 0.3 + grain(x, y)] : undefined)); const X = (x: number) => (front ? x : 1130 - x); s.each((x, y, m) => (m === "ink" && y > 924 && y < 936 ? ["boots", 0.12] : undefined)); if (a.boots === "greaves") s.shape([[X(890), 900], [X(925), 902], [X(948), 926], [X(898), 928]], "accent", 0.8, { round: false }); else s.stroke([[X(850), 884], [X(905), 878]], 7, "trim", 0.6, (m) => m === "boots"); return s; }
  const X = (x: number) => (front ? x : 1132 - x), s = Sheet.blank(front ? 820 : 180, 836, front ? 965 : 312, 956); s.shape([[X(842), 846], [X(878), 846], [X(900), 888], [X(938), 914], [X(952), 934], [X(944), 948], [X(846), 948], [X(836), 928], [X(842), 890]], "skin", (x, y) => 0.8 - (y - 850) * 0.004 + grain(x, y) * 0.5); for (const x of [918, 930, 941]) s.stroke([[X(x), 930], [X(x + 3), 946]], 3, "skin", 0.15, (m) => m === "skin");
  if (a.boots === "wraps") s.each((x, y, m, t) => (m === "skin" && (front ? x < 912 : x > 220) ? [Math.floor((y + (front ? x : -x) * 0.5) / 12) & 1 ? "boots" : "trim", 0.3 + t * 0.5] : undefined));
  return s;
}

export interface Look { parts: Record<string, Art>; torso: number; arm: number; leg: number; shin: number; hand: number; head: number }
const JOINT = { elbow: [673, 447], wrist: [788, 449], shoulder: [596, 436], hipFront: [622, 632], kneeFront: [738, 742], ankleFront: [856, 860], hipBack: [506, 634], kneeBack: [372, 738], ankleBack: [274, 858] } as const;
const looks = new Map<string, Look>();
/** All parts for a design. Colours are applied later, so costumes share them. */
export function lookFor(a: Appearance): Look {
  const key = JSON.stringify([a.build, a.hair.style, Math.round(a.hair.length * 20), a.face, a.top, a.pants, a.jacket, a.gloves, a.boots, a.accessory, a.helm, a.back, a.weapon, a.eyes === P1.eyes]); let l = looks.get(key); if (l) return l;
  const heavy = a.build === "heavy", man = a.build !== "slim", p: Record<string, Art> = {}, style = a.hair.style, coat = LONG_SLEEVES.includes(a.jacket);
  p.head = head(a, "calm"); p.headShout = head(a, "shout"); p.headHurt = head(a, "hurt");
  if (style === "bangs" || style === "long") { p.hairBack = original("hairBack"); p.hairFront = original("hairFront"); }
  if (style === "ponytail") p.pony = Sheet.blank(330, 270, 490, 580).shape([[474, 304], [440, 296], [404, 320], [380, 372], [372, 430], [350, 500], [356, 566], [384, 520], [396, 560], [414, 500], [428, 440], [436, 380], [462, 334]], "hair", (x, y) => 0.42 + Math.sin(x * 0.3 - y * 0.05) * 0.2 + (y > 340 && y < 366 ? 0.2 : 0) + grain(x, y));
  p.torso = torso(a);
  // Arms
  const up = Sheet.of("armUpper", 16), fore = Sheet.of("armLower", 16), uUp = project(JOINT.shoulder, JOINT.elbow), uFore = project(JOINT.elbow, JOINT.wrist);
  if (coat || a.top === "gi") { const m: Mat = coat ? "jacket" : "top"; up.shape([[566, 420], [588, 400], [640, 400], [700, 410], [704, 484], [650, 486], [596, 474], [570, 456]], m, (x, y) => 0.8 - (y - 402) * 0.007 + (Math.abs((x + y * 0.5) % 46) < 6 ? -0.25 : 0) + grain(x, y)); fore.shape(coat ? [[650, 408], [700, 410], [752, 416], [754, 482], [700, 486], [650, 486]] : [[646, 406], [688, 408], [700, 412], [702, 488], [684, 490], [646, 488]], m, (x, y) => 0.8 - (y - 402) * 0.007 + grain(x, y)); fore.stroke(coat ? [[744, 420], [746, 478]] : [[692, 414], [693, 484]], 9, "trim", 0.7, (q) => q === m); }
  openBand(fore, a, (x, y) => x > 740 && x < 788 && y > 426 && y < 474);
  if (a.gloves === "gauntlet") fore.shape([[690, 410], [740, 414], [794, 420], [794, 480], [740, 486], [690, 488]], "gloves", (x, y) => 0.92 - (y - 412) * 0.009 + (Math.abs(x - 742) < 4 ? -0.5 : 0) + grain(x, y) * 0.6, { round: false }).shape([[682, 402], [702, 404], [702, 494], [682, 496]], "accent", 0.8, { round: false });
  p.armUpper = dressArm(up, a, () => "upper", uUp); p.armLower = dressArm(fore, a, (x) => (x > 738 ? "wrist" : "fore"), uFore);
  p.palm = dressArm(Sheet.of("palm"), a, () => "fist", project([784, 448], [850, 440])); p.fist = dressArm(Sheet.of("fist"), a, () => "fist", project([398, 516], [398, 446]));
  const inFist = (x: number, y: number) => y < 498 && x < 427, gu = Sheet.of("guardArm", 14); openBand(gu, a, (x, y) => !inFist(x, y) && x < 414 && y > 502 && y - 500 < (x - 362) * 1.6 && y < 556);
  p.guardArm = dressArm(gu, a, (x, y) => (inFist(x, y) ? "fist" : x > 440 && y < 516 ? "upper" : x < 414 ? "wrist" : "fore"), (x, y) => (inFist(x, y) ? (512 - y) / 70 : x > 440 && y < 516 ? 0.3 : Math.max(0, Math.min(1, (446 - x) / 50))));
  if (a.gloves === "boxing") { const mitt = (cx: number, cy: number, s: Sheet) => s.shape([[cx - 30, cy + 34], [cx - 40, cy], [cx - 28, cy - 34], [cx + 8, cy - 42], [cx + 36, cy - 22], [cx + 38, cy + 12], [cx + 26, cy + 36]], "gloves", (x, y) => 0.86 - (y - cy + 40) * 0.006 + (x - cx) * 0.003 + (Math.hypot(x - cx - 8, y - cy + 22) < 8 ? 0.4 : 0)).stroke([[cx + 14, cy - 34], [cx + 20, cy - 4], [cx + 34, cy + 6]], 4, "ink", 0, (m) => m === "gloves"); p.fist = mitt(398, 474, Sheet.blank(346, 420, 450, 524)); p.palm = p.fist; mitt(396, 476, gu); }
  // Legs
  p.thighBack = legs(a, "thighBack", JOINT.hipBack, JOINT.kneeBack); p.shinBack = legs(a, "shinBack", JOINT.kneeBack, JOINT.ankleBack); p.thighFront = legs(a, "thighFront", JOINT.hipFront, JOINT.kneeFront); p.shinFront = legs(a, "shinFront", JOINT.kneeFront, JOINT.ankleFront); p.pelvis = legs(a, "pelvis", [560, 600], [560, 700]);
  p.shoeBack = shoe(a, false); p.shoeFront = shoe(a, true);
  if (a.accessory === "sash" || (a.top === "gi" && a.accessory !== "belt")) p.tail = original("tail");
  // Extra pieces
  if (a.jacket === "longcoat") p.coat = Sheet.blank(420, 540, 700, 830).shape([[492, 552], [600, 552], [640, 610], [668, 700], [676, 790], [640, 806], [596, 780], [560, 700], [520, 790], [470, 812], [436, 790], [452, 690], [474, 610]], "jacket", (x, y) => 0.55 - (y - 552) * 0.0012 + (Math.abs((x + y * 0.2) % 40) < 6 ? -0.25 : 0) + grain(x, y));
  if (a.jacket === "hooded") p.hood = Sheet.blank(440, 370, 630, 460).shape([[462, 440], [464, 408], [492, 388], [540, 392], [586, 388], [610, 408], [612, 438], [540, 446]], "jacket", (x, y) => 0.5 - (y - 390) * 0.004 + grain(x, y));
  if (a.accessory === "scarf") { const c: Tone = (x, y) => 0.62 + Math.sin(y * 0.35 + x * 0.06) * 0.2 + grain(x, y); p.scarf = Sheet.blank(470, 384, 610, 456).shape([[492, 404], [534, 412], [580, 398], [590, 418], [574, 438], [536, 448], [500, 440], [484, 422]], "accent", c); p.scarfTail = Sheet.blank(250, 340, 520, 460).shape([[508, 408], [470, 396], [428, 398], [384, 378], [334, 384], [276, 362], [290, 392], [264, 414], [322, 426], [376, 416], [424, 436], [476, 436], [506, 438]], "accent", c); }
  if (a.accessory === "headband") p.bandTail = Sheet.blank(370, 310, 490, 430).shape([[482, 322], [448, 326], [412, 346], [380, 350], [396, 366], [430, 362], [452, 348], [440, 376], [410, 414], [436, 408], [462, 376], [482, 342]], "accent", 0.65);
  if (a.accessory === "shoulderpads") p.pad = Sheet.blank(536, 376, 664, 496).shape([[552, 446], [554, 410], [580, 386], [618, 386], [646, 412], [650, 452], [624, 470], [580, 468]], "accent", (x, y) => 1 - (y - 386) * 0.0085 + (x - 600) * 0.002 + grain(x, y) * 0.7).stroke([[556, 446], [586, 458], [622, 460], [646, 444]], 9, "trim", 0.8, (m) => m === "accent").stroke([[556, 436], [588, 448], [622, 450], [646, 434]], 3, "ink", 0, (m) => m === "accent" || m === "trim");
  if (a.accessory === "tassets") { const plate = (x: number, w: number, y1: number, s: Sheet) => s.shape([[x, 578], [x + w, 576], [x + w + 8, y1 - 26], [x + w / 2, y1], [x - 8, y1 - 24]], "accent", (X, y) => 0.9 - (y - 578) * 0.004 + (Math.floor((y - 578) / 24) & 1 ? -0.16 : 0) + grain(X, y) * 0.6, { round: false }).stroke([[x - 8, y1 - 28], [x + w / 2, y1 - 6], [x + w + 8, y1 - 30]], 8, "trim", 0.9, (m) => m === "accent"); const t = Sheet.blank(440, 560, 690, 720); plate(474, 46, 690, t); plate(610, 46, 690, t); plate(536, 56, 706, t); t.shape([[474, 566], [540, 576], [612, 560], [654, 570], [654, 592], [608, 588], [540, 600], [474, 592]], "trim", 0.8, { round: false }); p.tasset = t; }
  if (a.back === "cape" || a.back === "tattered") { const rag = a.back === "tattered", hem: V[] = rag ? [[700, 742], [672, 800], [650, 752], [618, 834], [590, 770], [556, 846], [524, 772], [488, 852], [462, 782], [424, 836], [410, 760], [376, 800]] : [[690, 772], [640, 806], [580, 820], [510, 824], [440, 816], [384, 790]]; p.cape = Sheet.blank(360, 400, 716, 866).shape([[500, 412], [584, 412], [624, 470], [660, 600], ...hem, [404, 640], [440, 490]], "cape", (x, y) => 0.5 - (y - 412) * 0.0006 + Math.sin((x - 540) * 0.075 * (1 + (820 - y) * 0.0012)) * 0.24 + grain(x, y), { round: !rag }); p.capeTop = Sheet.blank(450, 390, 640, 460).shape([[466, 436], [476, 408], [510, 396], [556, 396], [600, 406], [618, 432], [580, 446], [536, 440], [500, 448]], "cape", 0.8).stroke([[470, 438], [500, 444], [536, 436], [580, 442], [614, 430]], 7, "trim", 0.8, (m) => m === "cape"); }
  if (a.back === "wings") { // feathers fan out from the shoulder, longest at the top
    const w = Sheet.blank(80, 40, 560, 720), n = 11, root: V = [500, 440]; w.shape([[500, 452], [470, 270], [400, 250], [330, 320], [310, 420], [350, 520], [440, 520]], "cape", 0.45, { line: 0 }); for (const row of [0, 1]) for (let i = 0; i < n; i++) { const g = ((104 + i * 11.5) * Math.PI) / 180, l = (row ? 190 : 380) * (1 - Math.abs(i - 2.5) * 0.062), c = Math.cos(g), q = -Math.sin(g), at = (d: number, k: number): V => [root[0] + c * d * l - q * k, root[1] + q * d * l + c * k]; w.shape([at(0.04, -8), at(0.5, -(row ? 19 : 25)), at(0.86, -17), at(1, 0), at(0.86, 15), at(0.5, row ? 19 : 25), at(0.04, 8)], "cape", (x, y) => { const d = Math.hypot(x - root[0], y - root[1]) / l; return (row ? 0.95 : 0.8) - d * (row ? 0.3 : 0.35) + (Math.abs((x - root[0]) * q - (y - root[1]) * c) < 3 ? 0.25 : 0); }, { line: 1 }); } w.shape([[506, 452], [470, 420], [446, 350], [420, 250], [408, 200], [436, 236], [470, 320], [506, 400]], "trim", 0.85); p.wing = w; }
  // Weapons lie along +x with the grip at the origin of the hand, (0, 0).
  const W = (x0: number, y0: number, x1: number, y1: number) => Sheet.blank(x0, y0, x1, y1), edge: Tone = (_x, y) => (y < -2 ? 0.98 : 0.5), grip = (s: Sheet, l = 34) => s.shape([[-l, -7], [18, -7], [18, 7], [-l, 7]], "ink", 0, { round: false }).stroke([[-l + 6, 0], [14, 0]], 5, "accent", 0.55);
  switch (a.weapon) {
    case "sword": p.weapon = grip(W(-60, -50, 220, 50)).shape([[24, -13], [176, -11], [206, 0], [176, 11], [24, 13]], "weapon", (x, y) => (Math.abs(y) < 3 ? 0.35 : edge(x, y)), { round: false }).shape([[14, -36], [30, -34], [30, 34], [14, 36], [20, 0]], "trim", 0.9, { round: false }).shape([[-46, -10], [-32, -10], [-32, 10], [-46, 10]], "trim", 0.8, { round: false }); break;
    case "katana": p.weapon = grip(W(-70, -60, 230, 40), 52).shape([[22, -9], [90, -14], [160, -26], [212, -44], [198, -20], [160, -6], [90, 7], [22, 9]], "weapon", (x, y) => (y < -4 - x * 0.1 ? 0.5 : 1), { round: false }).shape([[14, -20], [26, -20], [26, 20], [14, 20]], "trim", 0.95, { round: false }); break;
    case "ninjato": p.weapon = grip(W(-60, -40, 190, 40)).shape([[22, -9], [156, -9], [178, 8], [22, 8]], "weapon", edge, { round: false }).shape([[14, -18], [25, -18], [25, 18], [14, 18]], "trim", 0.9, { round: false }); break;
    case "blades": p.weapon = grip(W(-50, -70, 170, 40), 26).shape([[16, -10], [60, -20], [104, -40], [146, -62], [126, -20], [84, 10], [44, 20], [16, 12]], "weapon", (x, y) => (y < -x * 0.32 ? 1 : 0.55)).shape([[10, -16], [22, -16], [22, 16], [10, 16]], "trim", 0.95, { round: false }); break;
    case "trident": p.weapon = W(-200, -60, 250, 60).shape([[-190, -6], [150, -6], [150, 6], [-190, 6]], "boots", 0.75, { round: false }).shape([[136, -40], [226, -46], [236, -38], [156, -24], [160, -8], [244, 0], [160, 8], [156, 24], [236, 38], [226, 46], [136, 40], [126, 0]], "weapon", (x, y) => 1 - Math.abs(y) * 0.008, { round: false }).shape([[-198, -10], [-176, -10], [-176, 10], [-198, 10]], "weapon", 0.8, { round: false }); break;
    case "scythe": p.weapon = W(-180, -60, 220, 150).shape([[-170, -6], [176, -6], [176, 6], [-170, 6]], "boots", 0.6, { round: false }).shape([[150, -26], [188, -34], [206, 4], [200, 56], [170, 104], [122, 136], [150, 90], [164, 46], [158, 12]], "weapon", (x, y) => (x > 186 - y * 0.32 ? 0.5 : 1)).shape([[140, -14], [164, -14], [164, 14], [140, 14]], "trim", 0.9, { round: false }); break;
    case "cannon": p.weapon = W(-110, -60, 110, 60).shape([[-96, -28], [-40, -38], [30, -36], [34, 36], [-40, 38], [-96, 28]], "weapon", (x, y) => 0.9 - (y + 38) * 0.008 + (Math.abs(((x + 200) % 38) - 6) < 4 ? -0.35 : 0), { round: false }).shape([[30, -28], [84, -26], [90, 0], [84, 26], [30, 28]], "weapon", (x, y) => 0.62 - y * 0.008, { round: false }).shape([[80, -20], [96, -18], [96, 18], [80, 20]], "trim", 1, { round: false }).stroke([[-84, 0], [24, 0]], 8, "trim", 1, (m) => m === "weapon"); break;
  }
  const cut = { baggy: 1, gi: 0.94, trousers: 0.8, shorts: 0.86, leggings: 0.66 }[a.pants], low = a.boots === "boots" || a.boots === "greaves" ? 0.72 : 1;
  l = { parts: p, torso: heavy ? 1.26 : man ? 1.04 : 1, arm: heavy ? 1.42 : man ? 1.14 : 1, hand: heavy ? 1.26 : man ? 1.08 : 1, leg: cut * (heavy ? 1.22 : man ? 1.06 : 1), shin: Math.min(cut, a.pants === "shorts" ? 0.6 : 1, a.pants === "baggy" || a.pants === "gi" ? 1 : low) * (heavy ? 1.24 : man ? 1.06 : 1), head: heavy ? 1.05 : 1 };
  if (looks.size > 24) looks.delete(looks.keys().next().value!); looks.set(key, l); return l;
}
