import type { Bonus, Gain, Move } from "../abilities.ts";
import { FIGHTERS } from "../fighters.ts";
import { ACTS, isAttack, type Emit, type FightState, type FighterState } from "./FighterBase.ts";

/** Runs all twelve mechanics from their descriptions: meters, levels, bursts, stances, echoes, markers and studied habits. */
const NONE: Bonus = {};
export function bonusOf(f: FighterState): Bonus {
  const m = FIGHTERS[f.kind].mechanic;
  if (m.stances) return m.stances[f.st];
  if (m.burst && f.st) return m.burst;
  if (f.kind && m.action && f.st && !m.burst) return m.tiers?.at(-1) ?? NONE;
  let b: Bonus = NONE; for (const t of m.tiers ?? []) if (f.res >= t.at) b = t; return b;
}
/** 0 to 5: how many levels of the meter are reached. */
export const levelOfRes = (f: FighterState) => { const m = FIGHTERS[f.kind].mechanic; return m.burst && f.st ? 5 : Math.floor(f.res / 20 + 1e-6); };

export function gain(s: FightState, i: number, what: Gain, emit: Emit, times = 1) {
  const f = s.p[i], m = FIGHTERS[f.kind].mechanic, n = m.gain[what]; if (n) add(s, i, n * times, emit);
}
export function add(s: FightState, i: number, n: number, emit: Emit) {
  const f = s.p[i], m = FIGHTERS[f.kind].mechanic; if (m.burst && f.st) return;
  const was = levelOfRes(f); f.res = Math.min(100, Math.max(0, f.res + n)); if (n > 0) f.calm = 0;
  if (m.burst && f.res >= 100) { f.st = 1; f.stT = m.burst.ticks; emit("burst", i, f.x, f.y + 46, 0, s.tick >> 3); }
  else if (levelOfRes(f) > was && m.tiers) emit("level", i, f.x, f.y + 46, levelOfRes(f), s.tick >> 3);
}
export function tickResource(s: FightState, i: number, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i], m = FIGHTERS[f.kind].mechanic; f.calm++;
  if (m.show === "echo" || m.show === "marker") { let n = 0; for (const q of s.shots) if (q.owner === i) { const d = FIGHTERS[f.kind].shots[q.kind].shot; if (d.marker || (d.body && q.act === 0)) n++; } f.res = Math.min(100, (n * 100) / (m.pips ?? 3)); return; }
  if (m.show === "chill") { f.res = o.chill * 20; return; }
  if (f.act === "run") gain(s, i, "run", emit); else if (f.act === "fwd") gain(s, i, "walk", emit);
  if (m.burst && f.st) { f.stT--; f.res = (100 * f.stT) / m.burst.ticks; if (f.stT <= 0) { f.st = 0; f.res = 0; } return; }
  if (m.decay && f.calm > m.decay.after) f.res = Math.max(0, f.res - m.decay.per);
  // Studies only attacks that have already begun. It never looks at what the other player is pressing.
  if (m.watch && isAttack(o.act) && o.aid !== f.seenA && Math.abs(o.x - f.x) < 230) {
    f.seenA = o.aid; const a = ACTS.indexOf(o.act);
    if (a === f.seen) { f.seenN = Math.min(9, f.seenN + 1); add(s, i, m.watch.same, emit); }
    else if (f.seenN > 0 && f.seen >= 0) { f.seenN--; add(s, i, m.watch.other, emit); } else { f.seen = a; f.seenN = 1; }
  }
}
/** Share of the damage a fighter takes from this attack. */
export function taken(f: FighterState, by: FighterState, m: Move): number {
  const w = FIGHTERS[f.kind].mechanic.watch, b = bonusOf(f).take ?? 1;
  return b * (w && f.seenN >= w.after && m.rank < 4 && FIGHTERS[by.kind].moves[ACTS[f.seen] as "lp"] === m ? w.take : 1);
}
/** Life drain costs blood and stops at the round's limit, so it can never outlast a fight. */
export function drain(s: FightState, i: number, amount: number, emit: Emit) {
  const f = s.p[i], d = FIGHTERS[f.kind], cap = d.mechanic.healCap ?? 0, n = Math.min(amount, cap - f.healed, d.hp - f.hp, f.res / 4); if (n <= 0 || f.hp <= 0) return;
  f.hp += n; f.healed += n; f.res = Math.max(0, f.res - n * 4); emit("heal", i, f.x, f.y + 50, Math.round(n));
}
