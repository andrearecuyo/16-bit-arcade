import { GRAVITY, IN, STAGE_W, WALL } from "../constants.ts";
import { TECHS, type Bonus, type Move, type MoveId, type TechId } from "../abilities.ts";
import { FIGHTERS } from "../fighters.ts";
import { ARCHETYPES, type Archetype } from "../roster.ts";

/** The state every fighter is made of. Plain numbers only, so the server can send it and a client can rewind it. */
export const ACTS = ["idle", "fwd", "back", "run", "crouch", "jump", "land", "block", "cblock", "lp", "hp", "lk", "hk", "clp", "chp", "clk", "chk", "jp", "jk", ...TECHS, "mech", "sp", "ult", "fin", "hit", "chit", "held", "air", "down", "getup", "dizzy", "ko", "win", "lose"] as const;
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
  /** double tap forward to run */
  tapT: number; tapD: number; run: number;
  wins: number;
  /** the fighter's own resource (0 to 100), its stance or burst state, that state's timer, and ticks since the last gain */
  res: number; st: number; stT: number; calm: number;
  /** recharge of the six techniques and of the mechanic's action */
  c1: number; c2: number; c3: number; c4: number; c5: number; c6: number; cm: number;
  /** cold stacks, ticks until they melt, ticks frozen, ticks safe from the next freeze */
  chill: number; chillT: number; ice: number; iceSafe: number;
  jam: number; shield: number;
  /** ticks during which stun cannot build up again */
  tough: number;
  /** jumps, dashes and techniques already used in this jump */
  air: number;
  /** 1 while holding the opponent, and the scene's anchor while a finish plays */
  hold: number; anchor: number;
  /** the attack this fighter has studied, how often it was seen, and the last attack serial counted */
  seen: number; seenN: number; seenA: number;
  /** health won back this round */
  healed: number;
  /** ticks since last being stunned or knocked down: a combo ends after a few of these */
  free: number;
}
/** `kind` is its place in the owner's list of shots. `act` is what a double is doing, -1 for everything else. */
export interface Projectile { id: number; owner: number; kind: number; x: number; y: number; vx: number; vy: number; face: number; act: number; age: number; life: number; n: number; cd: number }
export interface FightState {
  tick: number; phase: Phase; phaseT: number; clock: number; round: number;
  stop: number; roundWinner: number; winner: number; nextId: number;
  p: [FighterState, FighterState];
  shots: Projectile[];
}
export type EventType = "swing" | "hit" | "heavy" | "counter" | "block" | "just" | "ko" | "shoot" | "ult" | "dash" | "parry" | "explode" | "clash" | "vanish" | "appear" | "quake" | "rise" | "jump" | "land" | "charge" | "dizzy" | "round" | "fight" | "roundEnd" | "matchEnd" | "timeup" | "down"
  | "tech" | "mech" | "burst" | "chill" | "freeze" | "grab" | "throw" | "escape" | "erupt" | "echo" | "shield" | "jam" | "heal" | "level" | "finish" | "beat";
export interface FightEvent { type: EventType; p: number; id: number; x: number; y: number; n: number }
export type Emit = (type: EventType, p: number, x?: number, y?: number, n?: number, id?: number) => void;

export const isAttack = (a: Act): a is MoveId => a in FIGHTERS.player1.moves;
export const isTech = (a: string): a is TechId => a.length === 2 && a[0] === "t";
export const isAir = (a: Act) => a === "jump" || a === "jp" || a === "jk";
export const actionable = (f: FighterState) => f.act === "idle" || f.act === "run" || f.act === "fwd" || f.act === "back" || f.act === "crouch" || ((f.act === "block" || f.act === "cblock") && f.lock === 0);
export const hurting = (f: FighterState) => f.act === "hit" || f.act === "chit" || f.act === "air" || f.act === "dizzy" || f.act === "held";
export const total = (m: Move) => m.startup + m.active + m.recovery;
export const clampX = (x: number) => Math.min(STAGE_W - WALL, Math.max(WALL, x));
export const defOf = (f: FighterState) => FIGHTERS[f.kind];
export const moveOf = (f: FighterState): Move | null => (isAttack(f.act) ? FIGHTERS[f.kind].moves[f.act] : null);
export const inWindow = (m: Move | null, t: number, what: "armor" | "counter" | "invincible") => m?.cues?.find((c) => c.do === what && t >= c.at && t <= c.to);
export const heavyBuild = (f: FighterState) => FIGHTERS[f.kind].appearance.build === "heavy";
export const gravityOf = (f: FighterState) => GRAVITY * (hurting(f) || f.act === "ko" ? 1 : FIGHTERS[f.kind].motion.gravity ?? 1);
export const CDS = ["c1", "c2", "c3", "c4", "c5", "c6"] as const;
export const holding = (f: FighterState, b: keyof typeof IN) => !!(f.prev & IN[b]);
export type { Bonus };

export function newFighter(kind: Archetype, side: number): FighterState {
  return { kind, x: STAGE_W / 2 + (side ? 80 : -80), y: 0, vx: 0, vy: 0, face: side ? -1 : 1, act: "idle", f: 0, hp: FIGHTERS[kind].hp, en: 0, stun: 0, lock: 0, inv: 0, combo: 0, hits: 0, touched: 0, aid: 0, prev: 0, buf: 0, bufT: 0, guardT: 99, tapT: 0, tapD: 0, run: 0, wins: 0,
    res: 0, st: 0, stT: 0, calm: 0, c1: 0, c2: 0, c3: 0, c4: 0, c5: 0, c6: 0, cm: 0, chill: 0, chillT: 0, ice: 0, iceSafe: 0, jam: 0, shield: 0, tough: 0, air: 0, hold: 0, anchor: 0, seen: -1, seenN: 0, seenA: 0, healed: 0, free: 99 };
}
export function set(f: FighterState, act: Act) { f.act = act; f.f = 0; }
export function faceOpponent(s: FightState, i: number) { const f = s.p[i], o = s.p[1 - i]; if (o.x !== f.x) f.face = o.x > f.x ? 1 : -1; }

// ---------- compact wire format ----------
const FK = ["x", "y", "vx", "vy", "face", "f", "hp", "en", "stun", "lock", "inv", "combo", "hits", "touched", "aid", "prev", "buf", "bufT", "guardT", "tapT", "tapD", "run", "wins", "res", "st", "stT", "calm", ...CDS, "cm", "chill", "chillT", "ice", "iceSafe", "jam", "shield", "tough", "air", "hold", "anchor", "seen", "seenN", "seenA", "healed", "free"] as const;
const PK = ["id", "owner", "kind", "x", "y", "vx", "vy", "face", "act", "age", "life", "n", "cd"] as const;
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
