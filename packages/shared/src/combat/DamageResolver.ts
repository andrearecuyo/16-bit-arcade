import type { Move, MoveId, Shot } from "../abilities.ts";
import { MAX_ENERGY, STAGE_W, WALL } from "../constants.ts";
import type { Box } from "../fighters.ts";
import { ACTS, clampX, defOf, moveOf, set, type Emit, type FightState, type FighterState, type Projectile } from "./FighterBase.ts";
import { contact, hitbox, maxHits } from "./HitboxManager.ts";
import { hitTest, hurtboxes } from "./HurtboxManager.ts";
import { bodyBox, burst, dispel, shotBox, shotMove, shotOf, spawn } from "./ProjectileManager.ts";
import { comboOver, scaling } from "./ComboManager.ts";
import { add, bonusOf, drain, gain, taken } from "./CombatResourceManager.ts";
import { addStun, inflict } from "./StatusEffectManager.ts";
import { startFinish } from "./UltimateManager.ts";

interface Pending { from: number; id: MoveId; move: Move; shot?: Projectile; def?: Shot; last: boolean; hx: number; hy: number }
export function resolveHits(s: FightState, emit: Emit) {
  const list: Pending[] = [];
  for (let i = 0; i < 2; i++) {
    const me = s.p[i], target = hurtboxes(s.p[1 - i]);
    if (!target.length) continue;
    const touch = (b: Box) => target.find((t) => hitTest(b, t));
    const mine = hitbox(me), t = mine && touch(mine);
    if (mine && t) list.push({ from: i, id: me.act as MoveId, move: moveOf(me)!, last: me.hits + 1 >= maxHits(me), ...contact(mine, t, me.face) });
    for (const q of s.shots) {
      if (q.owner !== i || q.life <= 0) continue;
      const def = shotOf(s, q); if (def.marker || (def.wall && !def.dmg) || q.cd > 0 || q.age < (def.arm ?? 0) || q.n >= (def.hits ?? 1)) continue;
      const qb = def.body ? bodyBox(s, q) : shotBox(q, def), h = qb && touch(qb);
      if (!h) continue;
      const id = def.body ? (ACTS[q.act] as MoveId) : defOf(me).shots[q.kind].move;
      list.push({ from: i, id, move: def.body ? defOf(me).moves[id] : shotMove(s, q), shot: q, def, last: q.n + 1 >= (def.hits ?? 1), ...contact(qb!, h) }); break;
    }
  }
  // Collected first, applied second, so a trade hits both players.
  const before: [FighterState, FighterState] = [{ ...s.p[0] }, { ...s.p[1] }];
  for (const h of list) if (s.p[1 - h.from].act !== "held" && s.p[1 - h.from].act !== "fin" && !comboOver(s.p[1 - h.from].combo)) applyHit(s, h, before[1 - h.from], emit);
}

/** An answered strike. Returns true when the hit is over, false when part of it still gets through. */
function answer(s: FightState, { from, move, shot, hx, hy }: Pending, was: FighterState, uid: number, emit: Emit): number | null {
  const a = s.p[from], i = 1 - from, v = s.p[i], w = moveOf(was);
  if (!w || move.rank >= 4) return null;
  const c = w.cues?.find((x) => x.do === "counter" && was.f >= x.at && was.f <= x.to && (x.need === undefined || was.res >= x.need) && (x.stance === undefined || was.st === x.stance));
  if (!c || c.do !== "counter" || (shot && !c.shots)) return null;
  if (c.gain) add(s, i, c.gain, emit); gain(s, i, "counter", emit);
  emit("parry", i, hx, hy, 0, uid);
  const share = c.take ?? 0;
  if (c.reflect) a.hp = Math.max(1, a.hp - move.damage * c.reflect);
  if (c.shot) spawn(s, i, c.shot, emit);
  // The counter has done its work: it cannot catch a second strike.
  v.f = Math.max(v.f, (w.cues!.find((x) => x.do === "counter") as { to: number }).to + 1); v.inv = 8; v.hits = 0;
  if (shot) { shot.life = 0; return share; }
  if (c.hop) { v.vx = -v.face * c.hop; v.vy = 4; v.y = 0.01; return share; }
  if (c.blink !== undefined) { v.x = clampX(a.x - a.face * c.blink); v.face = a.x > v.x ? 1 : -1; emit("appear", i, v.x, 46, 0, uid); }
  v.f = Math.max(v.f, w.startup - 1);
  a.act = "hit"; a.f = 0; a.lock = c.hold ?? 30; a.vx = 0; a.y = 0; a.vy = 0; a.hold = 0; s.stop = 12;
  return share;
}

