import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const SeraphinaAbilities: CharacterAbilities = {
  special: { name: "HOLY SPEAR", blurb: "A golden spear forms above, falls and bursts into a circle of light. Keep moving.", pose: "raise", range: [80, 400], move: move(18, 0, 20, 15, [shot(14, { look: "holyspear", x: 0, y: 60, vx: 0, w: 38, h: 120, life: 26, arm: 14, foe: true, burst: "halo" })], { launch: 5, knockdown: true, push: 3 }) },
  summons: { halo: { look: "burst", x: 0, y: 36, vx: 0, w: 76, h: 60, life: 10, dmg: 0.25, by: "sp" } },
  techniques: [
    tech("RADIANT PALM", "n", "palm", "strike", 45, [0, 80], "A palm of light. Spends a Divine Charge to throw it further.", [10, 5, 16, 9], [shot(11, { look: "lance", x: 46, y: 56, vx: 6, w: 40, h: 14, life: 22, dmg: 0.6 }, { spend: 20 })], { push: 6 }),
    tech("HEAVEN'S REACH", "f", "thrust", "shot", 100, [110, 400], "A long spear of light.", [18, 0, 24, 9], [shot(18, { look: "lance", x: 44, y: 56, vx: 9.4, w: 46, h: 12, life: 60, clash: true })]),
    tech("DIVINE COUNTER", "b", "parry", "counter", 130, [0, 100], "Sends part of the blow back to its owner.", [24, 5, 18, 8], [{ at: 2, to: 20, do: "counter", reflect: 0.6, shots: true, gain: 0, hold: 30 }], { launch: 4.6, knockdown: true }),
    tech("HALO GUARD", "d", "shield", "guard", 320, [70, 400], "A halo that softens every hit for a while.", [6, 0, 22, 0], [{ at: 6, do: "shield", ticks: 200 }]),
    tech("CELESTIAL STEP", "u", "float", "dash", 90, [0, 110], "Floats back out of reach.", [3, 0, 16, 0], [{ at: 2, to: 14, do: "invincible" }, { at: 3, do: "rise", vy: 6.2, vx: -3 }], { free: 14, landLag: 8 }),
    tech("ANGELIC DESCENT", "a", "dive", "air", 80, [20, 200], "Comes down on a column of wings.", [10, 26, 40, 11], [{ at: 9, do: "rise", vy: -6.5, vx: 3.8 }], { zone: "down", height: "high", landLag: 18, launch: 4, knockdown: true }),
  ],
  ultimate: { name: "JUDGMENT OF HEAVEN", blurb: "She rises on great wings, spears circle, and a beam falls from the sky.", pose: "raise", range: [40, 400],
    move: ult(24, 0, 44, 7, [shot(18, { look: "pillar", x: 0, y: 90, vx: 0, w: 40, h: 180, life: 24, arm: 12, foe: true })]),
    finish: finish(186, {
      me: [[0, -80, 0], [20, -80, 0], [60, -74, 96], [150, -74, 100], [186, -80, 0]],
      foe: [[0, 0, 0], [40, 0, 16], [150, 0, 26], [164, 0, 0], [186, 30, 0]],
      beats: [{ at: 66, dmg: 4 }, { at: 80, dmg: 4 }, { at: 94, dmg: 4 }, { at: 108, dmg: 4 }, { at: 156, dmg: 21 }],
      play: [[0, "ult"], [30, "jump"], [60, "ult"], [120, "win"], [168, "jump"], [180, "idle"]],
    }) },
};
