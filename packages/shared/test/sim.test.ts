import { describe, expect, it } from "vitest";
import { ACTS, ARCHETYPES, Cpu, FIGHTERS, IN, INTRO_TICKS, InputQueue, Predictor, STAGE_W, WALL, cloneFight, createFight, packFight, sanitizeLoadout, stepFight, unpackFight, type FightEvent, type FightState, type Archetype } from "../src/index.ts";

const ready = (a: Archetype = "player1", b: Archetype = "player1", gap = 50) => {
  const s = createFight(a, b);
  for (let i = 0; i < INTRO_TICKS; i++) stepFight(s, [0, 0]);
  s.p[0].x = 300; s.p[1].x = 300 + gap;
  return s;
};
const run = (s: FightState, n: number, a = 0, b = 0) => { const ev: FightEvent[] = []; for (let i = 0; i < n; i++) stepFight(s, [a, b], ev); return ev; };
const tap = (s: FightState, bits: number, after = 40, opp = 0, down = 2) => [...run(s, down, bits, opp), ...run(s, after, bits & IN.DOWN, opp)];
const has = (ev: FightEvent[], t: string) => ev.some((e) => e.type === t);

describe("movement", () => {
  it("ignores input until the round starts", () => { const s = createFight("player1", "shadow"); const x = s.p[0].x; run(s, 50, IN.RIGHT); expect(s.p[0].x).toBe(x); });
  it("walks, stops at walls and never exceeds walk speed", () => {
    const s = ready("shadow"); let last = s.p[0].x;
    for (let i = 0; i < 400; i++) { stepFight(s, [IN.LEFT, 0]); expect(Math.abs(s.p[0].x - last)).toBeLessThanOrEqual(FIGHTERS.shadow.walk + 0.01); last = s.p[0].x; }
    expect(s.p[0].x).toBe(WALL);
  });
  it("jumps and lands", () => { const s = ready(); run(s, 3, IN.UP); let top = 0; for (let i = 0; i < 60; i++) { run(s, 1); top = Math.max(top, s.p[0].y); } expect(top).toBeGreaterThan(70); expect(s.p[0].y).toBe(0); });
  it("fighters cannot walk through each other, even in the corner", () => {
    const s = ready(); s.p[1].x = STAGE_W - WALL; s.p[0].x = s.p[1].x - 80; run(s, 200, IN.RIGHT, IN.RIGHT);
    expect(s.p[1].x - s.p[0].x).toBeGreaterThanOrEqual(33.9);
  });
});
describe("combat", () => {
  it("each ground attack hits once, for damage", () => {
    for (const b of [IN.LP, IN.HP, IN.LK, IN.HK, IN.DOWN | IN.LP, IN.DOWN | IN.HP, IN.DOWN | IN.LK, IN.DOWN | IN.HK]) {
      const s = ready(); const ev = tap(s, b);
      expect(ev.filter((e) => e.type === "hit" || e.type === "heavy").length, `bits ${b}`).toBe(1);
      expect(s.p[1].hp).toBeLessThan(120);
    }
  });
  it("misses out of range", () => { const s = ready("player1", "player1", 150); tap(s, IN.HP); expect(s.p[1].hp).toBe(120); });
  it("stand block stops mids, loses to lows; crouch block stops lows, loses to jump-ins", () => {
    let s = ready(); run(s, 12, 0, IN.BLOCK); tap(s, IN.HP, 30, IN.BLOCK); expect(s.p[1].hp).toBe(120);
    s = ready(); run(s, 12, 0, IN.BLOCK); tap(s, IN.DOWN | IN.LK, 30, IN.BLOCK); expect(s.p[1].hp).toBeLessThan(120);
    s = ready(); run(s, 12, 0, IN.BLOCK | IN.DOWN); tap(s, IN.DOWN | IN.LK, 30, IN.BLOCK | IN.DOWN); expect(s.p[1].hp).toBe(120);
    const jumpIn = (g: number) => { const j = ready("player1", "player1", 90); run(j, 12, 0, g); run(j, 2, IN.UP | IN.RIGHT, g); run(j, 20, 0, g); run(j, 2, IN.HK, g); run(j, 30, 0, g); return j.p[1].hp; };
    expect(jumpIn(IN.BLOCK)).toBe(120); expect(jumpIn(IN.BLOCK | IN.DOWN)).toBeLessThan(120);
  });
  it("just guard rewards late blocks", () => { const s = ready(); run(s, 7, IN.HP); expect(has(run(s, 6, 0, IN.BLOCK), "just")).toBe(true); expect(s.p[1].en).toBeGreaterThan(9); });
  it("chains light, light, heavy into a combo", () => {
    const s = ready(); const ev = [...tap(s, IN.LP, 6), ...tap(s, IN.LK, 8), ...tap(s, IN.HP, 20)];
    expect(Math.max(...ev.map((e) => (["hit", "heavy"].includes(e.type) ? e.n : 0)))).toBe(3);
  });
  it("hitting an attack in startup is a counter", () => { const s = ready(); run(s, 1, 0, IN.HK); expect(has(tap(s, IN.LP), "counter")).toBe(true); });
  it("sweep knocks down and the victim gets up", () => { const s = ready(); tap(s, IN.DOWN | IN.HK, 24); const seen = new Set<string>(); for (let i = 0; i < 90; i++) { run(s, 1); seen.add(s.p[1].act); } expect([...seen]).toEqual(expect.arrayContaining(["down", "getup", "idle"])); });
  it("enough stun causes dizzy", () => { const s = ready(); s.p[1].stun = 95; expect(has(tap(s, IN.HP, 60), "dizzy")).toBe(true); expect(s.p[1].act).toBe("dizzy"); });
  it("no infinite: any combo ends with a knockdown", () => {
    const s = ready("shadow"); s.p[1].x = STAGE_W - WALL; s.p[0].x = s.p[1].x - 40; s.p[1].hp = 1e6; let max = 0;
    for (let i = 0; i < 900; i++) { stepFight(s, [i % 4 < 2 ? IN.LP : IN.LK, 0]); max = Math.max(max, s.p[1].combo); }
    expect(max).toBeLessThanOrEqual(9);
  });
});
describe("specials", () => {
  it("need energy", () => { const s = ready(); s.p[0].en = 40; tap(s, IN.SPECIAL); expect(s.p[0].aid).toBe(0); });
  for (const k of ARCHETYPES) it(`${k} special connects and costs energy`, () => {
    const s = ready(k, "player1", k === "phoenix" ? 40 : k === "titan" ? 120 : 150); s.p[0].en = 100;
    const ev = tap(s, IN.SPECIAL, 90); expect(s.p[1].hp).toBeLessThan(120); expect(s.p[0].en).toBeLessThan(80);
    expect(has(ev, { player1: "explode", shadow: "appear", titan: "quake", phoenix: "rise" }[k])).toBe(true);
  });
  it("opposing novas cancel out", () => { const s = ready("player1", "player1", 260); s.p[0].en = s.p[1].en = 100; expect(has(run(s, 60, IN.SPECIAL, IN.SPECIAL), "clash")).toBe(true); expect(s.p[1].hp).toBe(120); });
});
describe("rounds", () => {
  it("time out gives the round to the healthier player", () => { const s = ready(); s.clock = 3; s.p[1].hp = 50; run(s, 5); expect(s.p[0].wins).toBe(1); });
  it("draws replay the round and the match always ends", () => { const s = ready(); for (let i = 0; i < 8000 && s.phase !== "over"; i++) { if (s.phase === "fight") s.clock = 1; run(s, 1); } expect(s.phase).toBe("over"); expect(s.winner).toBe(-1); });
  it("CPU matches finish for every pairing", () => {
    for (const a of ARCHETYPES) for (const b of ARCHETYPES) {
      const s = createFight(a, b), c0 = new Cpu(0, "hard", 3), c1 = new Cpu(1, "normal", 9); let n = 0;
      while (s.phase !== "over" && n++ < 60 * 520) { stepFight(s, [c0.next(s), c1.next(s)]); for (const f of s.p) { if (!(f.x >= WALL && f.x <= STAGE_W - WALL && f.hp >= 0 && f.en <= 100 && ACTS.includes(f.act))) throw new Error("bad state " + JSON.stringify(f)); } }
      expect(s.phase, `${a} v ${b}`).toBe("over");
    }
  });
});
describe("netcode", () => {
  it("is deterministic and survives packing", () => {
    const a = createFight("titan", "phoenix"), c0 = new Cpu(0, "hard", 5), c1 = new Cpu(1, "hard", 6); let b = cloneFight(a);
    for (let i = 0; i < 3000; i++) { const inp: [number, number] = [c0.next(a), c1.next(a)]; stepFight(a, inp); stepFight(b, inp); if (i % 7 === 0) b = unpackFight(packFight(b)); }
    expect(b).toEqual(a);
  });
  it("queue rejects junk, ignores duplicates, limits speed", () => {
    const q = new InputQueue();
    for (const bad of [null, {}, { s: 1, b: [] }, { s: 1, b: [4096] }, { s: 1.5, b: [1] }, { s: 1, b: Array(99).fill(1) }, { s: 1e9, b: [1] }, { s: 1, b: ["x"] }]) expect(q.push(bad)).toBe(false);
    q.push({ s: 3, b: [1, 1, 1] }); q.push({ s: 3, b: [1, 1, 1] }); expect(q.depth).toBe(3); q.push({ s: 5, b: [1, 2, 2] }); expect(q.depth).toBe(5);
    q.take(); expect(q.seq).toBe(1);
    q.push({ s: 100, b: [2] }); expect(q.depth).toBe(5); for (let i = 0; i < 5; i++) q.take(); expect(q.seq).toBe(100);
  });
  it("prediction converges on the server over a laggy link", () => {
    const srv = createFight("player1", "shadow"), qs = [new InputQueue(), new InputQueue()], cl = [new Predictor(0), new Predictor(1)];
    const cpu = [new Cpu(0, "hard", 11), new Cpu(1, "hard", 12)], up: any[] = [], down: any[] = [], LAG = 5;
    for (let t = 0; t < 4000; t++) {
      for (const i of [0, 1] as const) { const b = cl[i].now ? cpu[i].next(cl[i].now!) : 0; up.push({ t: t + LAG, i, m: { s: cl[i].local(b), b: [b] } }); }
      while (up[0]?.t <= t) { const m = up.shift(); qs[m.i].push(m.m); }
      const inp: [number, number] = [qs[0].take(), qs[1].take()]; stepFight(srv, inp);
      if (t % 2 === 0) down.push({ t: t + LAG, m: { s: packFight(srv), a: [qs[0].seq, qs[1].seq], h: [qs[0].held, qs[1].held], q: [0, 0], e: [] } });
      while (down[0]?.t <= t) { const m = down.shift().m; cl[0].receive(m); cl[1].receive(m); expect(cl[0].auth).toEqual(cl[1].auth); }
    }
    expect(cl[0].unconfirmed).toBeLessThan(14); expect(cl[0].rollbacks).toBeGreaterThan(0); expect(srv.p[0].hp + srv.p[1].hp).toBeLessThan(226);
  });
  it("loadouts cannot carry stats or foreign urls", () => {
    const l = sanitizeLoadout({ archetype: "titan", hp: 9999, name: "<b>x</b>", appearance: { skin: "red", top: "nope" }, sheetUrl: "https://evil.example/x.png", portrait: "javascript:1" }, "https://ok.example/");
    expect(l).not.toHaveProperty("hp"); expect(l.sheetUrl).toBe(""); expect(l.portrait).toBe(""); expect(l.name).not.toContain("<"); expect(l.appearance.skin).toBe(FIGHTERS.titan.appearance.skin);
  });
});
