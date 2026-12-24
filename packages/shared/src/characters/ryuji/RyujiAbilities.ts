import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const RyujiAbilities: CharacterAbilities = {
  special: { name: "DRAGON FIRE", blurb: "A golden-red dragon leaps from the blade.", pose: "slash", range: [20, 240], move: move(19, 0, 28, 8, [shot(19, { look: "dragon", x: 40, y: 56, vx: 5.6, w: 58, h: 42, life: 42, hits: 2, every: 8 })], { hitstun: 26, push: 3, launch: 5, knockdown: true }) },
  techniques: [
    tech("TIGER FANG", "n", "thrust", "strike", 50, [20, 100], "A fast horizontal cut. Tiger stance bites twice.", [8, 7, 16, 9], [{ at: 6, to: 12, do: "dash", v: 4.4 },
      shot(13, { look: "firecut", x: 46, y: 52, vx: 3, w: 30, h: 22, life: 8, dmg: 0.45 }, { stance: 0 })]),
    tech("DRAGON STEP", "f", "dash", "dash", 80, [80, 220], "Dashes in with the sword drawn.", [4, 0, 14, 0], [{ at: 4, to: 14, do: "dash", v: 6.2 }, { at: 4, to: 10, do: "invincible", stance: 1 }], { free: 11 }),
    tech("CRANE REVERSAL", "b", "parry", "counter", 110, [0, 100], "A defensive counter. The window is far longer in Crane stance.", [32, 5, 18, 11], [{ at: 2, to: 16, do: "counter", hold: 32 }, { at: 2, to: 28, do: "counter", stance: 1, hold: 34 }], { launch: 4.6, knockdown: true }),
    tech("BURNING KATANA", "d", "slash", "strike", 110, [0, 100], "A burning stroke. In Dragon stance the fire flies on.", [14, 6, 20, 11], [
      shot(15, { look: "firecut", x: 48, y: 54, vx: 5.5, w: 30, h: 40, life: 22, dmg: 0.55 }, { stance: 2 })], { step: 10 }),
    tech("RISING DRAGON", "u", "upper", "launch", 110, [0, 66], "An upward cut that launches.", [7, 10, 24, 11], [{ at: 0, to: 6, do: "invincible" }], { zone: "up", launch: 8.2, knockdown: true }),
    tech("HEAVEN SPLITTER", "a", "overhead", "air", 90, [0, 130], "The whole body behind one falling blow.", [10, 24, 40, 13], [{ at: 9, do: "rise", vy: -8, vx: 2.6 }], { zone: "down", height: "high", landLag: 28, knockdown: true, launch: 4 }),
  ],
  ultimate: { name: "CELESTIAL DRAGON", blurb: "Kneels as golden symbols burn, then strikes while a spectral dragon dives.", pose: "raise", range: [40, 400],
    move: ult(28, 0, 36, 7, [shot(28, { look: "dragon", x: 20, y: 62, vx: 6, w: 84, h: 60, life: 100 })]),
    finish: finish(192, {
      me: [[0, -76, 0], [70, -76, 0], [82, 40, 0], [100, 44, 0], [110, -36, 0], [126, -40, 0], [140, 52, 0], [192, 70, 0]],
      foe: [[0, 0, 0], [84, 0, 0], [112, 0, 20], [142, 0, 0], [160, 0, 0], [192, 40, 0]],
      beats: [{ at: 86, dmg: 6 }, { at: 114, dmg: 6 }, { at: 142, dmg: 7 }, { at: 164, dmg: 18 }],
      play: [[0, "win"], [52, "crouch"], [70, "t2"], [82, "t1"], [100, "idle"], [108, "t4"], [126, "crouch"], [138, "hp"], [160, "idle"]],
    }) },
};
