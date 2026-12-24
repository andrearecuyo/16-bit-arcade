import { player1 } from "./player1/index.ts";
import { kage } from "./kage/index.ts";
import { titan } from "./titan/index.ts";
import { phoenix } from "./phoenix/index.ts";
import { frost } from "./frost/index.ts";
import { volt } from "./volt/index.ts";
import { ryuji } from "./ryuji/index.ts";
import { seraphina } from "./seraphina/index.ts";
import { zahara } from "./zahara/index.ts";
import { draeven } from "./draeven/index.ts";
import { marina } from "./marina/index.ts";
import { zero } from "./zero/index.ts";
import type { Character } from "./define.ts";
import type { Archetype } from "../roster.ts";

export const CHARACTERS: Record<Archetype, Character> = { player1, kage, titan, phoenix, frost, volt, ryuji, seraphina, zahara, draeven, marina, zero };
