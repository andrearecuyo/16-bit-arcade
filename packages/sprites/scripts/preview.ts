// pnpm --filter @p1/sprites exec tsx scripts/preview.ts <outDir>  : contact sheets for a visual check of the generator
import { mkdirSync, writeFileSync } from "node:fs";
import { ARCHETYPES, FIGHTERS } from "@p1/shared";
import { FRAME_H, FRAME_W, Raster, buildAnims, drawFighter, renderSheet } from "../src/index.ts";
import { png } from "./png.ts";
const out = process.argv[2] ?? ".preview"; mkdirSync(out, { recursive: true });
const bg = (r: Raster) => { for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) r.set(x, y, [92, 100, 122]); return r; };
const pick = [["front", 0], ["idle", 0], ["fwd", 1], ["fwd", 4], ["crouch", 1], ["jump", 1], ["block", 1], ["lp", 3], ["hp", 1], ["hp", 3], ["lk", 3], ["hk", 3], ["chp", 3], ["chk", 3], ["jk", 3], ["sp", 2], ["sp", 4], ["hit", 0], ["air", 1], ["down", 1], ["getup", 1], ["dizzy", 1], ["win", 2], ["lose", 2]] as const;
const t = performance.now();
for (const id of ARCHETYPES) {
  const look = FIGHTERS[id].appearance, anims = buildAnims(look, id), r = bg(new Raster(FRAME_W * 6, FRAME_H * 4));
  pick.forEach(([n, i], k) => { const f = new Raster(FRAME_W, FRAME_H); drawFighter(f, look, anims.find((a) => a.name === n)!.frames[i]); r.blit(f, (k % 6) * FRAME_W, Math.floor(k / 6) * FRAME_H); });
  writeFileSync(`${out}/${id}.png`, png(r, 2));
}
const s = renderSheet(FIGHTERS.player1.appearance, "player1"); console.log("frames", s.frames, s.raster.w, s.raster.h, `${Math.round(performance.now() - t)}ms`);
