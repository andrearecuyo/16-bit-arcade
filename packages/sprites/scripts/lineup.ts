// pnpm --filter @p1/sprites exec tsx scripts/lineup.ts <out.png> [anim:frame] [costume] : the whole roster side by side
import { writeFileSync } from "node:fs";
import { ARCHETYPES, COSTUMES, FIGHTERS } from "@p1/shared";
import { FRAME_H, FRAME_W, Raster, renderFrame, type AnimName } from "../src/index.ts";
import { png } from "./png.ts";
const [out = "lineup.png", what = "idle:0", costume = "original"] = process.argv.slice(2), [a, f = "0"] = what.split(":"), r = new Raster(FRAME_W * 4, FRAME_H * 3);
for (let i = 0; i < r.data.length; i += 4) r.data.set([112, 104, 132, 255], i);
ARCHETYPES.forEach((id, n) => r.blit(renderFrame(FIGHTERS[id].costumes[COSTUMES.indexOf(costume as "original")].appearance, id, a as AnimName, +f), (n % 4) * FRAME_W, Math.floor(n / 4) * FRAME_H));
writeFileSync(out, png(r, 2));
