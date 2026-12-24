import { describe, expect, it } from "vitest";
import { ACTS, ARCHETYPES, Cpu, FIGHTERS, IN, INTRO_TICKS, InputQueue, Predictor, STAGE_W, UNLOCKS, WALL, cloneFight, costumeUnlocked, fighterUnlocked, levelOf, ratingChange, xpFor, createFight, packFight, sanitizeLoadout, stepFight, unpackFight, type FightEvent, type FightState, type Archetype } from "../src/index.ts";

const ready = (a: Archetype = "player1", b: Archetype = "player1", gap = 50) => {
  const s = createFight(a, b);
  for (let i = 0; i < INTRO_TICKS; i++) stepFight(s, [0, 0]);
  s.p[0].x = 300; s.p[1].x = 300 + gap;
  return s;
};
const HP = FIGHTERS.player1.hp;
const run = (s: FightState, n: number, a = 0, b = 0) => { const ev: FightEvent[] = []; for (let i = 0; i < n; i++) stepFight(s, [a, b], ev); return ev; };
const tap = (s: FightState, bits: number, after = 40, opp = 0, down = 2) => [...run(s, down, bits, opp), ...run(s, after, bits & IN.DOWN, opp)];
const has = (ev: FightEvent[], t: string) => ev.some((e) => e.type === t);

