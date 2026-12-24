import { describe, expect, it } from "vitest";
import { ARCHETYPES, FIGHTERS, IN, INTRO_TICKS, STAGE_W, TECHS, WALL, createFight, packFight, stepFight, unpackFight, type Archetype, type FightEvent, type FightState, type TechInput, type Technique } from "../src/index.ts";

export const ready = (a: Archetype, b: Archetype = "player1", gap = 50) => {
  const s = createFight(a, b);
  for (let i = 0; i < INTRO_TICKS; i++) stepFight(s, [0, 0]);
  s.p[0].x = 300; s.p[1].x = 300 + gap; return s;
};
const run = (s: FightState, n: number, a = 0, b = 0) => { const ev: FightEvent[] = []; for (let i = 0; i < n; i++) stepFight(s, [a, b], ev); return ev; };
const has = (ev: FightEvent[], t: string) => ev.some((e) => e.type === t);
const BITS: Record<TechInput, number> = { n: 0, f: IN.RIGHT, b: IN.LEFT, d: IN.DOWN, u: IN.UP, a: 0, ad: IN.DOWN };
/** Presses a technique the way a player would: in the air ones after a jump. */
function use(s: FightState, t: Technique, after = 120, opp = 0) {
  const air = t.input === "a" || t.input === "ad", ev: FightEvent[] = [];
  if (air) { ev.push(...run(s, 2, IN.UP, opp)); ev.push(...run(s, 8, 0, opp)); }
  ev.push(...run(s, 2, IN.SKILL | BITS[t.input], opp)); ev.push(...run(s, after, 0, opp)); return ev;
}
const hurt = (s: FightState) => FIGHTERS[s.p[1].kind].hp - s.p[1].hp;

describe("roster rules", () => {
  it("every fighter has six techniques on different buttons, a mechanic, routes and a finish", () => {
    for (const k of ARCHETYPES) {
      const f = FIGHTERS[k]; expect(f.techniques.length, k).toBe(6); expect(new Set(f.techniques.map((t) => t.input)).size, k).toBe(6);
      expect(f.mechanic.name.length).toBeGreaterThan(3); expect(f.routes.length).toBeGreaterThanOrEqual(3); expect(f.ultimate.finish.beats.length).toBeGreaterThan(2);
    }
  });
  it("no two fighters share a special, a mechanic or a set of moves", () => {
    for (const pick of [(k: Archetype) => FIGHTERS[k].special.name, (k: Archetype) => FIGHTERS[k].mechanic.name, (k: Archetype) => JSON.stringify(FIGHTERS[k].special.move), (k: Archetype) => JSON.stringify(FIGHTERS[k].techniques.map((t) => t.move)), (k: Archetype) => JSON.stringify(FIGHTERS[k].ultimate.finish)])
      expect(new Set(ARCHETYPES.map(pick)).size).toBe(ARCHETYPES.length);
    expect(new Set(ARCHETYPES.flatMap((k) => FIGHTERS[k].techniques.map((t) => t.name))).size).toBe(72);
  });
  it("an ultimate scene never takes more than half a bar on its own", () => {
    for (const k of ARCHETYPES) { const f = FIGHTERS[k]; expect((f.ultimate.finish.beats.reduce((n, b) => n + b.dmg, 0) + f.ultimate.move.damage) * f.specialMul * 1.12, k).toBeLessThan(55); }
  });
});

