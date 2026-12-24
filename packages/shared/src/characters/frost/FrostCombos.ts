import type { CharacterCombos } from "../define.ts";

export const FrostCombos: CharacterCombos = {
  mechanic: {
    name: "FROSTBITE", show: "chill", pips: 5, blurb: "Sword and ice hits stack cold: slower steps and slower recovery. A heavy ice attack on a nearly full stack freezes briefly. Cold melts if you stop.",
    gain: {},
  },
  routes: [{ name: "FIRST FROST", steps: ["lp", "hp", "t1"] }, { name: "DEEP WINTER", steps: ["lk", "hp", "sp"] }, { name: "EDGE TO CRESCENT", steps: ["lp", "t1", "sp"] }],
};
