import { ACTS, ARCHETYPES, FIGHTERS, TECHS, type Appearance, type Archetype, type MoveId } from "@p1/shared";
import { FRAME_H, FRAME_W, ORIGIN_X, ORIGIN_Y, drawFighter } from "./body.ts";
import { buildAnims, type Pose } from "./poses.ts";
import { Raster } from "./raster.ts";

type B = [x: number, y: number, w: number, h: number];
/** Wings, capes, helmets and weapons do not make anyone easier to hit, whatever costume they wear. */
const bare = (kind: Archetype): Appearance => ({ ...FIGHTERS[kind].appearance, helm: "none", back: "none", weapon: "none", accessory: "none" });
/** Attacks made with the weapon hand. */
const SWUNG = new Set<string>(["hp", "chp", "jp", "sp", "ult", "mech", ...TECHS]);
const armed = (kind: Archetype, act: string): Appearance => { const w = FIGHTERS[kind].appearance.weapon; return { ...bare(kind), weapon: SWUNG.has(act) || w === "blades" || (w === "cannon" && act === "lp") ? w : "none" }; };
/** Attacks whose limb rises above the head: their box is the raised arm instead of the reach in front. */
const RISING = new Set(["chp"]);

/** Rows of a drawing measured from the floor up; columns from the fighter's centre, facing right. */
function grid(look: Appearance, p: Pose) {
  const r = new Raster(FRAME_W, FRAME_H); drawFighter(r, look, p);
  return (x: number, y: number) => { const c = x + ORIGIN_X, l = ORIGIN_Y - y; return c >= 0 && l >= 0 && c < FRAME_W && l < FRAME_H && r.data[(l * FRAME_W + c) * 4 + 3] > 0; };
}
type Grid = ReturnType<typeof grid>;
const X0 = -ORIGIN_X, X1 = FRAME_W - ORIGIN_X, TOP = ORIGIN_Y;
/** The solid part of a band: columns filled for at least `fill` of its height. Arms, loose hair and scarves are thinner and drop out. */
function band(g: Grid, y0: number, y1: number, fill: number, keep: number, gap = 3): B | null {
  const cols: number[] = []; for (let x = X0; x < X1; x++) { let n = 0; for (let y = y0; y < y1; y++) if (g(x, y)) n++; if (n >= (y1 - y0) * fill) cols.push(x); }
  if (!cols.length) return null;
  // longest run, so a separate limb cannot stretch the box. Legs pass a wide gap: both feet count
  let best = [cols[0], cols[0]], cur = [cols[0], cols[0]]; for (const x of cols.slice(1)) { if (x - cur[1] <= gap) cur[1] = x; else cur = [x, x]; if (cur[1] - cur[0] > best[1] - best[0]) best = [...cur]; }
  const mid = (best[0] + best[1]) / 2, half = Math.min(keep, best[1] - best[0] + 1) / 2;
  return [Math.round(mid - half), y0, Math.round(half * 2), y1 - y0];
}
/** Head, body and legs of one drawing. */
function body(g: Grid, heavy: boolean): B[] {
  const wide = (y: number) => { let run = 0, best = 0; for (let x = X0; x < X1; x++) { run = g(x, y) ? run + 1 : 0; best = Math.max(best, run); } return best; };
  let low = 0; while (low < TOP && wide(low) < 5) low++;
  let top = TOP; while (top > low && wide(top) < 13) top--; top++;
  const h = top - low, legs = low + Math.round(h * 0.42), neck = top - Math.min(22, Math.round(h * 0.26)), k = heavy ? 8 : 0;
  return [band(g, neck, top, 0.5, 26 + k), band(g, legs, neck, 0.55, 36 + k), band(g, low, legs, 0.35, 56 + k, 99)].filter((b): b is B => !!b);
}
/** Which part of a drawing hits, for moves that are not a punch or kick straight ahead. */
function zoneOf(kind: Archetype, act: string) {
  const x = FIGHTERS[kind].techniques[TECHS.indexOf(act as "t1")]; if (x) return x.zone;
  const pose = act === "sp" ? FIGHTERS[kind].special.pose : act === "ult" ? FIGHTERS[kind].ultimate.pose : "";
  return RISING.has(act) || pose === "rise" || pose === "upper" ? "up" : "reach";
}
const columns = (g: Grid, y0: number, y1: number) => { const xs: number[] = []; for (let x = X0; x < X1; x++) for (let y = y0; y < y1; y++) if (g(x, y)) { xs.push(x); break; } return xs; };
/** The striking limb of one drawing: from the body out to its tip. */
function strike(g: Grid, act: string, kind: Archetype): B {
  const zone = zoneOf(kind, act);
  // A spin reaches on both sides; a dive strikes from underneath.
  if (zone === "around") { const xs = columns(g, 10, 80); return [-22, 4, Math.max(...xs) + 24, 68]; }
  if (zone === "down") { const xs = columns(g, -6, 34); return [-6, -4, Math.max(20, Math.max(0, ...xs) + 10), 44]; }
  if (zone === "up") {
    let top = TOP; const row = (y: number) => { const r: number[] = []; for (let x = -10; x < X1; x++) if (g(x, y)) r.push(x); return r; }; while (!row(top).length) top--;
    let reach = 0; for (let y = 46; y <= top; y++) reach = Math.max(reach, ...row(y)); return [-4, 46, reach + 6, top - 44];
  }
  let tip = X1 - 1; const col = (x: number) => { const r: number[] = []; for (let y = 0; y < TOP; y++) if (g(x, y)) r.push(y); return r; }; while (!col(tip).length) tip--;
  // Follow the hand or foot back from its tip.
  let lo = Math.min(...col(tip)), hi = Math.max(...col(tip)); for (let x = tip - 1; x > tip - 10; x--) for (const y of col(x)) if (y >= lo - 2 && y <= hi + 2) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  // A blade is thin: give it the height of the swing.
  if (hi - lo < 9) { lo -= 3; hi += 3; }
  // Two pixels of grace all round. Air attacks come down at an angle, so they get a little more.
  const m = act === "jp" || act === "jk" ? 6 : 2; lo = Math.max(0, lo - m); return [6, lo, tip + 2 - 6, hi + m - lo + 1];
}

