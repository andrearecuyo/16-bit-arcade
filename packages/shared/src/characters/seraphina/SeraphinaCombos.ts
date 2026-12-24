import type { CharacterCombos } from "../define.ts";

export const SeraphinaCombos: CharacterCombos = {
  mechanic: {
    name: "DIVINE JUDGMENT", show: "pips", pips: 5, blurb: "Blocks, perfect guards, counters and precise hits earn Divine Charges. Spend them on a brighter Radiant Palm, or GUARD + SKILL for judgment and a shield.",
    gain: { block: 9, just: 30, counter: 32, airhit: 9, special: 7, hit: 4 },
    action: { name: "JUDGMENT", blurb: "Two charges: light falls on the opponent and a halo protects her.", pose: "shield", cost: 40, cd: 240, move: { startup: 12, active: 0, recovery: 20, damage: 9, hitstun: 26, blockstun: 16, push: 2, stun: 10, height: "mid", rank: 3, launch: 4, knockdown: true,
      cues: [{ at: 8, do: "shield", ticks: 150 }, { at: 12, do: "shot", shot: { look: "pillar", x: 0, y: 90, vx: 0, w: 36, h: 180, life: 22, arm: 14, foe: true } }] } },
  },
  routes: [{ name: "RADIANCE", steps: ["lp", "hp", "t1"] }, { name: "KEEP THEM OUT", steps: ["lk", "t1", "sp"] }, { name: "ASCENDING LIGHT", steps: ["lp", "lk", "hp"] }],
};
