import type { CharacterCombos } from "../define.ts";

export const KageCombos: CharacterCombos = {
  mechanic: {
    name: "SHADOW ECHO", show: "echo", pips: 2, blurb: "Shadow Step leaves a shadow behind. Your next heavy strike is repeated from that spot a moment later. Being hit clears every shadow.",
    gain: {},
  },
  routes: [{ name: "ECHO TRAP", steps: ["t2", "lp", "hk"] }, { name: "DOUBLE CUT", steps: ["lp", "lk", "t1", "sp"] }, { name: "CLONE PRESSURE", steps: ["t4", "lk", "hp"] }],
};
