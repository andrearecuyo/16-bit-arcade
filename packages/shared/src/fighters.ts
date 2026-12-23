import type { Appearance } from "./appearance.ts";
import { DEFAULT_APPEARANCE, sanitizeAppearance } from "./appearance.ts";

export const ARCHETYPES = ["player1", "shadow", "titan", "phoenix"] as const;
export type Archetype = (typeof ARCHETYPES)[number];
export type SpecialKind = "nova" | "void" | "quake" | "inferno";

export type MoveId = "lp" | "hp" | "lk" | "hk" | "clp" | "chp" | "clk" | "chk" | "jp" | "jk" | "sp";
export interface Box { x: number; y: number; w: number; h: number }
export interface Move {
  startup: number; active: number; recovery: number;
  damage: number; hitstun: number; blockstun: number; push: number; stun: number;
  /** x = distance in front of the fighter's centre, y = height above the floor */
  box: Box | null;
  height: "mid" | "low" | "high";
  rank: number;
  launch?: number;
  knockdown?: boolean;
}

const M = (startup: number, active: number, recovery: number, damage: number, hitstun: number, blockstun: number, push: number, stun: number,
  box: [number, number, number, number] | null, height: Move["height"], rank: number, extra: Partial<Move> = {}): Move =>
  ({ startup, active, recovery, damage, hitstun, blockstun, push, stun, box: box && { x: box[0], y: box[1], w: box[2], h: box[3] }, height, rank, ...extra });

const BASE_MOVES: Record<MoveId, Move> = {
  lp: M(4, 3, 7, 4, 15, 9, 2.6, 7, [8, 62, 46, 18], "mid", 1),
  hp: M(9, 4, 15, 10, 21, 14, 4.6, 16, [8, 58, 58, 22], "mid", 2),
  lk: M(5, 4, 9, 5, 16, 10, 3, 8, [8, 26, 50, 22], "mid", 1),
  hk: M(11, 5, 17, 12, 23, 16, 5.6, 19, [8, 58, 62, 26], "mid", 2),
  clp: M(4, 3, 7, 3, 14, 9, 2.4, 6, [8, 34, 44, 16], "mid", 1),
  chp: M(7, 5, 20, 11, 24, 15, 2.4, 17, [2, 48, 40, 66], "mid", 2, { launch: 7.4 }),
  clk: M(5, 3, 8, 4, 14, 9, 2.8, 6, [8, 0, 50, 18], "low", 1),
  chk: M(9, 4, 20, 9, 24, 14, 3.4, 13, [8, 0, 62, 18], "low", 2, { launch: 3.4, knockdown: true }),
  jp: M(5, 12, 99, 8, 19, 12, 3, 11, [2, 18, 44, 36], "high", 2),
  jk: M(6, 14, 99, 9, 20, 13, 3.4, 12, [0, 4, 50, 34], "high", 2),
  sp: M(20, 0, 24, 0, 0, 0, 0, 0, null, "mid", 3),
};

const SPECIALS: Record<SpecialKind, Move> = {
  /** Charges, then releases a projectile. Damage lives on the projectile. */
  nova: M(20, 1, 24, 20, 30, 20, 6.5, 28, null, "mid", 3, { launch: 5, knockdown: true }),
  /** Vanishes, reappears behind the opponent, slashes. */
  void: M(22, 5, 20, 19, 28, 18, 5, 26, [0, 34, 66, 52], "mid", 3, { launch: 4.6, knockdown: true }),
  /** Armoured slam: close hit plus a ground shockwave that must be jumped or blocked low. */
  quake: M(22, 4, 26, 21, 28, 20, 5, 30, [4, 0, 58, 46], "low", 3, { launch: 7, knockdown: true }),
  /** Invulnerable rising uppercut, three hits. */
  inferno: M(6, 22, 99, 7, 30, 12, 2, 9, [-6, 30, 50, 78], "mid", 3, { launch: 8.4, knockdown: true }),
};

export interface FighterDef {
  id: Archetype; name: string; title: string; description: string;
  stats: { power: number; speed: number; defense: number; energy: number };
  hp: number; walk: number; jump: number; damageMul: number; energyMul: number;
  special: { kind: SpecialKind; name: string; blurb: string };
  moves: Record<MoveId, Move>;
  appearance: Appearance;
}

function def(id: Archetype, o: Omit<FighterDef, "id" | "moves" | "appearance"> & { appearance: unknown; tune?: { reach: number; startup: number } }): FighterDef {
  const { tune, appearance, ...rest } = o;
  const moves = {} as Record<MoveId, Move>;
  for (const k of Object.keys(BASE_MOVES) as MoveId[]) {
    const m = k === "sp" ? SPECIALS[o.special.kind] : BASE_MOVES[k];
    moves[k] = { ...m, startup: k === "sp" ? m.startup : Math.max(3, m.startup + (tune?.startup ?? 0)), box: m.box && { ...m.box, w: k === "sp" ? m.box.w : m.box.w + (tune?.reach ?? 0) } };
  }
  return { ...rest, id, moves, appearance: sanitizeAppearance(appearance, DEFAULT_APPEARANCE) };
}

