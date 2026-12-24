import type { Character } from "../define.ts";
import { VoltAbilities } from "./VoltAbilities.ts";
import { VoltCombos } from "./VoltCombos.ts";
import { VoltConfig } from "./VoltConfig.ts";
import { VoltEffects } from "./VoltEffects.ts";

export const volt: Character = { ...VoltConfig, ...VoltAbilities, ...VoltCombos, effects: VoltEffects };
