/**
 * Deterministic fight simulation. The server runs it as the authority, the client runs
 * the same code to predict and replay, and practice mode runs it alone.
 * No Date, no Math.random, no DOM: state + inputs in, state + events out.
 * The systems live in combat/, what makes each fighter different lives in characters/<id>/.
 */
import { ATTACK_MASK, IN, INPUT_MASK, MAX_ROUNDS, ROUNDS_TO_WIN, ROUND_SECONDS, STAGE_W, TICK_RATE, WALL } from "./constants.ts";
import { FIGHTERS } from "./fighters.ts";
import type { Archetype } from "./roster.ts";
import { clampX, heavyBuild, newFighter, set, type Emit, type FightEvent, type FightState, type FighterState } from "./combat/FighterBase.ts";
import { stepFighter } from "./combat/CharacterStateMachine.ts";
import { stepShots } from "./combat/ProjectileManager.ts";
import { resolveHits } from "./combat/DamageResolver.ts";

export const INTRO_TICKS = 130;
export const KO_TICKS = 190;
const BODY = 38;

export function createFight(a: Archetype, b: Archetype): FightState {
  return { tick: 0, phase: "intro", phaseT: 0, clock: ROUND_SECONDS * TICK_RATE, round: 1, stop: 0, roundWinner: -1, winner: -1, nextId: 1, p: [newFighter(a, 0), newFighter(b, 1)], shots: [] };
}
export const cloneFight = (s: FightState): FightState => ({ ...s, p: [{ ...s.p[0] }, { ...s.p[1] }], shots: s.shots.map((q) => ({ ...q })) });

export function stepFight(s: FightState, inputs: readonly [number, number], ev?: FightEvent[]): void {
  s.tick++;
  const emit: Emit = (type, p, x = 0, y = 0, n = 0, id = p >= 0 ? s.p[p].aid : s.round) => void ev?.push({ type, p, id, x, y, n });
  const live = s.phase === "fight", pressedBy = [0, 0];

  for (let i = 0; i < 2; i++) {
    const f = s.p[i], bits = live ? inputs[i] & INPUT_MASK : 0, pressed = (pressedBy[i] = bits & ~f.prev);
    f.prev = inputs[i] & INPUT_MASK;
    if (pressed & ATTACK_MASK) { f.buf = pressed & ATTACK_MASK; f.bufT = 7; } else if (f.bufT > 0) f.bufT--;
    if (pressed & IN.BLOCK) f.guardT = 0; else if (f.guardT < 99) f.guardT++;
    if (f.tapT > 0) f.tapT--;
    const tap = pressed & IN.RIGHT ? 1 : pressed & IN.LEFT ? -1 : 0;
    if (tap) { f.run = f.tapT > 0 && f.tapD === tap ? tap : 0; f.tapT = 13; f.tapD = tap; }
    if (!(bits & (f.run > 0 ? IN.RIGHT : IN.LEFT))) f.run = 0;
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

  for (let i = 0; i < 2; i++) stepFighter(s, i, live ? inputs[i] & INPUT_MASK : 0, pressedBy[i], emit);
  pushApart(s);
  if (s.phase === "fight") { stepShots(s, emit); resolveHits(s, emit); }
  else s.shots.length = 0;
  roundFlow(s, emit);
}

function pushApart(s: FightState) {
  const [a, b] = s.p, solid = (f: FighterState) => !["down", "ko", "air", "held", "fin"].includes(f.act) && !(f.inv > 0 && (FIGHTERS[f.kind].moves[f.act as "sp"]?.rank ?? 0) >= 2.5);
  const w = BODY + (heavyBuild(a) ? 5 : 0) + (heavyBuild(b) ? 5 : 0), dx = b.x - a.x;
  if (!solid(a) || !solid(b) || Math.abs(a.y - b.y) > 62 || Math.abs(dx) >= w) return;
  const dir = dx === 0 ? (a.face > 0 ? 1 : -1) : Math.sign(dx), gap = (w - Math.abs(dx)) / 2;
  const ax = clampX(a.x - dir * gap), bx = clampX(b.x + dir * gap);
  // If one side is against the wall the other takes the rest of the push.
  a.x = clampX(bx - dir * w === ax ? ax : Math.abs(bx - ax) < w && bx !== b.x + dir * gap ? bx - dir * w : ax);
  b.x = clampX(Math.abs(bx - a.x) < w ? a.x + dir * w : bx);
}

function roundFlow(s: FightState, emit: Emit) {
  const [a, b] = s.p;
  if (s.phase === "fight") {
    const dead = a.hp <= 0 || b.hp <= 0;
    // A finishing scene or a throw plays out before the round is called.
    if ((!dead && s.clock > 0) || a.hold || b.hold) return;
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

export * from "./combat/FighterBase.ts";
export * from "./combat/HitboxManager.ts";
export * from "./combat/HurtboxManager.ts";
export * from "./combat/ProjectileManager.ts";
export * from "./combat/CharacterAbilityManager.ts";
export * from "./combat/CombatResourceManager.ts";
export * from "./combat/ComboManager.ts";
export * from "./combat/StatusEffectManager.ts";
export * from "./combat/UltimateManager.ts";
