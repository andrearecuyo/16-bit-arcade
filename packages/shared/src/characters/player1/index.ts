import type { Character } from "../define.ts";
import { Player1Abilities } from "./Player1Abilities.ts";
import { Player1Combos } from "./Player1Combos.ts";
import { Player1Config } from "./Player1Config.ts";
import { Player1Effects } from "./Player1Effects.ts";

export const player1: Character = { ...Player1Config, ...Player1Abilities, ...Player1Combos, effects: Player1Effects };