export const FIGHTERS: Record<Archetype, FighterDef> = {
  player1: def("player1", {
    name: "PLAYER 1", title: "THE CRIMSON CHALLENGER", description: "Balanced all-rounder. Controls space with a charged projectile.",
    stats: { power: 7, speed: 7, defense: 6, energy: 8 }, hp: 120, walk: 2.3, jump: 9.4, damageMul: 1, energyMul: 1.1,
    special: { kind: "nova", name: "CRIMSON NOVA", blurb: "Charge and launch an exploding energy sphere." },
    appearance: {
      // Read from docs/reference/player1.webp
      build: "slim", skin: "#f2a874", eyes: "#4a2418", hair: { style: "bangs", length: 0.85, color: "#1c161e" }, top: "emblem", pants: "baggy", jacket: "none", gloves: "wristbands", boots: "sneakers", accessory: "sash",
      colors: { top: "#282430", trim: "#d82820", pants: "#383240", jacket: "#282430", gloves: "#1c181f", boots: "#d02c20", accent: "#d82820" }, stance: "wide", victory: "fist", energy: "#f02cb4", energyStyle: "nova",
    },
  }),
  shadow: def("shadow", {
    name: "SHADOW", title: "THE UNSEEN BLADE", description: "Fast and fragile. Slips behind the opponent and strikes.",
    stats: { power: 6, speed: 10, defense: 4, energy: 7 }, hp: 106, walk: 2.85, jump: 10, damageMul: 0.95, energyMul: 1,
    special: { kind: "void", name: "VOID STEP", blurb: "Vanish and slash from behind." }, tune: { reach: -3, startup: -1 },
    appearance: {
      build: "slim", skin: "#d8b498", eyes: "#b070ff", hair: { style: "ponytail", length: 0.9, color: "#484460" }, face: "mask", top: "gi", pants: "gi", jacket: "none", gloves: "wraps", boots: "wraps", accessory: "scarf",
      colors: { top: "#2c2a40", trim: "#7848d8", pants: "#22202f", jacket: "#2c2a40", gloves: "#8c86a8", boots: "#565070", accent: "#8038e8" }, stance: "low", victory: "crossed", energy: "#9048ff", energyStyle: "void",
    },
  }),
  titan: def("titan", {
    name: "TITAN", title: "THE IRON MOUNTAIN", description: "Slow, heavy, hard to move. His slam shakes the ground.",
    stats: { power: 10, speed: 4, defense: 9, energy: 5 }, hp: 144, walk: 1.75, jump: 8.8, damageMul: 1.15, energyMul: 0.9,
    special: { kind: "quake", name: "QUAKE BREAKER", blurb: "Armoured slam that sends out a shockwave." }, tune: { reach: 7, startup: 1 },
    appearance: {
      build: "heavy", skin: "#a86c48", eyes: "#ffc040", hair: { style: "mohawk", length: 0.5, color: "#d8d4cc" }, face: "beard", top: "armor", pants: "trousers", jacket: "none", gloves: "gauntlet", boots: "greaves", accessory: "shoulderpads",
      colors: { top: "#6c7484", trim: "#e8a030", pants: "#54442e", jacket: "#6c7484", gloves: "#8c94a4", boots: "#5c6474", accent: "#e09028" }, stance: "boxer", victory: "arms", energy: "#ffa028", energyStyle: "quake",
    },
  }),
  phoenix: def("phoenix", {
    name: "PHOENIX", title: "THE RISING FLAME", description: "Aerial fighter with an invincible rising strike.",
    stats: { power: 7, speed: 8, defense: 5, energy: 9 }, hp: 112, walk: 2.5, jump: 10.2, damageMul: 1, energyMul: 1.2,
    special: { kind: "inferno", name: "RISING INFERNO", blurb: "Invincible flaming uppercut, three hits." },
    appearance: {
      build: "slim", skin: "#f0bc94", eyes: "#30c060", hair: { style: "long", length: 0.9, color: "#e05820" }, top: "crop", pants: "leggings", jacket: "sleeveless", gloves: "gauntlet", boots: "boots", accessory: "belt",
      colors: { top: "#f0a020", trim: "#fff0b0", pants: "#7c1c20", jacket: "#e04c1c", gloves: "#f4c040", boots: "#5c1418", accent: "#ffd040" }, stance: "classic", victory: "arms", energy: "#ff7820", energyStyle: "flame",
    },
  }),
};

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
  const archetype = ARCHETYPES.includes(r.archetype as Archetype) ? (r.archetype as Archetype) : "player1";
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
