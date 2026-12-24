import type { MoveId, TechInput } from "./abilities.ts";
import { IN } from "./constants.ts";

/**
 * The buttons that ask for a move. The computer and the combat showcase press the same
 * buttons a person would, so neither can do anything a player cannot.
 */
export function pressFor(move: MoveId, face: number, input?: TechInput): number {
  const forward = face > 0 ? IN.RIGHT : IN.LEFT, back = face > 0 ? IN.LEFT : IN.RIGHT;
  if (input) return IN.SKILL | (input === "f" ? forward : input === "b" ? back : input === "d" || input === "ad" ? IN.DOWN : input === "u" ? IN.UP : 0);
  switch (move) {
    case "sp": return IN.SPECIAL;
    case "ult": return IN.ULT;
    case "mech": return IN.BLOCK | IN.SKILL;
    case "lp": return IN.LP; case "hp": return IN.HP; case "lk": return IN.LK; case "hk": return IN.HK;
    case "clp": return IN.DOWN | IN.LP; case "clk": return IN.DOWN | IN.LK; case "chp": return IN.DOWN | IN.HP; case "chk": return IN.DOWN | IN.HK;
    case "jp": return IN.LP; case "jk": return IN.LK;
    default: return IN.SKILL;
  }
}
