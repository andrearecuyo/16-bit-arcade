/**
 * THE ROSTER. Each fighter is a folder in characters/<id>/: Config (numbers and looks), Abilities (moves),
 * Combos (mechanic and routes) and Effects. The combat engine never mentions a fighter by name.
 * After changing timing or looks run `pnpm fit-boxes` and `pnpm assets`.
 */
import { CHARACTERS } from "./characters/index.ts";

export const ARCHETYPES = ["player1", "kage", "titan", "phoenix", "frost", "volt", "ryuji", "seraphina", "zahara", "draeven", "marina", "zero"] as const;
export type Archetype = (typeof ARCHETYPES)[number];
export const COSTUMES = ["original", "elite", "legendary"] as const;
export type CostumeId = (typeof COSTUMES)[number];
export const ROSTER = CHARACTERS;
export type { Attributes, Character } from "./characters/define.ts";
export type * from "./characters/effects.ts";
export { ELEMENTS } from "./characters/effects.ts";
