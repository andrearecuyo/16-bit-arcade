import { IN, SPECIAL_COST } from "./constants.ts";
import { FIGHTERS } from "./fighters.ts";
import type { FightState } from "./sim.ts";

export type CpuLevel = "easy" | "normal" | "hard";
const TUNE = {
  easy: { think: 26, block: 0.18, attack: 0.4, special: 0.25, antiAir: 0.1 },
  normal: { think: 15, block: 0.5, attack: 0.62, special: 0.5, antiAir: 0.45 },
  hard: { think: 8, block: 0.8, attack: 0.8, special: 0.8, antiAir: 0.8 },
};

/** Plays through the same input bits as a person. It has no access to hidden information or extra speed. */
export class Cpu {
  private hold = 0; private left = 0; private queue: number[] = []; private seed: number; private punish = false;
  constructor(private me: 0 | 1, private level: CpuLevel, seed = 7) { this.seed = seed >>> 0 || 7; }
  private rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  private play(...steps: [bits: number, ticks: number][]) { this.queue = steps.flatMap(([b, n]) => Array<number>(n).fill(b)); return this.queue.shift()!; }

  next(s: FightState): number {
    if (s.phase !== "fight") { this.queue = []; this.left = 0; return 0; }
    if (this.queue.length) return this.queue.shift()!;
    if (this.left-- > 0) return this.hold;
    const t = TUNE[this.level], f = s.p[this.me], o = s.p[1 - this.me], dist = Math.abs(o.x - f.x);
    const toward = o.x > f.x ? IN.RIGHT : IN.LEFT, away = o.x > f.x ? IN.LEFT : IN.RIGHT;
    this.left = Math.round(t.think * (0.6 + this.rnd() * 0.8));

    const shot = s.shots.find((q) => q.owner !== this.me && Math.sign(f.x - q.x) === Math.sign(q.vx) && Math.abs(q.x - f.x) < 120);
    if (shot && this.rnd() < t.block + 0.1) return this.rnd() < 0.4 && Math.abs(shot.x - f.x) > 60 ? this.play([IN.UP | toward, 3]) : this.play([IN.BLOCK | (shot.kind ? IN.DOWN : 0), 26]);
    const threat = o.act in FIGHTERS[o.kind].moves && dist < 96;
    if (threat && this.rnd() < t.block) {
      this.punish = true;
      const low = o.act === "clk" || o.act === "chk" || (o.act === "sp" && o.kind === "titan");
      return this.play([IN.BLOCK | (low ? IN.DOWN : 0), 14]);
    }
    if (o.y > 30 && dist < 70 && this.rnd() < t.antiAir) return this.play([IN.DOWN, 1], [IN.DOWN | IN.HP, 3]);
    if (this.punish && dist < 66) { this.punish = false; return this.combo(f.en); }
    this.punish = false;
    if (o.act === "down" || o.act === "getup") return (this.hold = dist < 70 ? away : 0);
    if (f.en >= SPECIAL_COST && this.rnd() < t.special * 0.35) {
      const kind = FIGHTERS[f.kind].special.kind;
      if (kind === "nova" ? dist > 110 : kind === "void" ? dist > 60 : kind === "quake" ? dist < 170 : dist < 60) return this.play([IN.SPECIAL, 2], [0, 6]);
    }
    if (dist < 62) {
      if (this.rnd() < t.attack) return this.rnd() < 0.45 ? this.combo(f.en) : this.poke();
      return (this.hold = this.rnd() < 0.5 ? away : 0);
    }
    if (dist < 130 && this.rnd() < 0.16) return this.play([IN.UP | toward, 4], [toward, 16], [this.rnd() < 0.5 ? IN.HK : IN.HP, 3]);
    const r = this.rnd();
    return (this.hold = r < 0.78 ? toward : r < 0.9 ? 0 : away);
  }
  private poke() {
    const r = this.rnd();
    return r < 0.22 ? this.play([IN.LP, 2], [0, 8]) : r < 0.42 ? this.play([IN.LK, 2], [0, 10]) : r < 0.58 ? this.play([IN.DOWN | IN.LK, 3], [IN.DOWN, 8]) : r < 0.74 ? this.play([IN.HK, 2], [0, 16]) : r < 0.88 ? this.play([IN.DOWN, 1], [IN.DOWN | IN.HK, 3], [0, 14]) : this.play([IN.HP, 2], [0, 14]);
  }
  private combo(en: number) {
    const full = this.level !== "easy";
    return this.play([IN.LP, 2], [0, 6], ...(full ? ([[IN.LK, 2], [0, 7]] as [number, number][]) : []), [IN.HP, 2], [0, 12], ...(full && en >= SPECIAL_COST ? ([[IN.SPECIAL, 2], [0, 4]] as [number, number][]) : []));
  }
}
