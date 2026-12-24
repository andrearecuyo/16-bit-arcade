/**
 * Progression rules shared by the server, the database migration tests and the screens.
 * None of this touches combat: levels and costumes never change a fighter's numbers.
 */
import type { Archetype, CostumeId } from "./roster.ts";

export type MatchResult = "win" | "loss" | "draw";
/** Experience for one finished match. */
export const xpFor = (r: MatchResult, rounds: number, mode: "public" | "private" | "practice") => Math.round(((r === "win" ? 100 : r === "draw" ? 50 : 35) + Math.max(0, Math.min(2, rounds)) * 15) * (mode === "public" ? 1.25 : mode === "private" ? 1 : 0.4));
/** Level 2 needs 200 XP, and every level after that 60 more than the one before. */
export function levelOf(xp: number): { level: number; into: number; need: number } { let level = 1, need = 200, left = Math.max(0, Math.floor(xp)); while (left >= need && level < 99) { left -= need; need += 60; level++; } return { level, into: left, need }; }

/** What it takes to use something. Everything is open today; raise a level or name an event here to lock it. */
export interface UnlockRule { level?: number; event?: string }
export const UNLOCKS: { fighters: Partial<Record<Archetype, UnlockRule>>; costumes: Partial<Record<CostumeId | `${Archetype}:${CostumeId}`, UnlockRule>> } = { fighters: {}, costumes: {} };
export interface Progress { xp: number; unlocked: readonly string[] }
const passes = (r: UnlockRule | undefined, key: string, p: Progress) => !r || p.unlocked.includes(key) || (r.level !== undefined && levelOf(p.xp).level >= r.level);
export const fighterUnlocked = (a: Archetype, p: Progress) => passes(UNLOCKS.fighters[a], `fighter:${a}`, p);
export const costumeUnlocked = (a: Archetype, c: CostumeId, p: Progress) => passes(UNLOCKS.costumes[`${a}:${c}`] ?? UNLOCKS.costumes[c], `costume:${a}:${c}`, p);

/** Ranked play. `score` is 1 for a win, 0.5 for a draw. The database does the same sum when a result is stored. */
export const START_RATING = 1000, RATING_K = 32;
export const ratingChange = (mine: number, theirs: number, score: number) => Math.round(RATING_K * (score - 1 / (1 + 10 ** ((theirs - mine) / 400))));
/** How far apart two ratings may be after waiting this long, so nobody waits for ever. */
export const ratingWindow = (seconds: number) => 100 + seconds * 40;
