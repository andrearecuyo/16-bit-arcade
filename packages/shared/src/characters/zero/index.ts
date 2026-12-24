import type { Character } from "../define.ts";
import { ZeroAbilities } from "./ZeroAbilities.ts";
import { ZeroCombos } from "./ZeroCombos.ts";
import { ZeroConfig } from "./ZeroConfig.ts";
import { ZeroEffects } from "./ZeroEffects.ts";

export const zero: Character = { ...ZeroConfig, ...ZeroAbilities, ...ZeroCombos, effects: ZeroEffects };
