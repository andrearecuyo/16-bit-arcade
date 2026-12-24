import { IN, SPECIAL_COST, ULT_COST } from "./constants.ts";
import { BOXES } from "./boxes.ts";
import type { Role } from "./abilities.ts";
import { FIGHTERS, type MoveId } from "./fighters.ts";
import type { Archetype } from "./roster.ts";
import { shotOf, techReady, type FightState, type FighterState } from "./sim.ts";
import { pressFor } from "./inputs.ts";

export type CpuLevel = "easy" | "normal" | "hard";
const TUNE = {
  easy: { think: 26, block: 0.18, attack: 0.4, special: 0.25, antiAir: 0.1, skill: 0.18 },
  normal: { think: 15, block: 0.5, attack: 0.62, special: 0.5, antiAir: 0.45, skill: 0.42 },
  hard: { think: 8, block: 0.8, attack: 0.8, special: 0.8, antiAir: 0.8, skill: 0.62 },
};

/** How far in front of the fighter's centre an attack hits, read from its drawings. */
export const reachOf = (kind: Archetype, m: MoveId) => Math.max(0, ...BOXES[kind][m].hit.map((b) => b[0] + b[2]));

/** Plays through the same input bits as a person. It has no access to hidden information or extra speed. */
export class Cpu {
  private hold = 0; private left = 0; private queue: number[] = []; private seed: number; private punish = false;
  constructor(private me: 0 | 1, private level: CpuLevel, seed = 7) { this.seed = seed >>> 0 || 7; }
  private rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  private play(...steps: [bits: number, ticks: number][]) { this.queue = steps.flatMap(([b, n]) => Array<number>(n).fill(b)); return this.queue.shift()!; }

