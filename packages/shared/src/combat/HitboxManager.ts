import type { Box } from "../fighters.ts";
import { FIGHTERS } from "../fighters.ts";
import { isAttack, moveOf, type FighterState } from "./FighterBase.ts";
import { drawing, fit, place } from "./HurtboxManager.ts";

export const maxHits = (f: FighterState) => moveOf(f)?.hits ?? 1;
type Striker = Pick<FighterState, "kind" | "act" | "f" | "x" | "y" | "face">;
/** The striking limb while it can hit, read from the drawing that is on screen. */
export function limb(f: Striker): Box | null {
  if (!isAttack(f.act)) return null;
  const m = FIGHTERS[f.kind].moves[f.act], { hit, t } = fit(f);
  if (!hit.length || f.f < m.startup || f.f >= m.startup + m.active) return null;
  return place(f, hit[Math.max(0, Math.min(hit.length - 1, drawing(f) - t.split![0]))]);
}
export function hitbox(f: FighterState, ignoreSpent = false): Box | null {
  const m = moveOf(f); if (!m) return null;
  if (!ignoreSpent && (f.hits >= maxHits(f) || f.f < m.startup + f.hits * (m.every ?? 0))) return null;
  return limb(f);
}
/** Where the spark goes: the fist or foot itself, or the middle of the target when the limb goes deeper than that. */
export const contact = (a: Box, b: Box, face = 0) => {
  const lo = Math.max(a.x, b.x), hi = Math.min(a.x + a.w, b.x + b.w), mid = b.x + b.w / 2;
  return { hx: face > 0 ? Math.min(hi, mid) : face < 0 ? Math.max(lo, mid) : (lo + hi) / 2, hy: (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2 };
};
