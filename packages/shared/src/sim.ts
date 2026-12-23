/**
 * Deterministic fight simulation. The server runs it as the authority, the client runs
 * the same code to predict and replay, and practice mode runs it alone.
 * No Date, no Math.random, no DOM: state + inputs in, state + events out.
 */
import {
  ATTACK_MASK, GRAVITY, IN, INPUT_MASK, MAX_COMBO, MAX_ENERGY, MAX_ROUNDS, ROUNDS_TO_WIN, ROUND_SECONDS, SPECIAL_COST, STAGE_W, STUN_LIMIT, TICK_RATE, WALL,
} from "./constants.ts";
import type { Archetype, Box, FighterDef, Move, MoveId } from "./fighters.ts";
import { ARCHETYPES, FIGHTERS } from "./fighters.ts";

export const ACTS = ["idle", "fwd", "back", "crouch", "jump", "land", "block", "cblock", "lp", "hp", "lk", "hk", "clp", "chp", "clk", "chk", "jp", "jk", "sp", "hit", "chit", "air", "down", "getup", "dizzy", "ko", "win", "lose"] as const;
export type Act = (typeof ACTS)[number];
export const PHASES = ["intro", "fight", "ko", "over"] as const;
export type Phase = (typeof PHASES)[number];

export interface FighterState {
  kind: Archetype;
  x: number; y: number; vx: number; vy: number; face: number;
  act: Act; f: number;
  hp: number; en: number; stun: number;
  /** remaining hitstun / blockstun / dizzy / knockdown ticks */
  lock: number;
  inv: number;
  /** hits taken in the current combo */
  combo: number;
  /** hits landed by the current attack, and whether it touched the opponent */
  hits: number; touched: number;
  /** attack serial, used to identify events across replays */
  aid: number;
  prev: number; buf: number; bufT: number; guardT: number;
  wins: number;
}
export interface Projectile { id: number; owner: number; kind: number; x: number; y: number; vx: number; life: number }
export interface FightState {
  tick: number; phase: Phase; phaseT: number; clock: number; round: number;
  stop: number; roundWinner: number; winner: number; nextId: number;
  p: [FighterState, FighterState];
  shots: Projectile[];
}
export type EventType = "swing" | "hit" | "heavy" | "counter" | "block" | "just" | "ko" | "shoot" | "explode" | "clash" | "vanish" | "appear" | "quake" | "rise" | "jump" | "land" | "charge" | "dizzy" | "round" | "fight" | "roundEnd" | "matchEnd" | "timeup" | "down";
export interface FightEvent { type: EventType; p: number; id: number; x: number; y: number; n: number }

export const INTRO_TICKS = 130;
export const KO_TICKS = 190;
const BODY = 34;

const isAttack = (a: Act): a is MoveId => a in FIGHTERS.player1.moves;
const isAir = (a: Act) => a === "jump" || a === "jp" || a === "jk";
const actionable = (f: FighterState) => f.act === "idle" || f.act === "fwd" || f.act === "back" || f.act === "crouch" || ((f.act === "block" || f.act === "cblock") && f.lock === 0);
const total = (m: Move) => m.startup + m.active + m.recovery;
const clampX = (x: number) => Math.min(STAGE_W - WALL, Math.max(WALL, x));

function newFighter(kind: Archetype, side: number): FighterState {
  return { kind, x: STAGE_W / 2 + (side ? 80 : -80), y: 0, vx: 0, vy: 0, face: side ? -1 : 1, act: "idle", f: 0, hp: FIGHTERS[kind].hp, en: 0, stun: 0, lock: 0, inv: 0, combo: 0, hits: 0, touched: 0, aid: 0, prev: 0, buf: 0, bufT: 0, guardT: 99, wins: 0 };
}
export function createFight(a: Archetype, b: Archetype): FightState {
  return { tick: 0, phase: "intro", phaseT: 0, clock: ROUND_SECONDS * TICK_RATE, round: 1, stop: 0, roundWinner: -1, winner: -1, nextId: 1, p: [newFighter(a, 0), newFighter(b, 1)], shots: [] };
}
export const cloneFight = (s: FightState): FightState => ({ ...s, p: [{ ...s.p[0] }, { ...s.p[1] }], shots: s.shots.map((q) => ({ ...q })) });

function set(f: FighterState, act: Act) { f.act = act; f.f = 0; }

