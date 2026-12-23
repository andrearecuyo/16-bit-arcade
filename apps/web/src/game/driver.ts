import type { Room } from "@colyseus/sdk";
import { Cpu, Predictor, TICK_MS, createFight, stepFight, type CpuLevel, type FightEvent, type FightState, type Loadout, type SnapMsg, type StageId } from "@p1/shared";

/** What the Phaser scenes need from a match. Practice, attract mode and online play all provide it. */
export interface Driver {
  readonly me: 0 | 1 | -1; readonly loadouts: [Loadout, Loadout]; readonly names: [string, string]; readonly stage: StageId;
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
type Setup = Pick<Driver, "loadouts" | "names" | "stage">;

export class LocalDriver implements Driver {
  readonly me: 0 | -1; readonly loadouts; readonly names; readonly stage; drift: [number, number] = [0, 0]; paused = false;
  private s: FightState; private acc = 0; private ev: FightEvent[] = []; private cpus: (Cpu | null)[]; private over = false;
  constructor(o: Setup & { cpu: CpuLevel | "dummy"; attract?: boolean; onOver?: (winner: number) => void }) {
    this.loadouts = o.loadouts; this.names = o.names; this.stage = o.stage; this.me = o.attract ? -1 : 0; this.onOver = o.onOver;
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

/** Results only the server may announce. Everything else can be shown the moment we predict it. */
const CONFIRMED = new Set(["ko", "round", "fight", "roundEnd", "matchEnd", "timeup", "dizzy"]);
export class OnlineDriver implements Driver {
  drift: [number, number] = [0, 0]; paused = false; readonly pred: Predictor;
  private acc = 0; private ev: FightEvent[] = []; private seen = new Set<string>(); private off: (() => void)[] = [];
  constructor(private room: Room<any, any>, readonly me: 0 | 1, readonly loadouts: [Loadout, Loadout], readonly names: [string, string], readonly stage: StageId) {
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
