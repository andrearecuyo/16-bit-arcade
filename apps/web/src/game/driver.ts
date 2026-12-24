import type { Room } from "@colyseus/sdk";
import { Cpu, FIGHTERS, IN, Predictor, TICK_MS, createFight, isTech, pressFor, stepFight, type CpuLevel, type FightEvent, type FightState, type Loadout, type MoveId, type SnapMsg, type StageId } from "@p1/shared";

/** What the Phaser scenes need from a match. Practice, attract mode and online play all provide it. */
export interface Driver {
  readonly me: 0 | 1 | -1; readonly loadouts: [Loadout, Loadout]; readonly names: [string, string]; readonly stage: StageId;
  /** time of day, one of the stage's own */
  readonly time: string;
  /** advances by real time, reading one input per tick */
  advance(ms: number, read: () => number): void;
  view(): FightState | null;
  /** confirmed state: the only source for health, energy, clock and results */
  truth(): FightState | null;
  drain(): FightEvent[];
  /** visual correction offsets, so a rollback slides instead of teleporting */
  drift: [number, number];
  paused: boolean;
}
type Setup = Pick<Driver, "loadouts" | "names" | "stage" | "time">;

export class LocalDriver implements Driver {
  readonly me: 0 | -1; readonly loadouts; readonly names; readonly stage; readonly time; drift: [number, number] = [0, 0]; paused = false;
  private s: FightState; private acc = 0; private ev: FightEvent[] = []; private cpus: (Cpu | null)[]; private over = false;
  constructor(o: Setup & { cpu: CpuLevel | "dummy"; attract?: boolean; onOver?: (winner: number) => void }) {
    this.loadouts = o.loadouts; this.names = o.names; this.stage = o.stage; this.time = o.time; this.me = o.attract ? -1 : 0; this.onOver = o.onOver;
    this.s = createFight(o.loadouts[0].archetype, o.loadouts[1].archetype); const seed = (Math.random() * 1e9) | 0;
    this.cpus = [o.attract ? new Cpu(0, "hard", seed) : null, o.cpu === "dummy" ? null : new Cpu(1, o.cpu, seed + 1)];
  }
  private onOver?: (w: number) => void;
  advance(ms: number, read: () => number) {
    if (this.paused) return; this.acc = Math.min(this.acc + ms, 100);
    while (this.acc >= TICK_MS) { this.acc -= TICK_MS; const mine = read(); stepFight(this.s, [this.cpus[0]?.next(this.s) ?? mine, this.cpus[1]?.next(this.s) ?? 0], this.ev); if (this.s.phase === "over" && !this.over) { this.over = true; this.onOver?.(this.s.winner); } }
  }
  view() { return this.s; } truth() { return this.s; } drain() { const e = this.ev; this.ev = []; return e; }
}