  next(s: FightState): number {
    if (s.phase !== "fight") { this.queue = []; this.left = 0; return 0; }
    // Caught in a throw: tap a punch in time, when quick enough to.
    if (s.p[this.me].act === "held") { this.queue = []; this.left = 0; return s.p[this.me].f === 4 && this.rnd() < TUNE[this.level].block * 0.6 ? IN.LP : 0; }
    if (this.queue.length) return this.queue.shift()!;
    if (this.left-- > 0) return this.hold;
    const t = TUNE[this.level], f = s.p[this.me], o = s.p[1 - this.me], dist = Math.abs(o.x - f.x);
    const toward = o.x > f.x ? IN.RIGHT : IN.LEFT, away = o.x > f.x ? IN.LEFT : IN.RIGHT;
    this.left = Math.round(t.think * (0.6 + this.rnd() * 0.8));

    const shot = s.shots.find((q) => q.owner !== this.me && Math.sign(f.x - q.x) === Math.sign(q.vx) && Math.abs(q.x - f.x) < 120);
    if (shot && this.rnd() < t.block + 0.1) return this.rnd() < 0.4 && shotOf(s, shot).h < 60 && Math.abs(shot.x - f.x) > 60 ? this.play([IN.UP | toward, 3]) : this.play([IN.BLOCK | (shotOf(s, shot).height === "low" ? IN.DOWN : 0), 26]);
    // Something is about to come up or down right here: guard it or walk out.
    const trap = s.shots.find((q) => q.owner !== this.me && !q.vx && Math.abs(q.x - f.x) < shotOf(s, q).w / 2 + 24);
    if (trap && this.rnd() < t.block) return this.rnd() < 0.5 ? this.play([IN.BLOCK, 24]) : this.play([trap.x > f.x ? IN.LEFT : IN.RIGHT, 20]);
    const om = FIGHTERS[o.kind].moves[o.act as MoveId], threat = !!om && dist < Math.max(70, reachOf(o.kind, o.act as MoveId) + 34);
    if (threat && this.rnd() < t.skill * 0.3) { const c = this.skill(f, dist, ["counter", "guard"]); if (c !== null) return c; }
    if (threat && this.rnd() < t.block) {
      this.punish = true;
      const low = o.act === "clk" || o.act === "chk" || om.height === "low";
      return this.play([IN.BLOCK | (low ? IN.DOWN : 0), 14]);
    }
    if (o.y > 30 && dist < 90 && this.rnd() < t.skill) { const a = this.skill(f, dist, ["launch"]); if (a !== null) return a; }
    if (o.y > 30 && dist < 70 && this.rnd() < t.antiAir) return this.play([IN.DOWN, 1], [IN.DOWN | IN.HP, 3]);
    if (this.punish && dist < 66) { this.punish = false; return this.rnd() < t.skill ? this.route(f) : this.combo(f.en); }
    this.punish = false;
    if (o.act === "down" || o.act === "getup") return (this.hold = dist < 70 ? away : 0);
    const d = FIGHTERS[f.kind], fits = ([lo, hi]: [number, number]) => dist >= lo && dist <= hi;
    if (f.en >= ULT_COST && fits(d.ultimate.range) && this.rnd() < t.special * 0.3) return this.play([IN.ULT, 2], [0, 8]);
    // Better players save up for the ultimate now and then.
    if (f.en >= SPECIAL_COST && fits(d.special.range) && this.rnd() < t.special * (f.en > 75 ? 0.14 : 0.24)) return this.play([IN.SPECIAL, 2], [0, 6]);
    if (this.rnd() < t.skill * 0.35) { const m = this.signature(f, o, dist); if (m !== null) return m; }
    if (this.rnd() < t.skill) {
      // A guard that nobody can hit through is answered with a grab.
      const k = this.skill(f, dist, o.act === "block" || o.act === "cblock" ? ["grab"] : dist > 90 ? ["shot", "dash", "clone", "trap"] : ["strike", "dash", "launch", "grab", "clone", "trap", "air"]); if (k !== null) return k;
    }
    // Fight from the end of your own reach.
    const near = Math.max(56, Math.min(92, reachOf(f.kind, "hp") + 6));
    if (dist < near) {
      if (this.rnd() < t.attack) return dist < 58 && this.rnd() < 0.5 ? (this.rnd() < t.skill ? this.route(f) : this.combo(f.en)) : this.poke(dist, f.kind);
      return (this.hold = this.rnd() < 0.5 ? away : dist > 56 ? toward : 0);
    }
    if (dist < 130 && this.rnd() < 0.16) return this.play([IN.UP | toward, 4], [toward, 16], [this.rnd() < 0.5 ? IN.HK : IN.HP, 3]);
    if (dist > 200 && this.rnd() < 0.3) return this.play([toward, 2], [0, 2], [toward, 14]);
    const r = this.rnd();
    return (this.hold = r < 0.78 ? toward : r < 0.9 ? 0 : away);
  }
  /** One ready technique of the wanted kinds that reaches from here, pressed the way a player would. */
  private skill(f: FighterState, dist: number, roles: Role[]) {
    const ok = FIGHTERS[f.kind].techniques.map((tq, n) => ({ tq, n })).filter(({ tq, n }) => roles.includes(tq.role) && techReady(f, n) && dist >= tq.range[0] - 8 && dist <= tq.range[1] + 8);
    if (!ok.length || f.y > 0) return null;
    const { tq } = ok[Math.floor(this.rnd() * ok.length)], bits = pressFor("t1", f.face, tq.input);
    return tq.input === "a" || tq.input === "ad" ? this.play([IN.UP | (f.face > 0 ? IN.RIGHT : IN.LEFT), 3], [0, 11], [bits, 2], [0, 14]) : this.play([bits, 2], [0, 14]);
  }
  /** GUARD + SKILL, when it would actually pay off. */
  private signature(f: FighterState, o: FighterState, dist: number) {
    const a = FIGHTERS[f.kind].mechanic.action;
    if (!a || f.cm > 0 || f.res < a.cost || f.y > 0) return null;
    const sacrifice = a.move.cues?.some((c) => c.do === "sacrifice"), worth = sacrifice ? f.res < 50 && f.hp > 45 && dist > 100 : dist > 70 || o.act === "down";
    return worth ? this.play([pressFor("mech", f.face), 2], [0, 12]) : null;
  }
  /** One of the fighter's own combo routes, each step pressed as the last one lands. */
  private route(f: FighterState) {
    const d = FIGHTERS[f.kind], steps = d.routes[Math.floor(this.rnd() * d.routes.length)].steps.slice(0, this.level === "easy" ? 2 : 4);
    return this.play(...steps.flatMap((m): [number, number][] => [[pressFor(m, f.face, m[0] === "t" ? d.techniques[+m.slice(1) - 1].input : undefined), 2], [0, m === "lp" || m === "lk" || m === "clp" || m === "clk" ? 7 : 12]]));
  }
  /** Picks an attack that reaches. */
  private poke(dist: number, kind: Archetype) {
    const all: [MoveId, number, [number, number][]][] = [["lp", 2, [[IN.LP, 2], [0, 8]]], ["lk", 3, [[IN.LK, 2], [0, 10]]], ["clk", 2, [[IN.DOWN | IN.LK, 3], [IN.DOWN, 8]]], ["hk", 2, [[IN.HK, 2], [0, 16]]], ["chk", 2, [[IN.DOWN, 1], [IN.DOWN | IN.HK, 3], [0, 14]]], ["hp", 3, [[IN.HP, 2], [0, 14]]]];
    const ok = all.filter(([m]) => reachOf(kind, m) + 14 > dist), l = ok.length ? ok : [all[5]]; let r = this.rnd() * l.reduce((n, x) => n + x[1], 0);
    return this.play(...(l.find((x) => (r -= x[1]) <= 0) ?? l[0])[2]);
  }
  private combo(en: number) {
    const full = this.level !== "easy";
    return this.play([IN.LP, 2], [0, 6], ...(full ? ([[IN.LK, 2], [0, 7]] as [number, number][]) : []), [IN.HP, 2], [0, 12], ...(full && en >= SPECIAL_COST ? ([[IN.SPECIAL, 2], [0, 4]] as [number, number][]) : []));
  }
}