function applyHit(s: FightState, p: Pending, was: FighterState, emit: Emit) {
  const { from, id, move, shot, def, last, hx, hy } = p;
  const a = s.p[from], v = s.p[1 - from], ad = defOf(a), vd = defOf(v), body = !!def?.body;
  const dir = shot?.vx && !body ? Math.sign(shot.vx) : v.x === a.x ? a.face : Math.sign(v.x - (shot && body ? shot.x : a.x)) || a.face;
  const uid = shot ? 100000 + shot.id * 16 + shot.n : a.aid * 10 + a.hits;
  const drag = def?.pull ? Math.sign(shot!.x - v.x) * Math.min(1, Math.abs(shot!.x - v.x) / 12) : move.pull ? -dir : dir;
  if (shot) { shot.n++; shot.cd = def!.every ?? 0; if (last && !body) { if (def!.burst) burst(s, shot, emit); shot.life = Math.min(shot.life, def!.foe || !shot.vx ? 10 : 0); emit("explode", from, hx, hy, shot.kind, uid); s.shots = s.shots.filter((q) => q.life > 0); } }
  else { a.hits++; a.touched = 1; }

  const share = answer(s, p, was, uid, emit);
  if (share !== null) { if (share > 0) v.hp = Math.max(1, v.hp - move.damage * share * ad.damageMul); return; }

  const guarding = (was.act === "block" || was.act === "cblock") && was.y <= 0 && (was.face === -dir || !!def?.foe);
  const height = def?.height ?? (shot && !body ? "mid" : move.height);
  if (guarding && !(height === "low" && was.act !== "cblock") && !(height === "high" && was.act === "cblock")) {
    const just = was.guardT <= 7;
    v.lock = just ? Math.max(3, move.blockstun >> 1) : move.blockstun;
    v.f = 0; v.vx = drag * move.push * (just ? 0.4 : 0.85);
    if (!just) v.hp = Math.max(1, v.hp - (move.rank >= 3 ? move.damage * (def?.dmg ?? 1) * 0.12 : 0));
    v.en = Math.min(MAX_ENERGY, v.en + (just ? 10 : 2.5) * vd.energyMul);
    a.en = Math.min(MAX_ENERGY, a.en + 1.5);
    gain(s, 1 - from, just ? "just" : "block", emit);
    if (!shot && (v.x <= WALL + 1 || v.x >= STAGE_W - WALL - 1)) a.vx = -dir * move.push * 0.8;
    s.stop = last ? 5 : 2;
    emit(just ? "just" : "block", from, hx, hy, move.rank, uid);
    return;
  }

  const m = moveOf(was);
  const counter = !!m && was.f < m.startup + m.active && !shot;
  const cued = !!m?.cues?.some((c) => c.do === "armor" && was.f >= c.at && was.f <= c.to), mass = !!bonusOf(was).armor && !!m && m.rank === 2 && was.y <= 0 && was.f < m.startup + m.active;
  const armored = (cued || mass) && move.rank < 3;
  const bonus = bonusOf(a), shield = v.shield > 0 ? 0.6 : 1;
  const dmg = move.damage * (def?.dmg ?? 1) * (move.rank >= 3 ? ad.specialMul * (bonus.special ?? 1) : ad.damageMul * (bonus.dmg ?? 1)) * scaling(v.combo) * (counter ? 1.25 : 1) * taken(v, a, move) * shield;
  v.hp = Math.max(0, v.hp - (armored ? dmg * 0.6 : dmg));
  if (move.drain) drain(s, from, dmg * move.drain, emit);
  a.en = Math.min(MAX_ENERGY, a.en + (move.rank >= 3 ? 0 : dmg * 1.25 * ad.energyMul));
  v.en = Math.min(MAX_ENERGY, v.en + dmg * 0.8 * vd.energyMul);
  s.stop = !last ? 3 : move.rank === 1 ? 5 : move.rank === 2 ? 8 : move.rank < 3 ? 7 : 10;
  emit(counter ? "counter" : move.rank === 1 ? "hit" : "heavy", from, hx, hy, v.combo + 1, uid);
  // What the hit earns each side.
  gain(s, from, "hit", emit); if (id === "lk" || id === "hk" || id === "jk" || id === "clk" || id === "chk") gain(s, from, "kick", emit);
  if (was.y > 0 || a.y > 0) gain(s, from, "airhit", emit); if (v.combo > 0) gain(s, from, "chain", emit); if (counter) gain(s, from, "counter", emit);
  gain(s, 1 - from, armored ? "armored" : "hurt", emit);
  if (armored && v.hp > 0) return;
  if (!body) dispel(s, 1 - from);
  v.ice = 0; if (v.hold) { v.hold = 0; if (a.act === "held") { set(a, "idle"); } }

  if (move.rank === 4 && v.hp > 0) { startFinish(s, from, emit); return; }

  v.combo++; addStun(v, move.stun);
  v.f = 0;
  const froze = !!(move.chill || move.freeze || move.jam) && inflict(s, 1 - from, move, emit);
  const airborne = was.y > 0, dead = v.hp <= 0, juggled = comboOver(v.combo);
  if (airborne || (move.launch && last) || dead || juggled) {
    v.act = "air"; v.lock = 0; v.y = Math.max(v.y, 0.01);
    v.vy = dead ? 6.4 : !last ? 2.6 : Math.max(move.launch ?? 0, airborne ? 4.6 : 3.6) * (airborne ? 0.72 : 1);
    v.vx = dead ? dir * 3.2 : !last || def?.pull || move.pull ? drag * move.push * 0.5 : dir * Math.max(2.2, move.push * 0.6);
    if (juggled) v.inv = 60;
  } else {
    v.act = was.act === "crouch" || was.act === "cblock" || was.act === "chit" || was.act === "clp" || was.act === "clk" ? "chit" : "hit";
    v.lock = froze ? v.ice : move.hitstun + (counter ? 6 : 0);
    v.vx = froze ? 0 : drag * move.push;
  }
  if (!shot && !airborne && (v.x <= WALL + 1 || v.x >= STAGE_W - WALL - 1)) a.vx = -dir * move.push * 0.9;
  if (dead) { s.stop = 18; emit("ko", from, hx, hy, 0, s.round); }
}

