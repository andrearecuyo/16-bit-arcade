import type { Character } from "../define.ts";
import { FrostAbilities } from "./FrostAbilities.ts";
import { FrostCombos } from "./FrostCombos.ts";
import { FrostConfig } from "./FrostConfig.ts";
import { FrostEffects } from "./FrostEffects.ts";

export const frost: Character = { ...FrostConfig, ...FrostAbilities, ...FrostCombos, effects: FrostEffects };
