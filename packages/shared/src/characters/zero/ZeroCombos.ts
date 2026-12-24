import type { CharacterCombos } from "../define.ts";

export const ZeroCombos: CharacterCombos = {
  mechanic: {
    name: "ADAPTIVE COMBAT", show: "bar", blurb: "Studies attacks it has watched. Repeat the same one and it takes less from it. Data also sharpens its bolts and recharge. It never reads inputs.",
    gain: { counter: 15, just: 8 }, watch: { same: 20, other: 6, after: 2, take: 0.78 }, decay: { after: 420, per: 0.06 },
    tiers: [{ at: 40, haste: 1.2, speed: 1.05 }, { at: 80, haste: 1.45, speed: 1.08, dmg: 1.08 }],
  },
  routes: [{ name: "CALCULATED", steps: ["lp", "lk", "t1", "sp"] }, { name: "ROTATION", steps: ["lp", "hp", "t4"] }, { name: "LOCK AND FIRE", steps: ["t5", "t2", "hp"] }],
};
