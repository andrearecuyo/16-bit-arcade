import type { Character } from "../define.ts";
import { KageAbilities } from "./KageAbilities.ts";
import { KageCombos } from "./KageCombos.ts";
import { KageConfig } from "./KageConfig.ts";
import { KageEffects } from "./KageEffects.ts";

export const kage: Character = { ...KageConfig, ...KageAbilities, ...KageCombos, effects: KageEffects };
