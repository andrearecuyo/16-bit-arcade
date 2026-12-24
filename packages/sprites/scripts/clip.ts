// pnpm --filter @p1/sprites exec tsx scripts/clip.ts : lists drawings that touch the edge of their frame, for every fighter and costume
import { ARCHETYPES, FIGHTERS } from "@p1/shared";
import { FRAME_H, FRAME_W, Raster, buildAnims, drawFighter } from "../src/index.ts";
const only = process.argv.slice(2);
let bad = 0;
for (const k of ARCHETYPES) if (!only.length || only.includes(k)) for (const c of FIGHTERS[k].costumes) for (const a of buildAnims(c.appearance, k)) a.frames.forEach((p, i) => { const r = new Raster(FRAME_W, FRAME_H); drawFighter(r, c.appearance, p); const n = [0, 0, 0]; for (let x = 0; x < FRAME_W; x++) if (r.data[x * 4 + 3]) n[0]++; for (let y = 0; y < FRAME_H; y++) for (const x of [0, FRAME_W - 1]) if (r.data[(y * FRAME_W + x) * 4 + 3]) n[x ? 2 : 1]++; if (n[0] + n[1] + n[2] > 2) { bad++; if (bad < 40) console.log(k, c.id, a.name, i, "top", n[0], "left", n[1], "right", n[2]); } });
console.log(bad, "clipped drawings");
