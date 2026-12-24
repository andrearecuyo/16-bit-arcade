import type { CharacterCombos } from "../define.ts";

export const DraevenCombos: CharacterCombos = {
  mechanic: {
    name: "BLOOD PACT", show: "bar", blurb: "Hits and counters earn blood energy, which empowers cuts and feeds his healing. GUARD + SKILL trades a little health for more. Healing is limited each round.",
    gain: { hit: 9, chain: 5, counter: 16, hurt: 4 }, healCap: 22,
    tiers: [{ at: 60, dmg: 1.05 }, { at: 100, dmg: 1.1, special: 1.08 }],
    action: { name: "PAY THE PRICE", blurb: "Gives 6 health for 35 blood energy.", pose: "shield", cost: 0, cd: 150, move: { startup: 14, active: 0, recovery: 18, damage: 0, hitstun: 0, blockstun: 0, push: 0, stun: 0, height: "mid", rank: 2.5, cues: [{ at: 14, do: "sacrifice", hp: 6, gain: 35 }] } },
  },
  routes: [{ name: "REAPING", steps: ["lp", "lk", "t1", "sp"] }, { name: "THE HOOK", steps: ["lp", "hp", "t4"] }, { name: "DRAG AND CUT", steps: ["t5", "lp", "hp"] }],
};
