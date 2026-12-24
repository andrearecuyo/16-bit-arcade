import type { Finish } from "../abilities.ts";
import { STAGE_W } from "../constants.ts";
import { FIGHTERS } from "../fighters.ts";
import { clampX, defOf, faceOpponent, set, type Emit, type FightState } from "./FighterBase.ts";
import { bonusOf, taken } from "./CombatResourceManager.ts";
import { clearStatus } from "./StatusEffectManager.ts";

/** The fixed scene that plays when an ultimate connects. Both sides only watch: nothing can be pressed into or out of it. */
export const finishOf = (kind: keyof typeof FIGHTERS): Finish => FIGHTERS[kind].ultimate.finish;
const lerpKeys = (keys: Finish["me"], t: number): [number, number] => {
  let a = keys[0]; for (const b of keys) { if (b[0] >= t) { const k = b[0] === a[0] ? 1 : (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } a = b; }
  return [a[1], a[2]];
};
export function startFinish(s: FightState, i: number, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i];
  faceOpponent(s, i); const anchor = Math.min(STAGE_W - 130, Math.max(130, o.x));
  for (const [x, act] of [[f, "fin"], [o, "held"]] as const) { x.anchor = anchor; x.vx = x.vy = 0; x.stun = 0; x.combo = 0; set(x, act); clearStatus(x); }
  f.hold = 1; o.hold = 0; o.lock = 0; o.face = -f.face; s.shots.length = 0; s.stop = 14;
  emit("finish", i, anchor, 46, 0, f.aid);
}
export function stepFinish(s: FightState, i: number, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i], fin = finishOf(f.kind), t = f.f, d = defOf(f), last = fin.beats.at(-1)!;
  const [mx, my] = lerpKeys(fin.me, t), [ox, oy] = lerpKeys(fin.foe, t);
  f.x = clampX(f.anchor + f.face * mx); f.y = Math.max(0, my); o.x = clampX(f.anchor + f.face * ox); o.y = Math.max(0, oy); o.face = o.x > f.x ? -1 : 1; o.f++;
  s.clock++;
  for (let n = 0; n < fin.beats.length; n++) {
    const b = fin.beats[n]; if (b.at !== t) continue;
    const dmg = b.dmg * d.specialMul * (bonusOf(f).special ?? 1) * taken(o, f, d.moves.ult);
    o.hp = Math.max(b === last ? 0 : 1, o.hp - dmg);
    emit("beat", i, o.x, o.y + 50, b === last ? 1 : 0, f.aid * 100 + n);
    if (b === last) { s.stop = 14; if (o.hp <= 0) emit("ko", i, o.x, o.y + 50, 0, s.round); }
  }
  if (t < fin.len) return;
  f.hold = 0; f.y = 0; set(f, "idle");
  set(o, "air"); o.y = Math.max(0.01, o.y); o.vy = 4.5; o.vx = f.face * 3.4; o.inv = 70; o.combo = 0;
}
