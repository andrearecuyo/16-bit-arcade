// pnpm --filter @p1/sprites exec tsx scripts/moves.ts <fighter...> : one row per technique, special and ultimate, to judge the drawings by eye.
import { writeFileSync } from "node:fs";
import { FIGHTERS, TECHS, type Archetype } from "@p1/shared";
import { FRAME_H, FRAME_W, Raster, buildAnims, drawFighter } from "../src/index.ts";
import { png } from "./png.ts";
const kinds = process.argv.slice(2) as Archetype[], rows = [...TECHS, "mech", "sp", "ult"] as const;
for (const k of kinds) {
  const anims = buildAnims(FIGHTERS[k].appearance, k), r = new Raster(FRAME_W * 8, FRAME_H * rows.length);
  r.data.fill(60); for (let i = 3; i < r.data.length; i += 4) r.data[i] = 255;
  rows.forEach((name, y) => anims.find((a) => a.name === name)!.frames.forEach((p, x) => { const f = new Raster(FRAME_W, FRAME_H); drawFighter(f, FIGHTERS[k].appearance, p); r.blit(f, x * FRAME_W, y * FRAME_H); }));
  writeFileSync(new URL(`../../../.preview/moves-${k}.png`, import.meta.url), png(r));
}
