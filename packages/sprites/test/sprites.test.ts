import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCESSORIES, ACTS, ARCHETYPES, BOOTS, BUILDS, FACES, FIGHTERS, GLOVES, HAIR_STYLES, JACKETS, PANTS, STANCES, TOPS, VICTORIES } from "@p1/shared";
import { FRAME_H, FRAME_W, LAYERS, Raster, artKey, boxesSource, buildAnims, drawFighter, frameAt, layoutOf, pixelPortrait, readReference, renderFrame, renderSheet, toHex, rgb } from "../src/index.ts";
const count = (r: Raster) => { let n = 0; for (let i = 3; i < r.data.length; i += 4) if (r.data[i]) n++; return n; };
const base = FIGHTERS.player1.appearance;
const near = (a: string | undefined, b: string, d = 30) => { expect(a).toBeTruthy(); const x = rgb(a!), y = rgb(b); expect(Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), `${a} vs ${b}`).toBeLessThan(d); };

describe("sheets", () => {
  it("every state has frames, and all fighters share one layout", () => {
    const ref = layoutOf(buildAnims(base, "player1"));
    for (const act of ACTS) expect(ref.some((a) => a.name === act), act).toBe(true);
    for (const k of ARCHETYPES) for (const stance of STANCES) for (const victory of VICTORIES) expect(layoutOf(buildAnims({ ...FIGHTERS[k].appearance, stance, victory }, k)).map((a) => [a.name, a.start, a.count])).toEqual(ref.map((a) => [a.name, a.start, a.count]));
  });
  it("animation frames are different drawings, not copies", () => {
    for (const a of buildAnims(base, "player1").filter((x) => x.mode === "attack")) { const u = new Set(a.frames.map((p) => { const r = new Raster(FRAME_W, FRAME_H); drawFighter(r, base, p); return Buffer.from(r.data).toString("base64"); })); expect(u.size, a.name).toBeGreaterThanOrEqual(7); }
  });
  it("every option draws, and changes the picture", () => {
    const f = (o: object) => Buffer.from(renderFrame({ ...base, ...o }, "player1", "idle").data).toString("base64");
    const lists: [string, readonly string[]][] = [["face", FACES], ["top", TOPS], ["pants", PANTS], ["jacket", JACKETS], ["gloves", GLOVES], ["boots", BOOTS], ["accessory", ACCESSORIES], ["build", BUILDS]];
    for (const [k, l] of lists) expect(new Set(l.map((v) => f({ jacket: "none", [k]: v }))).size, k).toBe(l.length);
    expect(new Set(HAIR_STYLES.map((style) => f({ accessory: "none", hair: { ...base.hair, style } }))).size).toBe(HAIR_STYLES.length);
  });
  it("layers can be exported on their own", () => { for (const l of LAYERS) expect(count(renderSheet(base, "player1", new Set([l])).raster), l).toBeGreaterThan(1000); }, 20000);
  it("a costume recolours the painted cloth and keeps the figure", () => {
    const px = (o: object) => { const r = renderFrame({ ...base, ...o }, "player1", "idle"); let blue = 0; for (let i = 0; i < r.data.length; i += 4) if (r.data[i + 3] && r.data[i + 2] > r.data[i] + 40) blue++; return [count(r), blue]; };
    const [n, b0] = px({}), [m, b1] = px({ colors: { ...base.colors, pants: "#2050e0" } }); expect(Math.abs(m - n)).toBeLessThan(120); expect(b0).toBeLessThan(20); expect(b1).toBeGreaterThan(500);
  });
  it("frame lookup stays inside its animation", () => { for (const k of ARCHETYPES) { const l = layoutOf(buildAnims(FIGHTERS[k].appearance, k)); for (const act of ACTS) { const a = l.find((x) => x.name === act)!; for (let f = 0; f < 200; f++) { const i = frameAt(l, act, f, k); expect(i >= a.start && i < a.start + a.count).toBe(true); } } } });
});
describe("reference reading", () => {
  const paint = (bg: string) => { const w = 200, h = 400, r = new Raster(w, h); const box = (x: number, y: number, W: number, H: number, c: string) => { for (let j = y; j < y + H; j++) for (let i = x; i < x + W; i++) r.set(i, j, rgb(c)); }; box(0, 0, w, h, bg); box(80, 20, 40, 30, "#d8c030"); box(82, 42, 36, 40, "#e0a880"); box(60, 90, 80, 110, "#2050c0"); box(65, 200, 70, 140, "#303030"); box(60, 345, 80, 35, "#803010"); return { data: r.data, width: w, height: h }; };
  it("measures the colours of a full-body picture", () => { const r = readReference(paint("#f0f0f0")); expect(r.framing).toBe("full"); near(r.patch.skin, "#e0a880"); near(r.patch.hair?.color, "#d8c030"); near(r.patch.colors.top, "#2050c0"); near(r.patch.colors.pants, "#303030"); near(r.patch.colors.boots, "#803010"); });
  it("makes a limited-palette portrait", () => { const p = paint("#f0f0f0"), r = pixelPortrait(p, readReference(p).crop), c = new Set<string>(); for (let i = 0; i < r.data.length; i += 4) if (r.data[i + 3]) c.add(toHex([r.data[i], r.data[i + 1], r.data[i + 2]])); expect(count(r)).toBeGreaterThan(200); expect(c.size).toBeLessThanOrEqual(20); });
  it("survives blank and tiny pictures", () => { for (const s of [1, 8, 60]) { const p = { data: new Uint8ClampedArray(s * s * 4).fill(255), width: s, height: s }; expect(() => pixelPortrait(p, readReference(p).crop)).not.toThrow(); } });
});

describe("generated files", () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
  it("hit areas match the drawings (pnpm fit-boxes)", () => { expect(boxesSource() === read("../../shared/src/boxes.ts").replaceAll("\r\n", "\n")).toBe(true); }, 90000);
  it.each([...ARCHETYPES])("%s has current artwork files (pnpm assets)", (id) => { const m = JSON.parse(read(`../../../apps/web/public/assets/characters/${id}/manifest.json`)); expect(m.artKey).toBe(artKey(id)); expect(m.costumes.map((c: { id: string }) => c.id)).toEqual(["original", "elite", "legendary"]); for (const c of m.costumes) for (const k of ["sheet", "portrait", "face", "select", "hud"]) expect(existsSync(new URL(`../../../apps/web/public/assets/characters/${id}/${c[k]}`, import.meta.url)), c[k]).toBe(true); }, 30000);
});
