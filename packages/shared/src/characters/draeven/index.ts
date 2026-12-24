import type { Character } from "../define.ts";
import { DraevenAbilities } from "./DraevenAbilities.ts";
import { DraevenCombos } from "./DraevenCombos.ts";
import { DraevenConfig } from "./DraevenConfig.ts";
import { DraevenEffects } from "./DraevenEffects.ts";

export const draeven: Character = { ...DraevenConfig, ...DraevenAbilities, ...DraevenCombos, effects: DraevenEffects };
