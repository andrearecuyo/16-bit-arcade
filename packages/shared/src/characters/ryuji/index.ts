import type { Character } from "../define.ts";
import { RyujiAbilities } from "./RyujiAbilities.ts";
import { RyujiCombos } from "./RyujiCombos.ts";
import { RyujiConfig } from "./RyujiConfig.ts";
import { RyujiEffects } from "./RyujiEffects.ts";

export const ryuji: Character = { ...RyujiConfig, ...RyujiAbilities, ...RyujiCombos, effects: RyujiEffects };