describe("movement", () => {
  it("ignores input until the round starts", () => { const s = createFight("player1", "kage"); const x = s.p[0].x; run(s, 50, IN.RIGHT); expect(s.p[0].x).toBe(x); });
  it("walks, stops at walls and never exceeds walk speed", () => {
    const s = ready("kage"); let last = s.p[0].x;
    for (let i = 0; i < 400; i++) { stepFight(s, [IN.LEFT, 0]); expect(Math.abs(s.p[0].x - last)).toBeLessThanOrEqual(FIGHTERS.kage.walk + 0.01); last = s.p[0].x; }
    expect(s.p[0].x).toBe(WALL);
  });
  it("jumps and lands", () => { const s = ready(); run(s, 3, IN.UP); let top = 0; for (let i = 0; i < 60; i++) { run(s, 1); top = Math.max(top, s.p[0].y); } expect(top).toBeGreaterThan(70); expect(s.p[0].y).toBe(0); });
  it("fighters cannot walk through each other, even in the corner", () => {
    const s = ready(); s.p[1].x = STAGE_W - WALL; s.p[0].x = s.p[1].x - 80; run(s, 200, IN.RIGHT, IN.RIGHT);
    expect(s.p[1].x - s.p[0].x).toBeGreaterThanOrEqual(33.9);
  });
});
describe("running", () => {
  it("a double tap forward runs, faster than walking, and stops on release", () => {
    const s = ready("volt", "player1", 260); run(s, 3, IN.RIGHT); run(s, 3); const x = s.p[0].x; run(s, 10, IN.RIGHT); expect(s.p[0].act).toBe("run"); expect(s.p[0].x - x).toBeGreaterThan(FIGHTERS.volt.walk * 10 * 1.4); run(s, 2); expect(s.p[0].act).toBe("idle");
  });
});
describe("old names", () => { it("SHADOW is now KAGE", () => expect(sanitizeLoadout({ archetype: "shadow", name: "X" }, "").archetype).toBe("kage")); });
describe("combat", () => {
  it("each ground attack hits once, for damage", () => {
    for (const b of [IN.LP, IN.HP, IN.LK, IN.HK, IN.DOWN | IN.LP, IN.DOWN | IN.HP, IN.DOWN | IN.LK, IN.DOWN | IN.HK]) {
      const s = ready(); const ev = tap(s, b);
      expect(ev.filter((e) => e.type === "hit" || e.type === "heavy").length, `bits ${b}`).toBe(1);
      expect(s.p[1].hp).toBeLessThan(HP);
    }
  });
  it("misses out of range", () => { const s = ready("player1", "player1", 150); tap(s, IN.HP); expect(s.p[1].hp).toBe(HP); });
  it("stand block stops mids, loses to lows; crouch block stops lows, loses to jump-ins", () => {
    let s = ready(); run(s, 12, 0, IN.BLOCK); tap(s, IN.HP, 30, IN.BLOCK); expect(s.p[1].hp).toBe(HP);
    s = ready(); run(s, 12, 0, IN.BLOCK); tap(s, IN.DOWN | IN.LK, 30, IN.BLOCK); expect(s.p[1].hp).toBeLessThan(HP);
    s = ready(); run(s, 12, 0, IN.BLOCK | IN.DOWN); tap(s, IN.DOWN | IN.LK, 30, IN.BLOCK | IN.DOWN); expect(s.p[1].hp).toBe(HP);
    const jumpIn = (g: number) => { const j = ready("player1", "player1", 110); run(j, 12, 0, g); run(j, 2, IN.UP | IN.RIGHT, g); run(j, 20, 0, g); run(j, 2, IN.HK, g); run(j, 30, 0, g); return j.p[1].hp; };
    expect(jumpIn(IN.BLOCK)).toBe(HP); expect(jumpIn(IN.BLOCK | IN.DOWN)).toBeLessThan(HP);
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
    const s = ready("kage"); s.p[1].x = STAGE_W - WALL; s.p[0].x = s.p[1].x - 40; s.p[1].hp = 1e6; let max = 0;
    for (let i = 0; i < 900; i++) { stepFight(s, [i % 4 < 2 ? IN.LP : IN.LK, 0]); max = Math.max(max, s.p[1].combo); }
    expect(max).toBeLessThanOrEqual(9);
  });
});
describe("specials", () => {
  it("need energy", () => { const s = ready(); s.p[0].en = 40; tap(s, IN.SPECIAL); expect(s.p[0].aid).toBe(0); });
  for (const k of ARCHETYPES) for (const u of ["special", "ultimate"] as const) it(`${k} ${u} connects from its own range and costs energy`, () => {
    const d = FIGHTERS[k][u], [near, far] = d.range, s = ready(k, "player1", Math.max(44, Math.min(140, near + Math.min(20, (far - near) / 2)))); s.p[0].en = 100;
    const before = s.p[1].hp, ev = tap(s, u === "special" ? IN.SPECIAL : IN.ULT, u === "special" ? 160 : 340); expect(s.p[1].hp).toBeLessThan(before - 5); expect(s.p[0].en).toBeLessThan(u === "special" ? 80 : 40);
    expect(has(ev, u === "special" ? "charge" : "ult")).toBe(true); expect(s.p[0].act).toBe("idle");
  });
  for (const k of ARCHETYPES) it(`${k} ultimate can be guarded and never takes a full bar`, () => {
    const d = FIGHTERS[k].ultimate, s = ready(k, "player1", Math.max(44, Math.min(140, d.range[0] + 20))); s.p[0].en = 100; const low = d.move.height === "low" ? IN.DOWN : 0;
    run(s, 2, IN.ULT, IN.BLOCK | low); run(s, 340, 0, IN.BLOCK | low); expect(s.p[1].hp).toBeGreaterThan(HP * 0.75);
    const o = ready(k, "player1", Math.max(44, Math.min(140, d.range[0] + 20))); o.p[0].en = 100; tap(o, IN.ULT, 340); expect(o.p[1].hp).toBeGreaterThan(HP * 0.4);
  });
  it("ultimate needs a full meter", () => { const s = ready(); s.p[0].en = 99; tap(s, IN.ULT); expect(s.p[0].aid).toBe(0); });
  it("DRAEVEN turns a strike back on the attacker", () => { const s = ready("draeven", "player1", 52); run(s, 2, 0, IN.HP); run(s, 4); run(s, 2, IN.SKILL | IN.LEFT); const ev = run(s, 60); expect(has(ev, "parry")).toBe(true); expect(s.p[0].hp).toBeGreaterThan(FIGHTERS.draeven.hp - 6); expect(s.p[1].hp).toBeLessThan(HP); });
  it("ZAHARA's whirlwind pulls the opponent in", () => { const s = ready("zahara", "player1", 90); s.p[0].en = 100; run(s, 2, IN.SPECIAL); let x = s.p[1].x; const first = x; for (let i = 0; i < 90; i++) { run(s, 1); x = Math.min(x, s.p[1].x); } expect(x).toBeLessThan(first); });
  it("opposing novas cancel out", () => { const s = ready("player1", "player1", 260); s.p[0].en = s.p[1].en = 100; expect(has(run(s, 60, IN.SPECIAL, IN.SPECIAL), "clash")).toBe(true); expect(s.p[1].hp).toBe(HP); });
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
    const srv = createFight("player1", "kage"), qs = [new InputQueue(), new InputQueue()], cl = [new Predictor(0), new Predictor(1)];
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

describe("progress", () => {
  it("levels need more each time, and winning pays more than losing", () => { expect(levelOf(0)).toEqual({ level: 1, into: 0, need: 200 }); expect(levelOf(200).level).toBe(2); expect(levelOf(459).level).toBe(2); expect(levelOf(460).level).toBe(3); expect(xpFor("win", 2, "public")).toBeGreaterThan(xpFor("loss", 1, "public")); expect(xpFor("win", 2, "practice")).toBeLessThan(xpFor("win", 2, "private")); });
  it("ratings are zero-sum and reward beating stronger players", () => { expect(ratingChange(1000, 1000, 1)).toBe(16); expect(ratingChange(1000, 1000, 1) + ratingChange(1000, 1000, 0)).toBe(0); expect(ratingChange(1000, 1400, 1)).toBeGreaterThan(ratingChange(1400, 1000, 1)); });
  it("everything is open, and a rule locks until it is met", () => { const p = { xp: 0, unlocked: [] as string[] }; for (const a of ARCHETYPES) expect(fighterUnlocked(a, p)).toBe(true); UNLOCKS.costumes.legendary = { level: 3 }; expect(costumeUnlocked("kage", "legendary", p)).toBe(false); expect(costumeUnlocked("kage", "legendary", { ...p, xp: 460 })).toBe(true); expect(costumeUnlocked("kage", "legendary", { xp: 0, unlocked: ["costume:kage:legendary"] })).toBe(true); delete UNLOCKS.costumes.legendary; });
});
