import { STUN_LIMIT } from "../constants.ts";
import type { Move } from "../abilities.ts";
import { set, type Emit, type FightState, type FighterState } from "./FighterBase.ts";

/** Everything one fighter can put on another. Each effect has a limit and a time during which it cannot come back. */
export const CHILL_MAX = 5, FREEZE_TICKS = 44, FREEZE_SAFE = 420, DIZZY_TICKS = 95, DIZZY_SAFE = 720;

/** Share of the normal walking speed. */
export const slowness = (f: FighterState) => (1 - f.chill * 0.06) * (f.jam > 0 ? 0.55 : 1);
/** Cold makes the end of heavy attacks sluggish: a chance to punish. */
export const sluggish = (f: FighterState, m: Move) => (m.rank >= 2 && m.recovery < 90 ? f.chill * 2 : 0);

export function tickStatus(f: FighterState) {
  if (f.jam > 0) f.jam--; if (f.iceSafe > 0) f.iceSafe--; if (f.tough > 0) f.tough--; if (f.shield > 0) f.shield--;
  if (f.ice > 0) f.ice--;
  if (f.chill > 0 && --f.chillT <= 0) { f.chill--; f.chillT = 90; }
}
/** Called when a hit lands cleanly. Returns true when the target froze. */
export function inflict(s: FightState, i: number, m: Move, emit: Emit): boolean {
  const v = s.p[i];
  if (m.jam) { v.jam = Math.max(v.jam, m.jam); emit("jam", i, v.x, v.y + 50, m.jam); }
  if (!m.chill && !m.freeze) return false;
  if (m.freeze && v.chill >= CHILL_MAX - 1 && v.iceSafe <= 0) { v.chill = 0; v.ice = FREEZE_TICKS; v.iceSafe = FREEZE_SAFE; emit("freeze", i, v.x, v.y + 46); return true; }
  v.chill = Math.min(CHILL_MAX, v.chill + (m.chill ?? 0)); v.chillT = 240; emit("chill", i, v.x, v.y + 46, v.chill); return false;
}
export function addStun(f: FighterState, n: number) { if (f.tough <= 0) f.stun += n; }
/** Back on their feet: dizzy when hit too often, otherwise ready. */
export function recover(s: FightState, i: number, emit: Emit): boolean {
  const f = s.p[i]; if (f.stun < STUN_LIMIT) { set(f, "idle"); return false; }
  f.stun = 0; f.tough = DIZZY_SAFE; set(f, "dizzy"); f.lock = DIZZY_TICKS; emit("dizzy", i, f.x, 100, 0, s.tick >> 4); return true;
}
export function clearStatus(f: FighterState) { f.chill = f.chillT = f.ice = f.jam = f.shield = 0; }
