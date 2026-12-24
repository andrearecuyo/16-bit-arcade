import type { MoveId } from "../abilities.ts";
import { MAX_COMBO } from "../constants.ts";
import { FIGHTERS } from "../fighters.ts";
import { hurting, isTech, moveOf, type FighterState } from "./FighterBase.ts";
import { bonusOf } from "./CombatResourceManager.ts";

/** Being hit again within a few ticks of recovering still counts as the same combo, so the limit cannot be reset. */
export const COMBO_GRACE = 10;
export function tickCombo(f: FighterState) {
  if (hurting(f) || f.act === "down" || f.act === "getup") f.free = 0;
  else if (f.free < 99 && ++f.free === COMBO_GRACE) f.combo = 0;
}
/** Each hit of a combo hurts less than the one before. */
export const scaling = (hitsTaken: number) => Math.max(0.3, 1 - 0.11 * hitsTaken);
/** After this many hits the target falls out of the combo and cannot be touched until it stands. */
export const comboOver = (hitsTaken: number) => hitsTaken >= MAX_COMBO;
/** Light into a different light, light into heavy, heavy into a technique, anything into a special. */
export function canCancel(f: FighterState, into: MoveId): boolean {
  const m = moveOf(f), n = FIGHTERS[f.kind].moves[into]; if (!m) return true;
  if (m.free && f.f >= m.free) return true;
  if (!f.touched) return false;
  if (n.rank > m.rank || (m.rank === 1 && n.rank === 1 && into !== f.act)) return true;
  return into !== f.act && isTech(f.act) && isTech(into) && !!bonusOf(f).chain;
}