// ---------- boxes ----------
const world = (f: FighterState, b: Box): Box => ({ x: f.face > 0 ? f.x + b.x : f.x - b.x - b.w, y: f.y + b.y, w: b.w, h: b.h });
const hitTest = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function hurtboxes(f: FighterState): Box[] {
  if (f.inv > 0 || f.act === "down" || f.act === "getup" || f.act === "ko" || f.act === "win" || f.act === "lose") return [];
  const wide = f.kind === "titan" ? 6 : 0;
  const c = (w: number, h: number, y = 0) => world(f, { x: -(w + wide) / 2, y, w: w + wide, h });
  const low = f.act === "crouch" || f.act === "cblock" || f.act === "chit" || f.act === "clp" || f.act === "clk" || f.act === "chk";
  const out = [low ? c(40, 60) : f.y > 0 ? c(36, 72, 12) : c(36, 92)];
  // A limb that is out can itself be hit.
  const h = hitbox(f, true);
  if (h) out.push({ x: f.face > 0 ? h.x : h.x + h.w * 0.35, y: h.y + 3, w: h.w * 0.65, h: Math.max(4, h.h - 6) });
  return out;
}
export function hitbox(f: FighterState, ignoreSpent = false): Box | null {
  if (!isAttack(f.act)) return null;
  const m = FIGHTERS[f.kind].moves[f.act];
  if (!m.box || f.f < m.startup || f.f >= m.startup + m.active) return null;
  if (!ignoreSpent && f.hits >= maxHits(f)) return null;
  if (!ignoreSpent && f.kind === "phoenix" && f.act === "sp" && f.f < m.startup + f.hits * 6) return null;
  return world(f, m.box);
}
const maxHits = (f: FighterState) => (f.kind === "phoenix" && f.act === "sp" ? 3 : 1);
export const shotBox = (q: Projectile): Box => (q.kind === 0 ? { x: q.x - 13, y: q.y - 13, w: 26, h: 26 } : { x: q.x - 16, y: 0, w: 32, h: 30 });

// ---------- step ----------
export function stepFight(s: FightState, inputs: readonly [number, number], ev?: FightEvent[]): void {
  s.tick++;
  const emit = (type: EventType, p: number, x = 0, y = 0, n = 0, id = p >= 0 ? s.p[p].aid : s.round) => ev?.push({ type, p, id, x, y, n });
  const live = s.phase === "fight";

  for (let i = 0; i < 2; i++) {
    const f = s.p[i], bits = live ? inputs[i] & INPUT_MASK : 0, pressed = bits & ~f.prev;
    f.prev = inputs[i] & INPUT_MASK;
    if (pressed & ATTACK_MASK) { f.buf = pressed & ATTACK_MASK; f.bufT = 7; } else if (f.bufT > 0) f.bufT--;
    if (pressed & IN.BLOCK) f.guardT = 0; else if (f.guardT < 99) f.guardT++;
  }

  if (s.stop > 0) { s.stop--; return; }

  s.phaseT++;
  if (s.phase === "intro") {
    if (s.phaseT === 1) emit("round", -1, 0, 0, s.round);
    if (s.phaseT === INTRO_TICKS - 40) emit("fight", -1);
    if (s.phaseT >= INTRO_TICKS) { s.phase = "fight"; s.phaseT = 0; }
  } else if (s.phase === "fight") {
    s.clock--;
  }

  for (let i = 0; i < 2; i++) stepFighter(s, i, live ? inputs[i] & INPUT_MASK : 0, emit);
  pushApart(s);
  if (s.phase === "fight") { stepShots(s, emit); resolveHits(s, emit); }
  else s.shots.length = 0;
  roundFlow(s, emit);
}
type Emit = (type: EventType, p: number, x?: number, y?: number, n?: number, id?: number) => void;

