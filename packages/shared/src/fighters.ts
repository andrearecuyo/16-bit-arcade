import { POWER } from "./balance.ts";
import { DEFAULT_APPEARANCE, sanitizeAppearance, type Appearance } from "./appearance.ts";
import { TECHS, type Ability, type Height, type Mechanic, type Motion, type Move, type MoveId, type Route, type Shot, type Technique, type Ultimate } from "./abilities.ts";
import type { Fx } from "./characters/effects.ts";
import type { NormalId } from "./abilities.ts";
import { ARCHETYPES, COSTUMES, ROSTER, type Archetype, type Attributes, type Character, type CostumeId } from "./roster.ts";

export type { MoveId };
/** Every shot a fighter can put into the world, with the move it hits like. A projectile remembers its place in this list. */
export interface ShotEntry { shot: Shot; move: MoveId; name: string }
export interface Box { x: number; y: number; w: number; h: number }

const M = (startup: number, active: number, recovery: number, damage: number, hitstun: number, blockstun: number, push: number, stun: number,
  height: Height, rank: number, extra: Partial<Move> = {}): Move =>
  ({ startup, active, recovery, damage, hitstun, blockstun, push, stun, height, rank, ...extra });

/** Normal moves share their timing. Attributes, and each fighter's own drawings, make them different. */
const BASE_MOVES: Record<NormalId, Move> = {
  lp: M(4, 4, 6, 4, 15, 9, 2.6, 7, "mid", 1, { step: 4 }),
  hp: M(9, 4, 15, 10, 21, 14, 4.6, 16, "mid", 2, { step: 10 }),
  lk: M(5, 4, 9, 5, 16, 10, 3, 8, "mid", 1),
  hk: M(11, 5, 17, 12, 23, 16, 5.6, 19, "mid", 2, { step: 8 }),
  clp: M(4, 4, 6, 3, 14, 9, 2.4, 6, "mid", 1),
  chp: M(7, 5, 20, 11, 24, 15, 2.4, 17, "mid", 2, { launch: 7.4, step: 18 }),
  clk: M(5, 4, 7, 4, 14, 9, 2.8, 6, "low", 1),
  chk: M(9, 4, 20, 9, 24, 14, 3.4, 13, "low", 2, { launch: 3.4, knockdown: true }),
  jp: M(5, 12, 99, 8, 19, 12, 3, 11, "high", 2),
  jk: M(6, 14, 99, 9, 20, 13, 3.4, 12, "high", 2),
};

export interface FighterDef {
  id: Archetype; name: string; title: string; description: string; style: string;
  stats: Attributes;
  hp: number; walk: number; jump: number; damageMul: number; specialMul: number; energyMul: number;
  special: Ability; ultimate: Ultimate;
  techniques: Technique[]; mechanic: Mechanic; routes: Route[]; motion: Motion; philosophy: string; effects: Fx;
  shots: ShotEntry[];
  moves: Record<MoveId, Move>;
  appearance: Appearance;
  costumes: { id: CostumeId; name: string; appearance: Appearance }[];
}

const IDLE_MOVE: Move = { startup: 1, active: 0, recovery: 1, damage: 0, hitstun: 0, blockstun: 0, push: 0, stun: 0, height: "mid", rank: 4 };
/** Gathers the shots of every move and every summon, and numbers them. */
function shotsOf(r: Character, moves: Record<MoveId, Move>): ShotEntry[] {
  const list: ShotEntry[] = [], add = (shot: Shot, move: MoveId, name = "") => { if (shot.id !== undefined) return; shot.id = list.length; list.push({ shot, move, name }); };
  for (const [id, m] of Object.entries(moves) as [MoveId, Move][]) {
    for (const c of m.cues ?? []) { if (c.do === "shot") add(c.shot, id); if (c.do === "counter" && c.shot) add(c.shot, id); }
    if (m.onLand) add(m.onLand, id);
  }
  for (const [name, { by, ...shot }] of Object.entries(r.summons ?? {})) add(shot, by === "sp" || by === "ult" || by === "mech" ? by : TECHS[r.techniques.findIndex((x) => x.input === by)] ?? "sp", name);
  return list;
}

