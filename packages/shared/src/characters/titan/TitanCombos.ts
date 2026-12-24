import type { CharacterCombos } from "../define.ts";

export const TitanCombos: CharacterCombos = {
  mechanic: {
    name: "MOMENTUM AND MASS", show: "bar", blurb: "Grows from heavy blows, throws and hits taken on armour. Heavy attacks gain armour and weight.",
    gain: { armored: 20, grab: 24, hit: 6, hurt: 4, walk: 0.06 }, decay: { after: 260, per: 0.1 },
    tiers: [{ at: 40, dmg: 1.05 }, { at: 60, dmg: 1.08, armor: true }, { at: 100, dmg: 1.16, armor: true, take: 0.92 }],
  },
  routes: [{ name: "AVALANCHE", steps: ["lp", "hp", "t2"] }, { name: "THE MOUNTAIN", steps: ["lk", "t1"] }, { name: "PRESSURE THEN GRAB", steps: ["lp", "lk"] }],
};
