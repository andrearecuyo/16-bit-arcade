import type { CharacterCombos } from "../define.ts";

export const PhoenixCombos: CharacterCombos = {
  mechanic: {
    name: "FLAME ASCENSION", show: "bar", blurb: "Kicks and hits in the air build Flame Charge: faster movement, fire trails, bigger bursts and a stronger ultimate.",
    gain: { kick: 9, airhit: 14, chain: 4 }, decay: { after: 210, per: 0.18 },
    tiers: [{ at: 40, speed: 1.08 }, { at: 60, speed: 1.1, special: 1.1 }, { at: 80, speed: 1.15, special: 1.15, haste: 1.25 }],
  },
  routes: [{ name: "IGNITION", steps: ["lk", "hk", "t1"] }, { name: "SKYFIRE", steps: ["lk", "t4"] }, { name: "BURNING LINE", steps: ["lp", "lk", "t2", "sp"] }],
};
