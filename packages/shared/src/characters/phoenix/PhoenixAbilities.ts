import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const PhoenixAbilities: CharacterAbilities = {
  special: { name: "FLAME BURST", blurb: "Spins up on fiery wings, dives and bursts into gold flame.", pose: "rise", range: [0, 130], move: move(6, 40, 99, 7, [
    { at: 0, to: 12, do: "invincible" }, { at: 6, do: "rise", vy: 8.6, vx: 1.4 }, { at: 24, do: "rise", vy: -8, vx: 4.6 },
    shot(6, { look: "flamewall", x: 40, y: 40, vx: 1.6, w: 48, h: 80, life: 18, hits: 1, dmg: 0.9 })], { hits: 3, every: 8, hitstun: 30, blockstun: 12, push: 2, stun: 9, launch: 7, knockdown: true, landLag: 26,
    onLand: { look: "flamewall", x: 24, y: 34, vx: 0, w: 70, h: 68, life: 16, dmg: 0.8 } }) },
  techniques: [
    tech("EMBER KICK", "n", "jab", "strike", 36, [0, 76], "A quick burning kick. Charged, it flings an ember.", [7, 6, 13, 8], [shot(9, { look: "ember", x: 42, y: 40, vx: 5, w: 18, h: 16, life: 30, dmg: 0.45 }, { need: 60 })], { step: 8 }),
    tech("BURNING RUSH", "f", "flurry", "dash", 120, [50, 150], "Rush forward with a string of kicks.", [9, 18, 18, 4.6], [{ at: 7, to: 27, do: "dash", v: 4.2 }], { hits: 3, every: 6, hitstun: 20, push: 2.4, launch: 4 }),
    tech("ASH COUNTER", "b", "parry", "counter", 130, [0, 100], "Slips the blow and leaves burning ash where she stood.", [20, 0, 14, 8], [
      { at: 2, to: 18, do: "counter", hop: 5.4, gain: 12, shots: true, shot: { look: "ember", x: 30, y: 36, vx: 0, w: 60, h: 64, life: 36, hits: 1, dmg: 1 } }], { launch: 5, knockdown: true }),
    tech("RISING INFERNO", "u", "upper", "launch", 110, [0, 60], "Spirals upward in flame.", [6, 16, 99, 10], [{ at: 0, to: 8, do: "invincible" }, { at: 6, do: "rise", vy: 8.8, vx: 1.2 }], { zone: "up", launch: 8, knockdown: true, landLag: 24 }),
    tech("FLAME SPIRAL", "a", "spin", "air", 70, [0, 130], "A rotating air kick that carries her forward.", [6, 18, 30, 4], [{ at: 4, to: 24, do: "float", vy: -2.6, vx: 3 }], { zone: "around", hits: 3, every: 6, hitstun: 19, push: 2, landLag: 8 }),
    tech("PHOENIX DIVE", "ad", "dive", "air", 80, [40, 240], "Drops like a burning arrow.", [10, 24, 40, 10], [{ at: 9, do: "rise", vy: -7.5, vx: 5.4 }], { zone: "down", height: "high", landLag: 18, knockdown: true, launch: 4, onLand: { look: "ember", x: 16, y: 20, vx: 0, w: 56, h: 36, life: 16, dmg: 0.4 } }),
  ],
  ultimate: { name: "REBIRTH OF FLAMES", blurb: "A single ember in the dark, then giant wings, an air assault and a falling phoenix.", pose: "rise", range: [0, 130],
    move: ult(20, 24, 99, 7, [{ at: 20, do: "rise", vy: 10, vx: 2.2 }, shot(20, { look: "flamewall", x: 40, y: 48, vx: 3, w: 44, h: 96, life: 30 }), shot(20, { look: "flamewall", x: -40, y: 48, vx: -3, w: 44, h: 96, life: 30 })]),
    finish: finish(188, {
      me: [[0, -50, 0], [30, -50, 0], [46, -30, 70], [58, 34, 100], [70, -34, 120], [82, 30, 140], [96, -20, 150], [112, 0, 170], [128, -70, 180], [146, -10, 10], [160, 30, 0], [188, -60, 0]],
      foe: [[0, 0, 0], [44, 0, 30], [96, 0, 120], [130, 0, 120], [148, 0, 0], [188, 46, 0]],
      beats: [{ at: 46, dmg: 4 }, { at: 58, dmg: 4 }, { at: 70, dmg: 4 }, { at: 82, dmg: 4 }, { at: 96, dmg: 5 }, { at: 148, dmg: 17 }],
      play: [[0, "crouch"], [30, "t4"], [44, "jk"], [56, "t5"], [68, "jk"], [80, "t5"], [94, "jk"], [110, "jump"], [128, "t6"], [152, "land"], [164, "win"]],
    }) },
};
