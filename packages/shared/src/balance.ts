import type { Archetype } from "./roster.ts";

/** Health and damage scale per fighter, tuned against computer-versus-computer results (scripts/balance.ts). */
export const POWER: Record<Archetype, number> = {
  player1: 1.027, kage: 1.081, titan: 0.865, phoenix: 0.905, frost: 1.067, volt: 1.121, ryuji: 1.022, seraphina: 0.923, zahara: 1.077, draeven: 0.973, marina: 0.892, zero: 1.045,
};