function startAttack(s: FightState, i: number, bits: number, emit: Emit, minRank = 0): boolean {
  const f = s.p[i], d = FIGHTERS[f.kind];
  if (f.bufT <= 0) return false;
  const b = f.buf, air = f.y > 0, low = !!(bits & IN.DOWN);
  let id: MoveId | null = null;
  if (b & IN.SPECIAL && !air && f.en >= SPECIAL_COST) id = "sp";
  else if (b & IN.HK) id = air ? "jk" : low ? "chk" : "hk";
  else if (b & IN.HP) id = air ? "jp" : low ? "chp" : "hp";
  else if (b & IN.LK) id = air ? "jk" : low ? "clk" : "lk";
  else if (b & IN.LP) id = air ? "jp" : low ? "clp" : "lp";
  if (!id) return false;
  // Chains: light into a different light, light into heavy, anything into special.
  if (minRank && !(d.moves[id].rank > minRank || (minRank === 1 && d.moves[id].rank === 1 && id !== f.act))) return false;
  if (id === "sp") f.en -= SPECIAL_COST;
  f.bufT = 0; f.hits = 0; f.touched = 0; f.aid++;
  if (!air) { f.vx = 0; faceOpponent(s, i); }
  set(f, id);
  emit(id === "sp" ? "charge" : "swing", i, f.x, f.y + 60, d.moves[id].rank);
  return true;
}
function faceOpponent(s: FightState, i: number) { const f = s.p[i], o = s.p[1 - i]; if (o.x !== f.x) f.face = o.x > f.x ? 1 : -1; }

function stepFighter(s: FightState, i: number, bits: number, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i], d = FIGHTERS[f.kind];
  f.f++;
  if (f.inv > 0) f.inv--;
  if (s.phase === "fight") {
    f.en = Math.min(MAX_ENERGY, f.en + 0.035 * d.energyMul);
    if (f.act !== "hit" && f.act !== "chit" && f.act !== "air" && f.act !== "dizzy") f.stun = Math.max(0, f.stun - 0.22);
  }

  // Stunned states run on a timer.
  if (f.act === "hit" || f.act === "chit" || f.act === "dizzy") {
    f.vx *= 0.86;
    if (--f.lock <= 0) {
      f.lock = 0; f.combo = 0;
      if (f.act !== "dizzy" && f.stun >= STUN_LIMIT) { f.stun = 0; set(f, "dizzy"); f.lock = 105; emit("dizzy", i, f.x, 100, 0, s.tick >> 4); }
      else set(f, "idle");
    }
  } else if ((f.act === "block" || f.act === "cblock") && f.lock > 0) {
    f.vx *= 0.84; f.lock--;
    const next: Act = bits & IN.DOWN ? "cblock" : "block";
    if (f.act !== next) f.act = next;
  } else if (f.act === "down") {
    f.vx *= 0.8;
    if (--f.lock <= 0) set(f, "getup");
  } else if (f.act === "getup") {
    f.vx = 0;
    if (f.f >= 20) { f.combo = 0; f.inv = 14; if (f.stun >= STUN_LIMIT) { f.stun = 0; f.inv = 0; set(f, "dizzy"); f.lock = 105; emit("dizzy", i, f.x, 100, 0, s.tick >> 4); } else set(f, "idle"); }
  } else if (f.act === "land") {
    f.vx *= 0.6;
    if (--f.lock <= 0) set(f, "idle");
  } else if (isAttack(f.act)) {
    const m = d.moves[f.act];
    if (f.act === "sp") stepSpecial(s, i, m, emit);
    else if (f.y <= 0) f.vx *= 0.7;
    if (f.touched && f.y <= 0 && m.rank < 3 && startAttack(s, i, bits, emit, m.rank)) { /* cancelled into the next move */ }
    else if (f.y <= 0 && f.f >= total(m) && isAttack(f.act)) set(f, "idle");
  } else if (f.act === "win" || f.act === "lose" || f.act === "ko" || f.act === "air") {
    if (f.y <= 0) f.vx *= 0.85;
  } else if (f.act === "jump") {
    startAttack(s, i, bits, emit);
  }

  if (actionable(f)) {
    faceOpponent(s, i);
    if (!startAttack(s, i, bits, emit)) {
      const dir = (bits & IN.RIGHT ? 1 : 0) - (bits & IN.LEFT ? 1 : 0);
      let next: Act;
      if (bits & IN.BLOCK) { next = bits & IN.DOWN ? "cblock" : "block"; f.vx = 0; }
      else if (bits & IN.UP) { next = "jump"; f.vy = d.jump; f.vx = dir * d.walk * 1.25; f.y = 0.01; emit("jump", i, f.x, 0, 0, s.tick >> 3); }
      else if (bits & IN.DOWN) { next = "crouch"; f.vx = 0; }
      else if (dir) { next = dir === f.face ? "fwd" : "back"; f.vx = dir * d.walk * (dir === f.face ? 1 : 0.8); }
      else { next = "idle"; f.vx = 0; }
      if (next !== f.act) set(f, next);
    }
  }

  // Physics.
  f.x = clampX(f.x + f.vx);
  if (f.y > 0 || f.vy > 0) {
    f.y += f.vy; f.vy -= GRAVITY;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0;
      if (f.act === "air" || f.act === "ko") {
        emit("down", i, f.x, 0, 0, s.tick >> 3);
        if (f.act === "air") { set(f, f.hp <= 0 ? "ko" : "down"); f.lock = 34; }
      } else if (isAir(f.act)) { f.vx = 0; set(f, "land"); f.lock = 4; emit("land", i, f.x, 0, 0, s.tick >> 3); }
      else if (f.act === "sp") { f.vx = 0; set(f, "land"); f.lock = 22; emit("land", i, f.x, 0, 0, s.tick >> 3); }
    }
  }
  void o;
}

