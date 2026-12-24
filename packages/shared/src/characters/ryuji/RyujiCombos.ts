import type { CharacterCombos } from "../define.ts";

export const RyujiCombos: CharacterCombos = {
  mechanic: {
    name: "DRAGON STANCE", show: "stance", blurb: "GUARD + SKILL changes stance. Tiger is fast and chains, Crane takes less and can jump out of its hits, Dragon hits hard and shrugs off light blows.",
    gain: {},
    stances: [{ name: "TIGER", color: "#ffa020", dmg: 0.95, speed: 1.16, haste: 1.25, chain: true }, { name: "CRANE", color: "#90e8ff", take: 0.9, leap: true }, { name: "DRAGON", color: "#ff3020", dmg: 1.14, special: 1.1, speed: 0.9, armor: true }],
    action: { name: "CHANGE STANCE", blurb: "Tiger, Crane, Dragon.", pose: "vanish", cost: 0, cd: 24, move: { startup: 6, active: 0, recovery: 8, damage: 0, hitstun: 0, blockstun: 0, push: 0, stun: 0, height: "mid", rank: 2.5, cues: [{ at: 5, do: "stance" }] } },
  },
  routes: [{ name: "TIGER RUSH", steps: ["lp", "lk", "t1", "t2"] }, { name: "CRANE ASCENT", steps: ["lk", "t5"] }, { name: "DRAGON WRATH", steps: ["lp", "hp", "t4", "sp"] }],
};
