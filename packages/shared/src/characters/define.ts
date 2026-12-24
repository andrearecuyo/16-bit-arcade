import type { Cue, Finish, Mechanic, Motion, Move, Role, Route, Shot, TechInput, Technique, Ultimate, Ability, Zone } from "../abilities.ts";
import type { Appearance, OutfitColors } from "../appearance.ts";
import type { Fx } from "./effects.ts";

export type Look = Omit<Partial<Appearance>, "colors"> & { colors?: Partial<OutfitColors> };
/** 1 to 10. fighters.ts turns these into health, speed, damage and energy. */
export interface Attributes { attack: number; defense: number; speed: number; range: number; special: number }
export interface CharacterConfig {
  name: string; epithet: string; description: string; style: string; philosophy: string;
  stats: Attributes; motion: Motion;
  look: Look; costumes: Record<"elite" | "legendary", { name: string; look: Look }>;
}
export interface CharacterAbilities { special: Ability; ultimate: Ultimate; techniques: Technique[]; /** shots that other shots turn into. They hit like the move named in `by`. */ summons?: Record<string, Shot & { by: "sp" | "ult" | Technique["input"] | "mech" }> }
export interface CharacterCombos { mechanic: Mechanic; routes: Route[] }
export interface Character extends CharacterConfig, CharacterAbilities, CharacterCombos { effects: Fx }

export const move = (startup: number, active: number, recovery: number, damage: number, cues: Cue[] = [], o: Partial<Move> = {}): Move => ({ startup, active, recovery, damage, hitstun: 28, blockstun: 18, push: 5, stun: 22, height: "mid", rank: 3, cues, ...o });
/** Ultimates cannot be interrupted while they start. The first clean hit begins the finish. */
export const ult = (startup: number, active: number, recovery: number, damage: number, cues: Cue[], o: Partial<Move> = {}): Move => move(startup, active, recovery, damage, [{ at: 0, to: startup + 2, do: "invincible" }, ...cues], { rank: 4, blockstun: 16, stun: 0, launch: 6.5, knockdown: true, ...o });
export const shot = (at: number, s: Shot, when: { need?: number; stance?: number; spend?: number } = {}): Cue => ({ at, do: "shot", shot: s, ...when });
/** A technique: no energy, but it has to recharge. */
export const tech = (name: string, input: TechInput, pose: string, role: Role, cd: number, range: [number, number], blurb: string, m: [startup: number, active: number, recovery: number, damage: number], cues: Cue[] = [], o: Partial<Move> & { zone?: Zone } = {}): Technique => {
  const { zone = "reach", ...rest } = o; return { name, input, pose, role, cd, range, blurb, zone, move: move(...m, cues, { rank: 2.5, hitstun: 22, blockstun: 13, push: 4.4, stun: 11, ...rest }) };
};
export const finish = (len: number, f: Omit<Finish, "len">): Finish => ({ len, ...f });