function stepSpecial(s: FightState, i: number, m: Move, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i];
  switch (FIGHTERS[f.kind].special.kind) {
    case "nova":
      f.vx = 0;
      if (f.f === m.startup) { s.shots.push({ id: s.nextId++, owner: i, kind: 0, x: f.x + f.face * 42, y: 62, vx: f.face * 6.2, life: 110 }); f.vx = -f.face * 1.6; emit("shoot", i, f.x + f.face * 42, 62); }
      break;
    case "void":
      f.vx = 0;
      if (f.f === 5) emit("vanish", i, f.x, 46);
      if (f.f >= 5 && f.f < 17) f.inv = 1;
      if (f.f === 14) {
        const behind = o.x - o.face * 40;
        f.x = clampX(Math.abs(clampX(behind) - o.x) < 20 ? o.x + o.face * 40 : behind);
        faceOpponent(s, i); emit("appear", i, f.x, 46);
      }
      break;
    case "quake":
      f.vx = f.f > 8 && f.f < m.startup ? f.face * 1.4 : 0;
      if (f.f === m.startup) { s.shots.push({ id: s.nextId++, owner: i, kind: 1, x: f.x + f.face * 46, y: 0, vx: f.face * 5, life: 46 }); emit("quake", i, f.x + f.face * 40, 0); }
      break;
    case "inferno":
      if (f.f < m.startup + 3) f.inv = 1;
      if (f.f === m.startup) { f.vy = 9.6; f.y = 0.01; f.vx = f.face * 1.8; emit("rise", i, f.x, 40); }
      break;
  }
}

function pushApart(s: FightState) {
  const [a, b] = s.p, solid = (f: FighterState) => f.act !== "down" && f.act !== "ko" && f.act !== "air" && !(f.act === "sp" && f.inv > 0);
  const w = BODY + (a.kind === "titan" ? 4 : 0) + (b.kind === "titan" ? 4 : 0), dx = b.x - a.x;
  if (!solid(a) || !solid(b) || Math.abs(a.y - b.y) > 62 || Math.abs(dx) >= w) return;
  const dir = dx === 0 ? (a.face > 0 ? 1 : -1) : Math.sign(dx), gap = (w - Math.abs(dx)) / 2;
  const ax = clampX(a.x - dir * gap), bx = clampX(b.x + dir * gap);
  // If one side is against the wall the other takes the rest of the push.
  a.x = clampX(bx - dir * w === ax ? ax : Math.abs(bx - ax) < w && bx !== b.x + dir * gap ? bx - dir * w : ax);
  b.x = clampX(Math.abs(bx - a.x) < w ? a.x + dir * w : bx);
}

function stepShots(s: FightState, emit: Emit) {
  for (const q of s.shots) { q.x += q.vx; q.life--; }
  const energy = s.shots.filter((q) => q.kind === 0);
  if (energy.length === 2 && energy[0].owner !== energy[1].owner && hitTest(shotBox(energy[0]), shotBox(energy[1]))) {
    emit("clash", -1, (energy[0].x + energy[1].x) / 2, 62, 0, energy[0].id); energy[0].life = energy[1].life = 0;
  }
  s.shots = s.shots.filter((q) => q.life > 0 && q.x > -20 && q.x < STAGE_W + 20);
}