/** Performs one move, or a whole combo route, over and over in the real engine. */
export class DemoDriver implements Driver {
  readonly me = -1; readonly names: [string, string] = ["", ""]; drift: [number, number] = [0, 0]; paused = false;
  private s!: FightState; private acc = 0; private t = 0; private step = 0; private aid = 0; private quiet = 0; private ev: FightEvent[] = [];
  constructor(readonly loadouts: [Loadout, Loadout], readonly stage: StageId, readonly time: string, private script: MoveId[]) { this.reset(); }
  private tech(m: MoveId) { return isTech(m) ? FIGHTERS[this.loadouts[0].archetype].techniques[+m.slice(1) - 1] : null; }
  private reset() {
    const d = FIGHTERS[this.loadouts[0].archetype], first = this.script[0], s = createFight(this.loadouts[0].archetype, this.loadouts[1].archetype);
    const range = first === "sp" ? d.special.range : first === "ult" ? d.ultimate.range : first === "mech" ? [60, 120] : this.tech(first)?.range ?? [0, 40];
    const gap = this.script.length > 1 ? 40 : Math.max(40, (range[0] + Math.min(range[1], 170)) / 2);
    s.phase = "fight"; s.phaseT = 0; s.p[0].x = 360 - gap / 2; s.p[1].x = 360 + gap / 2; s.p[0].en = 100;
    // Enough of the fighter's own resource to show what it unlocks.
    if (d.mechanic.show !== "echo") s.p[0].res = this.script.includes("mech") || this.script[0] === "sp" || this.script[0] === "ult" ? 100 : 60;
    this.s = s; this.t = this.step = this.quiet = 0; this.aid = s.p[0].aid;
  }
  private input(): [number, number] {
    const f = this.s.p[0], move = this.script[this.step]; let mine = 0, foe = 0;
    if (move && this.t > 40) {
      const tq = this.tech(move), air = tq?.input === "a" || tq?.input === "ad";
      if (air && f.y <= 0) mine = IN.UP;
      else if (this.t % 4 < 2 && (!air || f.y > 30)) mine = pressFor(move, f.face, tq?.input);
      // A counter needs something to counter.
      if (tq?.role === "counter" || this.script[0] === "sp" && FIGHTERS[f.kind].moves.sp.cues?.some((c) => c.do === "counter")) foe = this.t % 14 < 2 ? IN.HP : 0;
    }
    return [mine, foe];
  }
  advance(ms: number) {
    if (this.paused) return; this.acc = Math.min(this.acc + ms, 100);
    while (this.acc >= TICK_MS) {
      this.acc -= TICK_MS; this.t++; stepFight(this.s, this.input(), this.ev);
      const [f, o] = this.s.p, move = this.script[this.step];
      if (move && f.act === move && f.aid !== this.aid) { this.aid = f.aid; this.step++; }
      const settled = (q: typeof f) => q.act === "idle" || q.act === "fwd" || q.act === "back";
      this.quiet = this.step > 0 && settled(f) && settled(o) && !this.s.shots.length ? this.quiet + 1 : 0;
      if (this.quiet > 45 || this.t > 900 || (!this.step && this.t > 260)) this.reset();
    }
  }
  view() { return this.s; } truth() { return this.s; } drain() { const e = this.ev; this.ev = []; return e; }
}

/** Results only the server may announce. Everything else can be shown the moment we predict it. */
const CONFIRMED = new Set(["ko", "round", "fight", "roundEnd", "matchEnd", "timeup", "dizzy"]);
export class OnlineDriver implements Driver {
  drift: [number, number] = [0, 0]; paused = false; readonly pred: Predictor;
  private acc = 0; private ev: FightEvent[] = []; private seen = new Set<string>(); private off: (() => void)[] = [];
  constructor(private room: Room<any, any>, readonly me: 0 | 1, readonly loadouts: [Loadout, Loadout], readonly names: [string, string], readonly stage: StageId, readonly time: string) {
    this.pred = new Predictor(me);
    this.off.push(room.onMessage("snap", (m: SnapMsg) => this.receive(m)));
    const again = () => this.resync(); room.onReconnect(again); this.off.push(() => room.onReconnect.remove(again));
    this.resync();
  }
  private resync() { this.room.send("sync", { seq: this.pred.seq }); this.acc = 0; }
  private receive(m: SnapMsg) {
    const a = this.pred.now; this.pred.receive(m); const b = this.pred.now;
    if (a && b) for (const i of [0, 1] as const) { const d = a.p[i].x - b.p[i].x + this.drift[i]; this.drift[i] = Math.abs(d) > 90 ? 0 : d; }
    this.show(m.e, true);
  }
  private show(list: FightEvent[], confirmed: boolean) {
    for (const e of list) { if (!confirmed && CONFIRMED.has(e.type)) continue; const k = `${e.type}:${e.p}:${e.id}`; if (this.seen.has(k)) continue; this.seen.add(k); this.ev.push(e); }
  }
  advance(ms: number, read: () => number) {
    if (this.paused || !this.pred.auth) { this.acc = 0; return; }
    // Nudge our clock so the server always has one or two of our inputs waiting, never a pile.
    const q = this.pred.queueDepth, rate = q > 4 ? 0.96 : q > 2 ? 0.985 : q < 1 ? 1.02 : 1;
    this.acc = Math.min(this.acc + ms * rate, 130); const b: number[] = [], ev: FightEvent[] = [];
    while (this.acc >= TICK_MS) { this.acc -= TICK_MS; const bits = read(); this.pred.local(bits, ev); b.push(bits); }
    if (b.length) this.room.send("in", { s: this.pred.seq, b });
    this.show(ev, false); this.drift[0] *= 0.8; this.drift[1] *= 0.8;
  }
  view() { return this.pred.now; } truth() { return this.pred.auth; } drain() { const e = this.ev; this.ev = []; return e; }
  dispose() { this.off.forEach((f) => f()); }
}
