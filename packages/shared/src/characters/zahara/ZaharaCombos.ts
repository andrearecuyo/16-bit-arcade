import type { CharacterCombos } from "../define.ts";

export const ZaharaCombos: CharacterCombos = {
  mechanic: {
    name: "SHIFTING SANDS", show: "marker", pips: 3, blurb: "Buried Trap leaves marks in the sand. They catch whoever stands on them, GUARD + SKILL sets them all off, and Sand Step travels to them.",
    gain: {},
    action: { name: "SHIFT THE SANDS", blurb: "Sets off every mark at once.", pose: "plant", cost: 0, cd: 70, move: { startup: 10, active: 0, recovery: 14, damage: 8, hitstun: 26, blockstun: 16, push: 2, stun: 10, height: "low", rank: 2.5, launch: 6, knockdown: true, cues: [{ at: 10, do: "erupt" }] } },
  },
  routes: [{ name: "DUNE DANCE", steps: ["lp", "lk", "t1", "sp"] }, { name: "BURY AND BITE", steps: ["t4", "lp", "hp"] }, { name: "LOW ROAD", steps: ["lk", "hp", "t2"] }],
};