interface Pending { from: number; move: Move; shot?: Projectile; hx: number; hy: number }
function resolveHits(s: FightState, emit: Emit) {
  const list: Pending[] = [];
  for (let i = 0; i < 2; i++) {
    const target = hurtboxes(s.p[1 - i]);
    if (!target.length) continue;
    const mine = hitbox(s.p[i]);
    const t = mine && target.find((b) => hitTest(mine, b));
    if (mine && t) list.push({ from: i, move: FIGHTERS[s.p[i].kind].moves[s.p[i].act as MoveId], ...contact(mine, t) });
    for (const q of s.shots) {
      if (q.owner !== i) continue;
      const qb = shotBox(q), h = target.find((b) => hitTest(qb, b));
      if (h) { list.push({ from: i, move: FIGHTERS[s.p[i].kind].moves.sp, shot: q, ...contact(qb, h) }); break; }
    }
  }
  // Collected first, applied second, so a trade hits both players.
  const before: [FighterState, FighterState] = [{ ...s.p[0] }, { ...s.p[1] }];
  for (const h of list) applyHit(s, h, before[1 - h.from], emit);
}
const contact = (a: Box, b: Box) => ({ hx: (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2, hy: (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2 });

function applyHit(s: FightState, { from, move, shot, hx, hy }: Pending, was: FighterState, emit: Emit) {
  const a = s.p[from], v = s.p[1 - from], ad: FighterDef = FIGHTERS[a.kind], vd = FIGHTERS[v.kind];
  const dir = shot ? Math.sign(shot.vx) : v.x === a.x ? a.face : Math.sign(v.x - a.x);
  const uid = shot ? 100000 + shot.id : a.aid * 10 + a.hits;
  if (shot) { shot.life = 0; s.shots = s.shots.filter((q) => q !== shot); emit("explode", from, hx, hy, shot.kind, uid); }
  else { a.hits++; a.touched = 1; }

  const guarding = (was.act === "block" || was.act === "cblock") && was.y <= 0 && was.face === -dir;
  const height = shot?.kind === 1 ? "low" : move.height;
  if (guarding && !(height === "low" && was.act !== "cblock") && !(height === "high" && was.act === "cblock")) {
    const just = was.guardT <= 7;
    v.lock = just ? Math.max(3, move.blockstun >> 1) : move.blockstun;
    v.f = 0; v.vx = dir * move.push * (just ? 0.4 : 0.85);
    if (!just) v.hp = Math.max(1, v.hp - (move.rank === 3 ? move.damage * 0.15 : 0));
    v.en = Math.min(MAX_ENERGY, v.en + (just ? 10 : 2.5) * vd.energyMul);
    a.en = Math.min(MAX_ENERGY, a.en + 1.5);
    if (!shot && (v.x <= WALL + 1 || v.x >= STAGE_W - WALL - 1)) a.vx = -dir * move.push * 0.8;
    s.stop = 5;
    emit(just ? "just" : "block", from, hx, hy, move.rank, uid);
    return;
  }

  const m = isAttack(was.act) ? vd.moves[was.act] : null;
  const counter = !!m && was.f < m.startup + m.active && !shot;
  const armored = was.kind === "titan" && was.act === "sp" && was.f < vd.moves.sp.startup + 2 && move.rank < 3;
  const scale = Math.max(0.35, 1 - 0.11 * v.combo);
  const dmg = move.damage * ad.damageMul * scale * (counter ? 1.25 : 1) * (1.12 - vd.stats.defense * 0.02);
  v.hp = Math.max(0, v.hp - (armored ? dmg * 0.6 : dmg));
  a.en = Math.min(MAX_ENERGY, a.en + (move.rank === 3 ? 0 : dmg * 1.25 * ad.energyMul));
  v.en = Math.min(MAX_ENERGY, v.en + dmg * 0.8 * vd.energyMul);
  s.stop = move.rank === 1 ? 5 : move.rank === 2 ? 8 : 10;
  emit(counter ? "counter" : move.rank === 1 ? "hit" : "heavy", from, hx, hy, v.combo + 1, uid);
  if (armored && v.hp > 0) return;

  v.combo++; v.stun += move.stun;
  v.f = 0;
  const airborne = was.y > 0, dead = v.hp <= 0, juggled = v.combo >= MAX_COMBO;
  if (airborne || move.launch || dead || juggled) {
    v.act = "air"; v.lock = 0; v.y = Math.max(v.y, 0.01);
    v.vy = dead ? 6.4 : Math.max(move.launch ?? 0, airborne ? 4.6 : 3.6) * (airborne ? 0.72 : 1);
    v.vx = dir * Math.max(2.2, move.push * 0.6) * (dead ? 1.3 : 1);
    if (juggled) v.inv = 60;
  } else {
    v.act = was.act === "crouch" || was.act === "cblock" || was.act === "chit" || was.act === "clp" || was.act === "clk" ? "chit" : "hit";
    v.lock = move.hitstun + (counter ? 6 : 0);
    v.vx = dir * move.push;
  }
  if (!shot && !airborne && (v.x <= WALL + 1 || v.x >= STAGE_W - WALL - 1)) a.vx = -dir * move.push * 0.9;
  if (dead) { s.stop = 18; emit("ko", from, hx, hy, 0, s.round); }
}

function roundFlow(s: FightState, emit: Emit) {
  const [a, b] = s.p;
  if (s.phase === "fight") {
    const dead = a.hp <= 0 || b.hp <= 0;
    if (!dead && s.clock > 0) return;
    const ra = a.hp / FIGHTERS[a.kind].hp, rb = b.hp / FIGHTERS[b.kind].hp;
    s.roundWinner = Math.abs(ra - rb) < 1e-6 ? -1 : ra > rb ? 0 : 1;
    if (!dead) emit("timeup", -1);
    if (s.roundWinner >= 0) s.p[s.roundWinner].wins++;
    s.phase = "ko"; s.phaseT = 0; s.shots.length = 0;
    return;
  }
  if (s.phase !== "ko") return;
  if (s.phaseT === 70) emit("roundEnd", s.roundWinner, 0, 0, 0, s.round);
  for (let i = 0; i < 2; i++) {
    const f = s.p[i];
    if (s.phaseT < 60 || f.y > 0 || f.hp <= 0 || f.act === "win" || f.act === "lose") continue;
    f.vx = 0; f.lock = 0; set(f, i === s.roundWinner ? "win" : "lose");
  }
  if (s.phaseT < KO_TICKS) return;
  const done = a.wins >= ROUNDS_TO_WIN || b.wins >= ROUNDS_TO_WIN || s.round >= MAX_ROUNDS;
  if (done) {
    s.winner = a.wins === b.wins ? -1 : a.wins > b.wins ? 0 : 1;
    s.phase = "over"; s.phaseT = 0; emit("matchEnd", s.winner, 0, 0, 0, 0);
    return;
  }
  s.round++; s.phase = "intro"; s.phaseT = 0; s.clock = ROUND_SECONDS * TICK_RATE; s.roundWinner = -1;
  for (let i = 0; i < 2; i++) {
    const { wins, en, aid, prev, kind } = s.p[i];
    s.p[i] = { ...newFighter(kind, i), wins, en, aid, prev };
  }
}

// ---------- compact wire format ----------
const FK = ["x", "y", "vx", "vy", "face", "f", "hp", "en", "stun", "lock", "inv", "combo", "hits", "touched", "aid", "prev", "buf", "bufT", "guardT", "wins"] as const;
const PK = ["id", "owner", "kind", "x", "y", "vx", "life"] as const;
export type PackedFight = number[];
export function packFight(s: FightState): PackedFight {
  const o: number[] = [s.tick, PHASES.indexOf(s.phase), s.phaseT, s.clock, s.round, s.stop, s.roundWinner, s.winner, s.nextId];
  for (const f of s.p) { o.push(ARCHETYPES.indexOf(f.kind), ACTS.indexOf(f.act)); for (const k of FK) o.push(f[k]); }
  for (const q of s.shots) for (const k of PK) o.push(q[k]);
  return o;
}
export function unpackFight(o: PackedFight): FightState {
  let i = 0;
  const s = { tick: o[i++], phase: PHASES[o[i++]], phaseT: o[i++], clock: o[i++], round: o[i++], stop: o[i++], roundWinner: o[i++], winner: o[i++], nextId: o[i++] } as FightState;
  const f = () => { const r = { kind: ARCHETYPES[o[i++]], act: ACTS[o[i++]] } as FighterState; for (const k of FK) r[k] = o[i++]; return r; };
  s.p = [f(), f()]; s.shots = [];
  while (i < o.length) { const q = {} as Projectile; for (const k of PK) q[k] = o[i++]; s.shots.push(q); }
  return s;
}