export function boxesSource(): string {
  const out: string[] = [];
  for (const kind of ARCHETYPES) {
    const anims = buildAnims(FIGHTERS[kind].appearance, kind), rows: string[] = [];
    for (const act of ACTS) {
      const a = anims.find((x) => x.name === act)!, g = a.frames.map((p) => grid(bare(kind), p)), t = { mode: a.mode, every: a.every, count: a.frames.length, ...(a.split ? { split: a.split } : {}) };
      const solid = !["down", "getup", "held", "fin", "ko", "win", "lose"].includes(act), hits = a.mode === "attack" && a.split && FIGHTERS[kind].moves[act as MoveId].active ? a.frames.slice(a.split[0], a.split[0] + a.split[1]).map((p) => strike(grid(armed(kind, act), p), act, kind)) : [];
      rows.push(`    ${act}: { t: ${JSON.stringify(t)}, body: ${JSON.stringify(solid ? g.map((q) => body(q, FIGHTERS[kind].appearance.build === "heavy")) : [])}, hit: ${JSON.stringify(hits)} },`);
    }
    out.push(`  ${kind}: {\n${rows.join("\n")}\n  },`);
  }
  return `// GENERATED by packages/sprites/scripts/fit-boxes.ts from the drawings. Do not edit by hand.\nimport type { Archetype } from "./roster.ts";\nimport type { Timing } from "./frames.ts";\n\n/** [x in front of the centre, y above the floor, width, height] */\nexport type FitBox = [number, number, number, number];\nexport interface Fit { t: Timing; /** per drawing: head, body, legs */ body: FitBox[][]; /** per active drawing: the striking limb */ hit: FitBox[] }\nexport const BOXES: Record<Archetype, Record<string, Fit>> = {\n${out.join("\n")}\n};\n`;
}
