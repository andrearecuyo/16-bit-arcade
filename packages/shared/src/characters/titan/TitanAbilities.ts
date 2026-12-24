import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const TitanAbilities: CharacterAbilities = {
  special: { name: "EARTHQUAKE", blurb: "Both fists break the floor and a shockwave runs out. Jump it or block low.", pose: "slam", range: [0, 170], move: move(24, 4, 28, 15, [{ at: 4, to: 24, do: "armor" }, { at: 9, to: 24, do: "dash", v: 1.4 }, { at: 24, do: "quake" }, shot(24, { look: "shock", x: 46, y: 15, vx: 5, w: 30, h: 28, life: 40, dmg: 0.6, height: "low" })], { height: "low", launch: 6, knockdown: true }) },
  techniques: [
    tech("MOUNTAIN FIST", "n", "heavy", "strike", 70, [0, 80], "A heavy punch that walks through light hits.", [16, 5, 20, 13], [{ at: 3, to: 18, do: "armor" }], { step: 14, push: 7, knockdown: true, launch: 3.6 }),
    tech("BOULDER CHARGE", "f", "charge", "dash", 140, [70, 190], "An armoured shoulder charge.", [13, 18, 22, 11], [{ at: 2, to: 28, do: "armor" }, { at: 13, to: 30, do: "dash", v: 4.8 }], { launch: 5, knockdown: true }),
    tech("IRON GRIP", "b", "grab", "grab", 150, [0, 48], "Seize and throw. Beats blocking; jump or strike first. A punch breaks free.", [11, 3, 36, 13], [
      { at: 10, to: 13, do: "grab", range: 52 }, { at: 14, do: "carry", x: 30, y: 24 }, { at: 22, do: "carry", x: 12, y: 66 }, { at: 30, do: "throw", vx: 4.6, vy: 4 }]),
    tech("GROUND BREAKER", "d", "slam", "shot", 160, [0, 150], "Cracks the floor on both sides.", [18, 0, 26, 9], [{ at: 18, do: "quake" },
      shot(18, { look: "shock", x: 34, y: 14, vx: 3.6, w: 30, h: 26, life: 30, height: "low" }), shot(18, { look: "shock", x: -34, y: 14, vx: -3.6, w: 30, h: 26, life: 30, height: "low" })], { height: "low", launch: 5, knockdown: true }),
    tech("SEISMIC THROW", "u", "throw", "grab", 210, [0, 46], "Spin the opponent round and hurl them.", [13, 3, 44, 15], [
      { at: 12, to: 15, do: "grab", range: 48 }, { at: 16, do: "carry", x: 34, y: 30 }, { at: 22, do: "carry", x: -30, y: 40 }, { at: 28, do: "carry", x: 30, y: 52 }, { at: 34, do: "carry", x: -26, y: 60 }, { at: 40, do: "throw", vx: 5.4, vy: 5 }]),
    tech("TITAN DROP", "a", "dive", "air", 90, [0, 130], "The whole weight comes down, and the floor shakes.", [8, 26, 40, 11], [{ at: 7, do: "rise", vy: -8.5, vx: 2.4 }], { zone: "down", height: "high", landLag: 28, knockdown: true, launch: 4, onLand: { look: "shock", x: 20, y: 14, vx: 0, w: 70, h: 24, life: 10, dmg: 0.45, height: "low" } }),
  ],
  ultimate: { name: "WORLDBREAKER", blurb: "Stone rises, he grabs, throws high, and a stone fist erupts to meet them.", pose: "slam", range: [0, 220],
    move: ult(28, 5, 38, 7, [{ at: 28, do: "quake" }, shot(28, { look: "shock", x: 44, y: 26, vx: 5.5, w: 40, h: 50, life: 44 }), shot(28, { look: "shock", x: -40, y: 24, vx: -5.5, w: 38, h: 44, life: 34 })]),
    finish: finish(182, {
      me: [[0, -60, 0], [30, -60, 0], [52, -30, 0], [72, -30, 0], [90, -36, 0], [182, -50, 0]],
      foe: [[0, 0, 0], [52, 0, 0], [62, -6, 66], [72, -4, 70], [88, 6, 190], [104, 8, 196], [124, 8, 96], [136, 8, 150], [160, 30, 80], [182, 60, 0]],
      beats: [{ at: 54, dmg: 5 }, { at: 78, dmg: 5 }, { at: 128, dmg: 22 }, { at: 160, dmg: 7 }],
      play: [[0, "t4"], [34, "fwd"], [52, "t3"], [76, "t5"], [90, "mech"], [112, "ult"], [160, "win"]],
    }) },
};
