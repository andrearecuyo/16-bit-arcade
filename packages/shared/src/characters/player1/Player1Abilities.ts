import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const Player1Abilities: CharacterAbilities = {
  special: { name: "CRIMSON NOVA", blurb: "Compress energy between both hands and launch it. At resonance level 3 a second bolt follows.", pose: "cast", range: [110, 400], move: move(20, 0, 24, 17, [
    shot(20, { look: "nova", x: 42, y: 62, vx: 6.2, w: 26, h: 26, life: 110, clash: true }),
    shot(28, { look: "novabolt", x: 42, y: 62, vx: 7.6, w: 20, h: 16, life: 80, dmg: 0.3, clash: true }, { need: 60 }),
  ], { launch: 5, knockdown: true, push: 6.5 }) },
  techniques: [
    tech("CRIMSON JAB", "n", "jab", "strike", 40, [0, 74], "A fast energy punch. From level 3 the energy flies on past the fist.", [6, 8, 11, 5], [
      shot(8, { look: "novabolt", x: 44, y: 62, vx: 7, w: 20, h: 16, life: 16, dmg: 0.6 }, { need: 60 })], { hits: 2, every: 4, step: 12, hitstun: 20 }),
    tech("CRIMSON DASH", "f", "dash", "dash", 80, [90, 220], "Rush in behind a red afterimage. Cancels into anything.", [4, 0, 14, 0], [{ at: 4, to: 14, do: "dash", v: 6.4 }], { free: 11 }),
    tech("CRIMSON COUNTER", "b", "parry", "counter", 100, [0, 90], "Absorbs most of an incoming strike and answers it.", [24, 5, 18, 9], [{ at: 2, to: 20, do: "counter", take: 0.35, gain: 20, hold: 28 }], { launch: 5, knockdown: true }),
    tech("NOVA BREAKER", "d", "heavy", "strike", 130, [0, 80], "A heavy step-in strike that bursts on contact.", [17, 5, 22, 12], [
      shot(18, { look: "burst", x: 46, y: 56, vx: 0, w: 44, h: 40, life: 10, dmg: 0.35 }, { need: 60 })], { step: 16, launch: 4.6, knockdown: true, push: 6 }),
    tech("RISING PHOENIX", "u", "upper", "launch", 120, [0, 60], "An upward launcher. Miss with it and the landing is slow.", [5, 14, 99, 9], [{ at: 0, to: 7, do: "invincible" }, { at: 5, do: "rise", vy: 8, vx: 1.6 }], { zone: "up", launch: 7.6, knockdown: true, landLag: 26 }),
    tech("SCARLET CRESCENT", "a", "spin", "air", 70, [0, 100], "A spinning kick through the air, two hits.", [8, 12, 30, 5.4], [{ at: 6, to: 20, do: "float", vy: -3, vx: 2.4 }], { zone: "around", hits: 2, every: 6, launch: 4, landLag: 14 }),
  ],
  ultimate: { name: "NOVA OBLITERATION", blurb: "Vanishes into red afterimages, strikes from every side and drops a sphere from overhead.", pose: "cast", range: [50, 400],
    move: ult(26, 0, 34, 6, [shot(26, { look: "nova", x: 50, y: 58, vx: 6, w: 54, h: 60, life: 80 })]),
    finish: finish(176, {
      me: [[0, -60, 0], [26, -60, 0], [34, -34, 0], [44, 38, 0], [54, -34, 30], [64, 34, 40], [74, -30, 0], [86, -26, 0], [96, -40, 0], [112, -20, 96], [150, -40, 110], [176, -70, 0]],
      foe: [[0, 0, 0], [72, 0, 0], [92, 6, 66], [120, 6, 72], [140, 4, 20], [176, 40, 0]],
      beats: [{ at: 36, dmg: 4 }, { at: 46, dmg: 4 }, { at: 56, dmg: 4 }, { at: 66, dmg: 4 }, { at: 86, dmg: 5 }, { at: 142, dmg: 16 }],
      play: [[0, "idle"], [14, "t2"], [32, "lp"], [44, "hk"], [52, "jk"], [62, "jp"], [72, "lk"], [82, "chp"], [96, "jump"], [112, "ult"], [150, "land"], [160, "idle"]],
      hide: [[22, 32]],
    }) },
};