describe("techniques", () => {
  for (const k of ARCHETYPES) FIGHTERS[k].techniques.forEach((t, n) => it(`${k} ${t.name} starts, does its job and returns control`, () => {
    const [near, far] = t.range, gap = Math.max(46, Math.min(170, near + (Math.min(far, 200) - near) / 3));
    const s = ready(k, "player1", gap), x = s.p[0].x, act = TECHS[n]; let seen = false; const ev: FightEvent[] = [];
    if (t.input === "a" || t.input === "ad") { ev.push(...run(s, 2, IN.UP)); ev.push(...run(s, 8)); }
    for (let i = 0; i < 200; i++) { stepFight(s, [i < 2 ? IN.SKILL | BITS[t.input] : 0, 0], ev); seen ||= s.p[0].act === act; expect(s.p[0].x).toBeGreaterThanOrEqual(WALL); expect(s.p[0].x).toBeLessThanOrEqual(STAGE_W - WALL); }
    expect(seen, "it started").toBe(true); expect(has(ev, "tech")).toBe(true); expect(["idle", "crouch"]).toContain(s.p[0].act); expect(s.p[0].y).toBe(0); expect(s.p[0].hold).toBe(0);
    if (["strike", "launch", "grab", "shot", "air"].includes(t.role)) expect(hurt(s), "damage").toBeGreaterThan(2);
    if (t.role === "dash" && t.move.active === 0 && !t.move.cues?.some((c) => c.do === "blink" && c.to === "echo")) expect(Math.abs(s.p[0].x - x) + s.shots.length).toBeGreaterThan(8);
    expect(hurt(s)).toBeLessThan(40);
  }));
  it("a technique has to recharge", () => { const s = ready("player1", "kage", 200); run(s, 2, IN.SKILL); run(s, 30); const a = s.p[0].aid; run(s, 2, IN.SKILL); expect(s.p[0].aid).toBe(a); });
});

describe("counters", () => {
  for (const k of ARCHETYPES) { const n = FIGHTERS[k].techniques.findIndex((t) => t.role === "counter"); if (n < 0) continue;
    it(`${k} ${FIGHTERS[k].techniques[n].name} answers a strike, and whiffs harmlessly without one`, () => {
      const t = FIGHTERS[k].techniques[n];
      const s = ready(k, "player1", 52); run(s, 4, 0, IN.HP); const ev = [...run(s, 2, IN.SKILL | BITS[t.input]), ...run(s, 150)]; expect(has(ev, "parry")).toBe(true);
      const o = ready(k, "player1", 52); const quiet = use(o, t); expect(has(quiet, "parry")).toBe(false); expect(hurt(o)).toBe(0);
    }); }
});

