import { FIGHTERS, type MoveId } from "./fighters.ts";
import type { Archetype } from "./roster.ts";

export interface Timing { mode: "loop" | "once" | "hold" | "attack"; every: number; count: number; split?: [startup: number, active: number, recovery: number] }

/** Which drawing of an animation shows after `f` ticks. The fight engine and the renderer both use this, so what hits is what is on screen. */
export function frameIndex(a: Timing, act: string, f: number, kind: Archetype): number {
  if (a.mode === "loop") return Math.floor(f / a.every) % a.count;
  if (a.mode === "attack" && a.split) {
    const m = FIGHTERS[kind].moves[act as MoveId], [s, ac, r] = a.split, at = (t: number, n: number, len: number) => Math.min(n - 1, Math.floor((t / Math.max(1, len)) * n));
    // A move that only throws something has no active limb: it holds its release drawing for a moment.
    const active = m.active || 12;
    if (f < m.startup) return at(f, s, m.startup);
    if (f < m.startup + active) return s + at(f - m.startup, ac, active);
    return s + ac + at(f - m.startup - active, r, Math.min(20, m.recovery));
  }
  return Math.min(a.count - 1, Math.floor(f / a.every));
}
