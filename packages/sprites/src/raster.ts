/** Tiny software rasteriser for pixel art: no anti-aliasing, tone ramps, one-pixel outlines. Runs in browser and Node. */
export type RGB = [number, number, number];
/** outline, dark, mid, light, highlight */
export type Ramp = [RGB, RGB, RGB, RGB, RGB];
export type V = [x: number, y: number];

export const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const toHex = (c: RGB) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Shadows lean cool and highlights lean warm, the way 16-bit artists shifted hue along a ramp. */
export function ramp(hex: string): Ramp {
  const c = rgb(hex), lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
  return [mix(mix(c, [18, 8, 30], 0.78), [0, 0, 0], 0.1), mix(c, [44, 20, 78], 0.42), c, mix(c, [255, 240, 205], lum > 0.7 ? 0.5 : 0.28), mix(c, [255, 252, 238], lum > 0.7 ? 0.85 : 0.58)];
}

export class Raster {
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  constructor(readonly w: number, readonly h: number) { this.data = new Uint8ClampedArray(w * h * 4); }
  set(x: number, y: number, c: RGB, a = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = a; }
  blit(src: Raster, dx: number, dy: number) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const i = (y * src.w + x) * 4; if (src.data[i + 3]) this.set(x + dx, y + dy, [src.data[i], src.data[i + 1], src.data[i + 2]], src.data[i + 3]); }
  }
}

/** One body part. Shapes are added in rig space (y up), then flushed with a shared outline. */
export class Part {
  private px = new Map<number, [Ramp, number]>();
  constructor(private r: Raster, private ox: number, private oy: number) {}
  put(x: number, y: number, ramp: Ramp, tone: number) {
    const X = Math.round(this.ox + x), Y = Math.round(this.oy - y);
    if (X >= 0 && Y >= 0 && X < this.r.w && Y < this.r.h) this.px.set(Y * this.r.w + X, [ramp, Math.max(0, Math.min(4, tone))]);
  }
  /** Scans a box and paints where `f` returns a colour. */
  scan(x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => [Ramp, number] | null) {
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) { const c = f(x, y); if (c) this.put(x, y, c[0], c[1]); }
  }
  capsule(a: V, b: V, ra: number, rb: number, color: (t: number, side: number) => Ramp, bias = 0) {
    const m = Math.max(ra, rb) + 1, dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-6;
    this.scan(Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), cx = a[0] + dx * t, cy = a[1] + dy * t, r = ra + (rb - ra) * t, d = Math.hypot(x - cx, y - cy);
      if (d > r) return null;
      return [color(t, (x - cx) / r), shade((x - cx) / r, (y - cy) / r) + bias];
    });
  }
  poly(pts: V[], color: Ramp, tone: number | ((x: number, y: number) => number) = 2) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    this.scan(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; }
      return inside ? [color, typeof tone === "number" ? tone : tone(x, y)] : null;
    });
  }
  flush(outline = true) {
    const { w } = this.r;
    if (outline) for (const [k, [ramp]] of this.px) for (const d of [-1, 1, -w, w]) { const n = k + d; if (!this.px.has(n) && n >= 0) this.r.set(n % w, Math.floor(n / w), ramp[0]); }
    for (const [k, [ramp, tone]] of this.px) this.r.set(k % w, Math.floor(k / w), ramp[tone]);
    this.px.clear();
  }
}
/** Light from the upper front. */
export const shade = (nx: number, ny: number) => { const v = nx * 0.35 + ny * 0.85; return v > 0.62 ? 3 : v < -0.38 ? 1 : 2; };
