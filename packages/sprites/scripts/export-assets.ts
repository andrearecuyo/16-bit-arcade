// pnpm assets : writes every fighter's finished artwork to apps/web/public/assets/characters/<id>/ with a manifest.
// One process per few fighters. Run it after changing art, costumes or timing; a test fails when the files are out of date.
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ARCHETYPES, FIGHTERS, type Archetype } from "@p1/shared";
import { COLS, FRAME_H, FRAME_W, ORIGIN_X, ORIGIN_Y, Raster, artKey, renderFace, renderFrame, renderPortrait, renderSheet, rgb } from "../src/index.ts";
import { png } from "./png.ts";
const ROOT = new URL("../../../apps/web/public/assets/characters/", import.meta.url), GEN = new URL("../../../apps/web/src/lib/stock.gen.ts", import.meta.url), WORKERS = 6;

function glow(r: Raster, cx: number, cy: number, rad: number, [R, G, B]: readonly number[]) { for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const d = Math.hypot(x, y) / rad, px = cx + x, py = cy + y; if (d >= 1 || px < 0 || py < 0 || px >= r.w || py >= r.h) continue; const a = Math.floor((1 - d) * 5 + ((x + y) & 1) * 0.5) * 34; if (!a) continue; r.data.set([R, G, B, a], (py * r.w + px) * 4); } }
function one(id: Archetype) {
  const f = FIGHTERS[id], dir = new URL(`${id}/`, ROOT), save = (n: string, r: Raster, k = 1) => writeFileSync(new URL(n, dir), png(r, k)); mkdirSync(dir, { recursive: true });
  let sheet!: ReturnType<typeof renderSheet>;
  const costumes = f.costumes.map((c) => {
    const s = renderSheet(c.appearance, id); if (c.id === "original") sheet = s;
    save(`sheet-${c.id}.png`, s.raster); save(`portrait-${c.id}.png`, renderPortrait(c.appearance, id, 48)); save(`hud-${c.id}.png`, renderPortrait(c.appearance, id, 36)); save(`face-${c.id}.png`, renderFace(c.appearance, id, 48));
    const art = new Raster(FRAME_W, FRAME_H); glow(art, ORIGIN_X + 4, ORIGIN_Y - 48, 62, rgb(c.appearance.energy)); art.blit(renderFrame(c.appearance, id, "win", 3), 0, 0); save(`select-${c.id}.png`, art, 2);
    return { id: c.id, name: c.name, sheet: `sheet-${c.id}.png`, portrait: `portrait-${c.id}.png`, hud: `hud-${c.id}.png`, face: `face-${c.id}.png`, select: `select-${c.id}.png` };
  });
  // Concept: front view, stance, special and ultimate of the original, then the other two costumes, with the palette below.
  const shots = [["original", "front", 0], ["original", "idle", 0], ["original", "sp", 4], ["original", "ult", 4], ["elite", "idle", 0], ["legendary", "idle", 0]] as const, concept = new Raster(FRAME_W * 3, FRAME_H * 2 + 18);
  for (let i = 0; i < concept.data.length; i += 4) concept.data.set([54, 40, 74, 255], i);
  shots.forEach(([c, a, n], i) => { const look = f.costumes.find((k) => k.id === c)!.appearance; concept.blit(renderFrame(look, id, a, n), (i % 3) * FRAME_W, Math.floor(i / 3) * FRAME_H); });
  Object.values(f.appearance.colors).concat(f.appearance.skin, f.appearance.hair.color, f.appearance.energy).forEach((h, i) => { for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) concept.set(10 + i * 24 + x, FRAME_H * 2 + 3 + y, rgb(h)); });
  save("concept.png", concept, 2);
  const ms = (t: number) => Math.round((t * 1000) / 60);
  writeFileSync(new URL("manifest.json", dir), JSON.stringify({
    id, name: f.name, title: f.title, artKey: artKey(id), concept: "concept.png", costumes,
    frame: { width: FRAME_W, height: FRAME_H, columns: COLS, originX: ORIGIN_X, originY: ORIGIN_Y }, frames: sheet.frames,
    animations: Object.fromEntries(sheet.layout.map((a) => { const m = f.moves[a.name as "sp"]; return [a.name, { start: a.start, count: a.count, mode: a.mode, ...(m ? { startupMs: ms(m.startup), activeMs: ms(m.active), recoveryMs: ms(m.recovery), split: a.split } : { frameMs: ms(a.every) }) }]; })),
    names: { fwd: "walk forward", back: "walk back", lp: "light punch", hp: "heavy punch", lk: "light kick", hk: "heavy kick", clp: "crouching light punch", chp: "uppercut", clk: "crouching light kick", chk: "sweep", jp: "jumping punch", jk: "jumping kick", sp: f.special.name, ult: f.ultimate.name, hit: "hit reaction", chit: "crouching hit reaction", air: "knocked into the air", down: "knockdown", getup: "getting up", win: "victory", ko: "defeat", front: "turnaround, front view" },
  }, null, 1) + "\n");
}
if (process.env.PART) { for (const id of process.env.PART.split(",")) one(id as Archetype); }
else {
  const want = process.argv.slice(2) as Archetype[], ids = want.length ? want : [...ARCHETYPES];
  await Promise.all(Array.from({ length: WORKERS }, (_, i) => ids.filter((_x, n) => n % WORKERS === i)).filter((l) => l.length).map((l) => new Promise<void>((ok, no) => fork(fileURLToPath(import.meta.url), [], { env: { ...process.env, PART: l.join(",") } }).on("exit", (c) => (c ? no(new Error("export failed")) : ok())))));
  const h = createHash("sha256"); for (const id of ARCHETYPES) for (const c of FIGHTERS[id].costumes) for (const k of ["sheet", "face", "portrait"]) h.update(readFileSync(new URL(`${id}/${k}-${c.id}.png`, ROOT)));
  writeFileSync(GEN, `// GENERATED by \`pnpm assets\`. Changes whenever the artwork does, so browsers never mix old and new files.\nexport const ART_VERSION = "${h.digest("hex").slice(0, 10)}";\n`);
  console.log("wrote", ids.length, "fighters");
}
