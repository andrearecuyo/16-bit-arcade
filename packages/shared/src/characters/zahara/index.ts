import type { Character } from "../define.ts";
import { ZaharaAbilities } from "./ZaharaAbilities.ts";
import { ZaharaCombos } from "./ZaharaCombos.ts";
import { ZaharaConfig } from "./ZaharaConfig.ts";
import { ZaharaEffects } from "./ZaharaEffects.ts";

export const zahara: Character = { ...ZaharaConfig, ...ZaharaAbilities, ...ZaharaCombos, effects: ZaharaEffects };
