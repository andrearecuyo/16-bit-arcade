import type { Character } from "../define.ts";
import { PhoenixAbilities } from "./PhoenixAbilities.ts";
import { PhoenixCombos } from "./PhoenixCombos.ts";
import { PhoenixConfig } from "./PhoenixConfig.ts";
import { PhoenixEffects } from "./PhoenixEffects.ts";

export const phoenix: Character = { ...PhoenixConfig, ...PhoenixAbilities, ...PhoenixCombos, effects: PhoenixEffects };