/** Attributes to numbers. The one place to change how much a point is worth. */
export const TUNING = {
  hp: (a: Attributes) => 92 + a.defense * 4.5,
  walk: (a: Attributes) => 1.45 + a.speed * 0.13,
  jump: (a: Attributes) => 8.9 + a.speed * 0.11,
  damage: (a: Attributes) => 0.76 + a.attack * 0.04,
  special: (a: Attributes) => 0.79 + a.special * 0.03,
  energy: (a: Attributes) => 0.86 + a.special * 0.03,
  /** A long blade reaches further with heavy punches, so it takes longer to pull back and lands a little lighter. */
  heavyRecovery: (a: Attributes, armed: boolean) => (armed ? Math.round((a.range - 6) * 2) : -1),
  heavyDamage: (a: Attributes, armed: boolean) => (armed ? 1 - (a.range - 6) * 0.045 : 1.05),
  /** quick fighters start their attacks a tick sooner, heavy ones a tick later */
  startup: (a: Attributes) => (a.speed >= 9 ? -1 : a.speed <= 3 ? 1 : 0),
};
type Look = (typeof ROSTER)[Archetype]["look"];
const dress = (l: Look, d: Appearance) => sanitizeAppearance({ ...l, hair: { ...d.hair, ...l.hair }, colors: { ...d.colors, ...l.colors } }, d);

export const FIGHTERS = Object.fromEntries(ARCHETYPES.map((id): [Archetype, FighterDef] => {
  const r = ROSTER[id], a = r.stats, shift = TUNING.startup(a), appearance = dress(r.look, DEFAULT_APPEARANCE);
  const blade = !["none", "cannon"].includes(appearance.weapon);
  const moves = Object.fromEntries(Object.entries(BASE_MOVES).map(([k, m]) => [k, { ...m, startup: Math.max(3, m.startup + shift), ...(["hp", "chp", "jp"].includes(k) ? { recovery: m.recovery + TUNING.heavyRecovery(a, blade), damage: m.damage * TUNING.heavyDamage(a, blade) } : {}) }])) as Record<MoveId, Move>;
  r.techniques.forEach((x, n) => { moves[TECHS[n]] = x.move; });
  moves.sp = r.special.move; moves.ult = r.ultimate.move;
  moves.mech = r.mechanic.action?.move ?? IDLE_MOVE; moves.fin = IDLE_MOVE;
  // Frostbite travels on the blade.
  if (r.mechanic.show === "chill") for (const k of ["hp", "chp", "jp"] as const) moves[k] = { ...moves[k], chill: 1 };
  return [id, {
    id, name: r.name, title: r.epithet, description: r.description, style: r.style, stats: a,
    hp: Math.round(TUNING.hp(a) * POWER[id]), walk: TUNING.walk(a), jump: TUNING.jump(a), damageMul: TUNING.damage(a) * POWER[id], specialMul: TUNING.special(a) * POWER[id], energyMul: TUNING.energy(a),
    special: r.special, ultimate: r.ultimate, moves, appearance,
    techniques: r.techniques, mechanic: r.mechanic, routes: r.routes, motion: r.motion, philosophy: r.philosophy, effects: r.effects, shots: shotsOf(r, moves),
    costumes: COSTUMES.map((c) => (c === "original" ? { id: c, name: "ORIGINAL", appearance } : { id: c, name: r.costumes[c].name, appearance: dress(r.costumes[c].look, appearance) })),
  }];
})) as Record<Archetype, FighterDef>;

/** Names used before the World Warriors update. Saved fighters and old links still carry them. */
const OLD_NAMES: Record<string, Archetype> = { shadow: "kage" };
export const archetypeOf = (v: unknown): Archetype => (ARCHETYPES.includes(v as Archetype) ? (v as Archetype) : OLD_NAMES[v as string] ?? "player1");

export interface Loadout {
  archetype: Archetype; name: string; characterId: string; costume: string;
  /** final appearance, colour variant already applied */
  appearance: Appearance;
  portrait: string; sheetUrl: string;
}

const PORTRAIT = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
export const cleanName = (v: unknown, d: string, max = 14) => (typeof v === "string" ? v.replace(/[^\w \-.!]/g, "").trim().slice(0, max) : "") || d;

/** Validates an untrusted loadout. Stats come only from the archetype, never from the client. */
export function sanitizeLoadout(raw: unknown, sheetHost = ""): Loadout {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const archetype = archetypeOf(r.archetype);
  const f = FIGHTERS[archetype];
  const sheet = typeof r.sheetUrl === "string" && sheetHost && r.sheetUrl.length < 400 && r.sheetUrl.startsWith(sheetHost) ? r.sheetUrl : "";
  return {
    archetype, name: cleanName(r.name, f.name).toUpperCase(), costume: cleanName(r.costume, "ORIGINAL", 24),
    characterId: typeof r.characterId === "string" && /^[\w-]{1,40}$/.test(r.characterId) ? r.characterId : archetype,
    appearance: sanitizeAppearance(r.appearance, f.appearance),
    portrait: typeof r.portrait === "string" && r.portrait.length < 12000 && PORTRAIT.test(r.portrait) ? r.portrait : "", sheetUrl: sheet,
  };
}
export const defaultLoadout = (a: Archetype): Loadout => sanitizeLoadout({ archetype: a });
