import type { CharacterCombos } from "../define.ts";

export const VoltCombos: CharacterCombos = {
  mechanic: {
    name: "OVERCHARGE", show: "bar", blurb: "Keep moving and keep hitting. At full charge she enters Overdrive: faster, dashes chain and combos run longer. Stand still and it drains.",
    gain: { walk: 0.14, run: 0.4, dash: 7, hit: 6, chain: 4, just: 10, counter: 8 }, decay: { after: 45, per: 0.3 },
    burst: { name: "OVERDRIVE", ticks: 420, speed: 1.25, haste: 1.7, chain: true },
  },
  routes: [{ name: "STATIC CHAIN", steps: ["lp", "lk", "t1", "sp"] }, { name: "SKY CIRCUIT", steps: ["lk", "hp", "t5"] }, { name: "ROUNDHOUSE", steps: ["lp", "hp", "t4"] }],
};
