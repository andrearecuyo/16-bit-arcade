import type { Character } from "../define.ts";
import { TitanAbilities } from "./TitanAbilities.ts";
import { TitanCombos } from "./TitanCombos.ts";
import { TitanConfig } from "./TitanConfig.ts";
import { TitanEffects } from "./TitanEffects.ts";

export const titan: Character = { ...TitanConfig, ...TitanAbilities, ...TitanCombos, effects: TitanEffects };
