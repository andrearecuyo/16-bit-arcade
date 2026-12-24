import type { CharacterCombos } from "../define.ts";

export const MarinaCombos: CharacterCombos = {
  mechanic: {
    name: "TIDAL FLOW", show: "bar", blurb: "Each attack that runs into the next raises the tide: faster, fluid chains and jumps straight out of hits. Pause or get hit and it falls.",
    gain: { hit: 10, chain: 12, special: 5, airhit: 6, hurt: -35 }, decay: { after: 60, per: 0.8 },
    tiers: [{ at: 40, speed: 1.08, chain: true }, { at: 60, speed: 1.1, chain: true, leap: true }, { at: 80, dmg: 1.08, speed: 1.15, haste: 1.4, chain: true, leap: true }],
  },
  routes: [{ name: "RISING TIDE", steps: ["lp", "lk", "t1", "sp"] }, { name: "SWEEPING CURRENT", steps: ["lk", "hp", "t4"] }, { name: "OVER THE REEF", steps: ["lp", "hp", "t5"] }],
};
