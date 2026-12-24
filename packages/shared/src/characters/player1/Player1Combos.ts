import type { CharacterCombos } from "../define.ts";

export const Player1Combos: CharacterCombos = {
  mechanic: {
    name: "CRIMSON RESONANCE", show: "bar", blurb: "Consecutive hits, counters and momentum raise five levels: red trails, impact bursts, longer energy attacks, combo finishers, then the Crimson Nova state.",
    gain: { hit: 8, chain: 5, counter: 16, run: 0.12, dash: 4, just: 8 }, decay: { after: 170, per: 0.16 },
    tiers: [{ at: 40, dmg: 1.04 }, { at: 60, dmg: 1.04 }, { at: 80, dmg: 1.05, chain: true }, { at: 100, dmg: 1.11, special: 1.12, speed: 1.1, chain: true }],
  },
  routes: [{ name: "RESONANCE STARTER", steps: ["lp", "lk", "t1", "sp"] }, { name: "BREAKER", steps: ["lp", "hp", "t4"] }, { name: "SKY CHAIN", steps: ["lk", "hp", "t5"] }],
};
