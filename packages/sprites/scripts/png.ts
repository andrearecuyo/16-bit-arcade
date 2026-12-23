import { deflateSync } from "node:zlib";
import type { Raster } from "../src/index.ts";
const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t: string, d: Buffer) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); };
export function png(r: Raster, scale = 1): Buffer {
  const w = r.w * scale, h = r.h * scale, raw = Buffer.alloc(h * (w * 4 + 1)), head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Math.floor(y / scale) * r.w + Math.floor(x / scale)) * 4; raw.set(r.data.subarray(i, i + 4), y * (w * 4 + 1) + 1 + x * 4); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
