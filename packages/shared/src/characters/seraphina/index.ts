import type { Character } from "../define.ts";
import { SeraphinaAbilities } from "./SeraphinaAbilities.ts";
import { SeraphinaCombos } from "./SeraphinaCombos.ts";
import { SeraphinaConfig } from "./SeraphinaConfig.ts";
import { SeraphinaEffects } from "./SeraphinaEffects.ts";

export const seraphina: Character = { ...SeraphinaConfig, ...SeraphinaAbilities, ...SeraphinaCombos, effects: SeraphinaEffects };
