import { IN, INPUT_MASK } from "./constants.ts";
import type { FightEvent, PackedFight } from "./sim.ts";
import { cloneFight, stepFight, unpackFight, type FightState } from "./sim.ts";

export const ROOM_FIGHT = "fight";
export const ROOM_QUEUE = "queue";
export const RECONNECT_SECONDS = 25;
export const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

export const ROOM_PHASES = ["waiting", "select", "starting", "fighting", "finished"] as const;
export type RoomPhase = (typeof ROOM_PHASES)[number];

/** Client to server: consecutive inputs, the last one numbered `seq`. */
export interface InputMsg { s: number; b: number[] }
/** Server to client: full state, last input consumed per player, bits held per player, queue depth, events since the last snapshot. */
export interface SnapMsg { s: PackedFight; a: [number, number]; h: [number, number]; q: [number, number]; e: FightEvent[] }

const EDGES = IN.LP | IN.HP | IN.LK | IN.HK | IN.SPECIAL;
/** Per-player input queue on the server. One input is consumed per tick, so sending faster never moves a player faster. */
export class InputQueue {
  private q: number[] = []; seq = 0; held = 0; starved = 0;
  constructor(private maxDepth = 9) {}
  get depth() { return this.q.length; }
  /** Returns false when the message is malformed. */
  push(m: unknown): boolean {
    const msg = m as InputMsg;
    if (!msg || !Number.isInteger(msg.s) || !Array.isArray(msg.b) || msg.b.length < 1 || msg.b.length > 32) return false;
    const next = this.seq + this.q.length + 1, first = msg.s - msg.b.length + 1;
    if (msg.s > next + 600 || msg.b.some((b) => !Number.isInteger(b) || b < 0 || b > INPUT_MASK)) return false;
    // Gap (lost while disconnected): jump forward instead of waiting for inputs that never come.
    if (first > next) { this.seq = first - 1 - this.q.length; }
    for (let i = 0; i < msg.b.length; i++) if (first + i >= next || first > next) this.q.push(msg.b[i]);
    return true;
  }
  take(): number {
    if (!this.q.length) { this.starved++; return (this.held = this.starved > 20 ? 0 : this.held & ~EDGES); }
    this.starved = 0;
    // A long backlog is delay for both players. Drop it, but carry button presses over.
    let carry = 0;
    if (this.q.length > this.maxDepth) while (this.q.length > 3) { carry |= this.q.shift()! & EDGES; this.seq++; }
    this.seq++;
    return (this.held = this.q.shift()! | carry);
  }
  reset(seq = 0) { this.q = []; this.seq = seq; this.held = 0; this.starved = 0; }
  clearHeld() { this.q = []; this.held = 0; }
}

/**
 * Client side of the netcode. Keeps the last server state plus our own unconfirmed inputs,
 * and rebuilds "now" from them: rewind to the server state, replay, continue.
 */
export class Predictor {
  auth: FightState | null = null;
  now: FightState | null = null;
  seq = 0; ack = 0; queueDepth = 0; rollbacks = 0;
  private pending: { s: number; b: number }[] = [];
  private oppHeld = 0;
  constructor(public me: 0 | 1, private maxPredict = 20) {}

  /** Applies our input immediately. Returns the input number to send. */
  local(bits: number, ev?: FightEvent[]): number {
    this.seq++;
    this.pending.push({ s: this.seq, b: bits });
    if (this.pending.length > 120) this.pending.shift();
    // Past the limit, wait for the server instead of guessing further.
    if (this.now && this.pending.length <= this.maxPredict) this.step(this.now, bits, ev);
    return this.seq;
  }
  receive(m: SnapMsg) {
    const auth = unpackFight(m.s);
    if (this.auth && auth.tick < this.auth.tick) return;
    this.auth = auth; this.ack = m.a[this.me]; this.queueDepth = m.q[this.me]; this.oppHeld = m.h[1 - this.me];
    this.pending = this.pending.filter((p) => p.s > this.ack);
    const s = cloneFight(auth);
    for (const p of this.pending.slice(0, this.maxPredict)) this.step(s, p.b);
    const n = this.now;
    if (n && (Math.abs(n.p[0].x - s.p[0].x) > 0.5 || Math.abs(n.p[1].x - s.p[1].x) > 0.5 || n.p[0].act !== s.p[0].act || n.p[1].act !== s.p[1].act)) this.rollbacks++;
    this.now = s;
  }
  private step(s: FightState, bits: number, ev?: FightEvent[]) {
    // Assume the opponent keeps holding what they held, but do not invent new button presses.
    const opp = this.oppHeld;
    stepFight(s, this.me === 0 ? [bits, opp] : [opp, bits], ev);
  }
  get unconfirmed() { return this.pending.length; }
}
