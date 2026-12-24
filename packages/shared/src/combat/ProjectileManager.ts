import type { Shot } from "../abilities.ts";
import { STAGE_W } from "../constants.ts";
import type { Box } from "../fighters.ts";
import { FIGHTERS } from "../fighters.ts";
import { ACTS, clampX, isAttack, total, type Emit, type FightState, type Projectile } from "./FighterBase.ts";
import { hitTest } from "./HurtboxManager.ts";
import { limb } from "./HitboxManager.ts";

/** Everything that is thrown, placed, planted or left behind: shots, walls, floor markers, traps, shadows and doubles. */
export const entryOf = (s: FightState, q: Projectile) => FIGHTERS[s.p[q.owner].kind].shots[q.kind];
export const shotOf = (s: FightState, q: Projectile): Shot => entryOf(s, q).shot;
export const shotMove = (s: FightState, q: Projectile) => FIGHTERS[s.p[q.owner].kind].moves[entryOf(s, q).move];
export const shotBox = (q: Projectile, d: Shot): Box => ({ x: q.x - d.w / 2, y: Math.max(0, q.y - d.h / 2), w: d.w, h: d.h });
/** A double strikes with the same limb, drawn the same way, as the fighter it copies. */
export const bodyBox = (s: FightState, q: Projectile): Box | null => (q.act > 0 && q.age >= 0 ? limb({ kind: s.p[q.owner].kind, act: ACTS[q.act], f: q.age, x: q.x, y: q.y, face: q.face }) : null);
export const waiting = (s: FightState, i: number) => s.shots.filter((q) => q.owner === i && shotOf(s, q).body && q.act === 0);
export const markers = (s: FightState, i: number) => s.shots.filter((q) => q.owner === i && shotOf(s, q).marker);

interface At { x?: number; y?: number; face?: number; act?: number }
export function spawn(s: FightState, i: number, d: Shot, emit: Emit, at: At = {}): Projectile {
  const f = s.p[i], o = s.p[1 - i], face = at.face ?? f.face, m = FIGHTERS[f.kind].mechanic;
  const x = at.x ?? (d.foe ? clampX(o.x + d.x) : f.x + face * d.x), y = at.y ?? d.y + (d.foe || d.marker ? 0 : f.y);
  let vx = face * d.vx; const vy = d.vy ?? 0;
  if (d.aim && vy < 0) vx = (o.x - x) / Math.max(1, y / -vy);
  // Only so many marks or shadows at once: the oldest makes room.
  if (d.marker || d.body) { const mine = d.marker ? markers(s, i) : waiting(s, i); if (mine.length >= (m.pips ?? 3)) mine[0].life = 0; }
  const q: Projectile = { id: s.nextId++, owner: i, kind: d.id!, x, y, vx, vy, face, act: at.act ?? 0, age: 0, life: d.life, n: 0, cd: 0 };
  s.shots.push(q); if (!d.marker) emit("shoot", i, x, y, d.id!, 1000 + q.id); return q;
}
/** Ends a shot, leaving behind whatever it turns into. */
export function burst(s: FightState, q: Projectile, emit: Emit) {
  const d = shotOf(s, q), list = FIGHTERS[s.p[q.owner].kind].shots; q.life = 0;
  const next = d.burst ? list.find((e) => e.name === d.burst) : undefined;
  if (next) { spawn(s, q.owner, next.shot, emit, { x: q.x + q.face * next.shot.x, y: next.shot.y, face: q.face }); emit("erupt", q.owner, q.x, next.shot.y, next.shot.id!, 3000 + q.id); }
}
export const eruptAll = (s: FightState, i: number, emit: Emit) => { for (const q of markers(s, i)) burst(s, q, emit); };
/** Shadows and doubles fade when their owner is struck. */
export const dispel = (s: FightState, i: number) => { for (const q of s.shots) if (q.owner === i && shotOf(s, q).body) q.life = 0; };

export function stepShots(s: FightState, emit: Emit) {
  for (const q of [...s.shots]) {
    if (q.life <= 0) continue;
    const d = shotOf(s, q), o = s.p[1 - q.owner]; q.age++; q.life--; if (q.cd > 0) q.cd--;
    if (d.body && q.act > 0) { const n = ACTS[q.act]; if (isAttack(n) && q.age === 0) emit("echo", q.owner, q.x, q.y + 46, q.act, 2000 + q.id); if (!isAttack(n) || q.age >= total(FIGHTERS[s.p[q.owner].kind].moves[n])) q.life = 0; else if (q.age >= 0) q.x = clampX(q.x + q.vx); continue; }
    if (d.ax) q.vx += q.face * d.ax;
    q.x += q.vx; q.y += q.vy;
    if (d.trap && q.age >= (d.arm ?? 0) && o.y < 20 && o.act !== "down" && Math.abs(o.x - q.x) < d.w / 2) burst(s, q, emit);
    else if (d.burst && !d.marker && (q.life <= 0 || (q.vy < 0 && q.y <= d.h / 2))) burst(s, q, emit);
  }
  // Barriers stop what the other side throws, until they break.
  for (const w of s.shots) {
    const wd = shotOf(s, w); if (!wd.wall || w.life <= 0) continue;
    for (const q of s.shots) { const d = shotOf(s, q); if (q.owner === w.owner || q.life <= 0 || d.wall || d.body || d.marker || d.foe || !q.vx) continue;
      if (hitTest(shotBox(w, wd), shotBox(q, d))) { emit("clash", -1, q.x, q.y, 0, q.id); q.life = 0; if (++w.n >= (wd.hits ?? 3)) w.life = 0; } }
  }
  // Energy shots of both players cancel out. An ultimate goes through a special.
  const clash = s.shots.filter((q) => q.life > 0 && shotOf(s, q).clash);
  for (const a of clash) for (const b of clash) if (a.owner < b.owner && a.life > 0 && b.life > 0 && hitTest(shotBox(a, shotOf(s, a)), shotBox(b, shotOf(s, b)))) { emit("clash", -1, (a.x + b.x) / 2, (a.y + b.y) / 2, 0, a.id); a.life = b.life = 0; }
  s.shots = s.shots.filter((q) => { const w = shotOf(s, q).w / 2; return q.life > 0 && q.x > -w - 20 && q.x < STAGE_W + w + 20; });
}