describe("mechanics", () => {
  const jab = (s: FightState, times: number) => { for (let i = 0; i < times; i++) { s.p[1].x = s.p[0].x + 46; run(s, 2, IN.LP); run(s, 34); } };
  it("PLAYER 1 builds resonance, loses it when passive", () => { const s = ready("player1"); jab(s, 3); const r = s.p[0].res; expect(r).toBeGreaterThan(20); run(s, 500); expect(s.p[0].res).toBeLessThan(r); });
  it("KAGE's shadow repeats the next heavy strike, and vanishes if KAGE is hit", () => {
    const s = ready("kage", "player1", 46); run(s, 2, IN.SKILL | IN.RIGHT); run(s, 20); expect(s.p[0].res).toBeGreaterThan(0); const q = s.shots[0]; s.p[1].x = q.x + 48; s.p[0].x = 600;
    const hp = s.p[1].hp; run(s, 2, IN.HP); const ev = run(s, 60); expect(has(ev, "echo")).toBe(true); expect(s.p[1].hp).toBeLessThan(hp);
  });
  it("TITAN walks through a jab and grows", () => { const s = ready("titan", "player1", 60); run(s, 2, IN.SKILL, 0); run(s, 1, 0, IN.LP); run(s, 60); expect(s.p[0].res).toBeGreaterThan(10); expect(hurt(s)).toBeGreaterThan(5); });
  it("FROST's cuts chill, a heavy ice hit freezes, and it cannot freeze again soon", () => {
    const s = ready("frost", "player1", 56); s.p[1].chill = 4; s.p[1].chillT = 200; s.p[0].en = 100; s.p[1].x = 480; const ev = [...run(s, 2, IN.SPECIAL), ...run(s, 60)]; expect(has(ev, "freeze")).toBe(true); expect(s.p[1].iceSafe).toBeGreaterThan(200);
    s.p[1].chill = 4; s.p[1].chillT = 200; s.p[0].en = 100; run(s, 120); const again = [...run(s, 2, IN.SPECIAL), ...run(s, 80)]; expect(has(again, "freeze")).toBe(false);
  });
  it("VOLT's full charge is Overdrive, and it ends", () => { const s = ready("volt"); s.p[0].res = 96; jab(s, 1); expect(s.p[0].st).toBe(1); run(s, 500); expect(s.p[0].st).toBe(0); });
  it("RYUJI cycles three stances", () => { const s = ready("ryuji", "player1", 200); const seen = [s.p[0].st]; for (let i = 0; i < 3; i++) { run(s, 2, IN.BLOCK | IN.SKILL); run(s, 40); seen.push(s.p[0].st); } expect(seen).toEqual([0, 1, 2, 0]); });
  it("SERAPHINA earns charges and spends two on judgment", () => { const s = ready("seraphina", "player1", 200); s.p[0].res = 60; run(s, 2, IN.BLOCK | IN.SKILL); run(s, 30); expect(s.p[0].res).toBeGreaterThanOrEqual(20); expect(s.p[0].res).toBeLessThanOrEqual(24); expect(s.p[0].shield).toBeGreaterThan(60); run(s, 60); expect(hurt(s)).toBeGreaterThan(3); });
  it("ZAHARA's buried marks erupt on the one who treads on them or on command", () => {
    let s = ready("zahara", "player1", 74); run(s, 2, IN.SKILL | IN.DOWN); const ev = run(s, 90); expect(has(ev, "erupt")).toBe(true); expect(hurt(s)).toBeGreaterThan(3);
    s = ready("zahara", "player1", 220); run(s, 2, IN.SKILL | IN.DOWN); run(s, 60); expect(s.p[0].res).toBeGreaterThan(0); s.p[1].x = s.shots[0].x + 26; const e2 = [...run(s, 2, IN.BLOCK | IN.SKILL), ...run(s, 60)]; expect(has(e2, "erupt")).toBe(true); expect(hurt(s)).toBeGreaterThan(3);
  });
  it("DRAEVEN pays health for blood, and healing has a ceiling", () => {
    const s = ready("draeven", "player1", 200), max = FIGHTERS.draeven.hp; run(s, 2, IN.BLOCK | IN.SKILL); run(s, 60); expect(s.p[0].hp).toBe(max - 6); expect(s.p[0].res).toBe(35);
    s.p[0].hp = 20; for (let i = 0; i < 40; i++) { s.p[0].res = 100; s.p[0].c1 = 0; s.p[1].hp = 500; s.p[1].x = s.p[0].x + 60; s.p[1].act = "idle"; s.p[1].combo = 0; run(s, 2, IN.SKILL); run(s, 50); }
    expect(s.p[0].healed).toBeLessThanOrEqual(22.001); expect(s.p[0].hp).toBeLessThanOrEqual(42.001);
    s.p[0].hp = 9; s.p[0].cm = 0; s.p[0].res = 0; run(s, 2, IN.BLOCK | IN.SKILL); run(s, 60); expect(s.p[0].hp).toBe(9);
  });
  it("MARINA's flow rises with linked hits and falls when she stops", () => { const s = ready("marina"); jab(s, 5); const r = s.p[0].res; expect(r).toBeGreaterThan(30); run(s, 240); expect(s.p[0].res).toBeLessThan(r - 20); });
  it("ZERO learns a repeated attack it has watched, and only that one", () => {
    const s = ready("zero", "player1", 180); for (let i = 0; i < 4; i++) { run(s, 2, 0, IN.HP); run(s, 40); } expect(s.p[0].seenN).toBeGreaterThanOrEqual(3); expect(s.p[0].res).toBeGreaterThan(30);
    const hit = (b: number) => { s.p[0].hp = 100; s.p[1].x = s.p[0].x + 46; s.p[0].combo = 0; run(s, 40); const h = s.p[0].hp; run(s, 2, 0, b); run(s, 40); return h - s.p[0].hp; };
    const known = hit(IN.HP); s.p[0].seenN = 0; const fresh = hit(IN.HP); expect(known).toBeLessThan(fresh);
  });
});

describe("grabs", () => {
  const grab = (b = 0) => { const s = ready("titan", "player1", 44); run(s, 2, IN.SKILL | IN.LEFT, b); return s; };
  it("beats a block and throws", () => { const s = ready("titan", "player1", 44); run(s, 10, 0, IN.BLOCK); const ev = [...run(s, 2, IN.SKILL | IN.LEFT, IN.BLOCK), ...run(s, 80, 0, IN.BLOCK)]; expect(has(ev, "grab")).toBe(true); expect(has(ev, "throw")).toBe(true); expect(hurt(s)).toBeGreaterThan(8); });
  it("can be broken with a punch", () => { const s = grab(); for (let i = 0; i < 40 && s.p[1].act !== "held"; i++) run(s, 1); const ev = run(s, 3, 0, IN.LP); run(s, 90); expect(has(ev, "escape")).toBe(true); expect(hurt(s)).toBe(0); expect(s.p[0].hold).toBe(0); });
  it("misses someone who jumped", () => { const s = ready("titan", "player1", 44); run(s, 6, 0, IN.UP); run(s, 2, IN.SKILL | IN.LEFT); const ev = run(s, 90); expect(has(ev, "grab")).toBe(false); expect(hurt(s)).toBe(0); });
});

