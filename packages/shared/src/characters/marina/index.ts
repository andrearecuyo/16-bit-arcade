import type { Character } from "../define.ts";
import { MarinaAbilities } from "./MarinaAbilities.ts";
import { MarinaCombos } from "./MarinaCombos.ts";
import { MarinaConfig } from "./MarinaConfig.ts";
import { MarinaEffects } from "./MarinaEffects.ts";

export const marina: Character = { ...MarinaConfig, ...MarinaAbilities, ...MarinaCombos, effects: MarinaEffects };
