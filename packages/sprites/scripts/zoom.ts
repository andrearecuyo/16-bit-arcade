// pnpm --filter @p1/sprites exec tsx scripts/zoom.ts <out.png> [fighter] [anim:frame ...]  : chosen frames, enlarged
import { writeFileSync } from "node:fs";
import { FIGHTERS, type Archetype } from "@p1/shared";
import { FRAME_H, FRAME_W, Raster, renderFrame, type AnimName } from "../src/index.ts";
import { png } from "./png.ts";
const [out = "zoom.png", id = "player1", ...want] = process.argv.slice(2), list = want.length ? want : ["idle:0", "sp:4"], K = list.length > 4 ? 3 : 5, cols = Math.min(4, list.length);
const r = new Raster(FRAME_W * K * cols, FRAME_H * K * Math.ceil(list.length / cols));
for (let i = 0; i < r.data.length; i += 4) r.data.set([150, 110, 130, 255], i);
list.forEach((w, n) => { const [a, f = "0"] = w.split(":"), s = renderFrame(FIGHTERS[id as Archetype].appearance, id as Archetype, a as AnimName, +f); for (let y = 0; y < FRAME_H * K; y++) for (let x = 0; x < FRAME_W * K; x++) { const i = (Math.floor(y / K) * FRAME_W + Math.floor(x / K)) * 4; if (s.data[i + 3]) r.set((n % cols) * FRAME_W * K + x, Math.floor(n / cols) * FRAME_H * K + y, [s.data[i], s.data[i + 1], s.data[i + 2]]); } });
writeFileSync(out, png(r));