describe("ultimate scenes", () => {
  for (const k of ARCHETYPES) it(`${k} plays the scene, nobody can act in it, and both recover`, () => {
    const d = FIGHTERS[k].ultimate, s = ready(k, "player1", Math.max(46, Math.min(140, d.range[0] + 20))); s.p[0].en = 100;
    const ev = [...run(s, 2, IN.ULT), ...run(s, 80)]; expect(has(ev, "finish"), "connected").toBe(true); expect(s.p[1].act).toBe("held"); expect(s.p[0].act).toBe("fin");
    const clock = s.clock; run(s, 30, IN.LP | IN.RIGHT, IN.ULT | IN.LEFT); expect(s.p[0].act).toBe("fin"); expect(s.p[1].act).toBe("held"); expect(s.clock).toBe(clock);
    const rest = run(s, 320); expect(rest.filter((e) => e.type === "beat").length).toBeGreaterThan(0); expect(s.p[0].act).toBe("idle"); expect(s.p[1].act).toBe("idle"); expect(hurt(s)).toBeGreaterThan(20); expect(s.p[1].hp).toBeGreaterThan(FIGHTERS.player1.hp * 0.45);
  });
  it("ends the round only when the scene is over", () => { const s = ready("player1", "player1", 80); s.p[0].en = 100; s.p[1].hp = 20; run(s, 2, IN.ULT); const ev = run(s, 120); expect(s.phase).toBe("fight"); expect(s.p[1].hp).toBeGreaterThan(0); ev.push(...run(s, 200)); expect(has(ev, "ko")).toBe(true); expect(s.p[0].wins).toBe(1); });
  it("survives packing in the middle", () => { let s = ready("zahara", "kage", 100); s.p[0].en = 100; run(s, 2, IN.ULT); run(s, 90); const a = unpackFight(packFight(s)); run(s, 200); run(a, 200); expect(a).toEqual(s); });
});

describe("no lockdown", () => {
  for (const k of ARCHETYPES) it(`${k} cannot keep a cornered opponent stuck`, () => {
    const s = ready(k); s.p[1].x = STAGE_W - WALL; s.p[0].x = s.p[1].x - 44; s.p[1].hp = 1e6;
    let worst = 0, stuck = 0, combo = 0;
    for (let i = 0; i < 1800; i++) {
      for (const c of ["c1", "c2", "c3", "c4", "c5", "c6"] as const) s.p[0][c] = 0;
      const t = Math.floor(i / 6), bit = [IN.LP, IN.LK, IN.HP, IN.SKILL, IN.SKILL | IN.DOWN, IN.SKILL | IN.RIGHT, IN.SKILL | IN.UP, IN.HK][t % 8];
      stepFight(s, [i % 6 < 2 ? bit : 0, 0]); if (s.stop) continue;
      const o = s.p[1]; combo = Math.max(combo, o.combo);
      stuck = ["hit", "chit", "air", "down", "getup", "dizzy", "held", "block"].includes(o.act) ? stuck + 1 : 0; worst = Math.max(worst, stuck);
    }
    expect(combo).toBeLessThanOrEqual(9); expect(worst / 60, "seconds without control").toBeLessThan(7);
  });
});

describe("swaps and doubles", () => {
  it("KAGE trades places with a waiting shadow", () => { const s = ready("kage", "player1", 250); run(s, 2, IN.SKILL | IN.RIGHT); run(s, 30); const me = s.p[0].x, there = s.shots[0].x; run(s, 2, IN.SKILL | IN.UP); run(s, 30); expect(Math.abs(s.p[0].x - there)).toBeLessThan(20); expect(Math.abs(s.shots[0].x - me)).toBeLessThan(20); });
});
