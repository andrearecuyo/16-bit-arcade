import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const VoltAbilities: CharacterAbilities = {
  special: { name: "LIGHTNING DASH", blurb: "Becomes a streak of blue-white lightning across the screen.", pose: "lunge", range: [40, 150], move: move(11, 14, 18, 9, [{ at: 9, to: 24, do: "dash", v: 8 }], { hits: 2, every: 6, push: 3, launch: 5, knockdown: true }) },
  techniques: [
    tech("SPARK JAB", "n", "jab", "strike", 24, [0, 68], "Two punches faster than the eye.", [4, 6, 9, 3.6], [], { hits: 2, every: 3, step: 8, hitstun: 17 }),
    tech("FLASH DASH", "f", "dash", "dash", 50, [70, 220], "An instant dash. Cancels into anything.", [2, 0, 10, 0], [{ at: 2, to: 9, do: "dash", v: 9 }], { free: 8 }),
    tech("STATIC COUNTER", "b", "parry", "counter", 110, [0, 90], "A short, sharp counter that charges her.", [18, 5, 14, 8], [{ at: 1, to: 14, do: "counter", gain: 22, hold: 28 }], { launch: 4.4, knockdown: true }),
    tech("THUNDER KICK", "d", "spin", "strike", 70, [0, 80], "An electrified roundhouse.", [11, 8, 16, 10], [], { zone: "around", step: 10, launch: 4.2 }),
    tech("VOLT LAUNCHER", "u", "upper", "launch", 90, [0, 60], "A rising strike that lifts for a follow-up.", [7, 8, 20, 8], [], { zone: "up", launch: 8.4 }),
    tech("CIRCUIT BREAKER", "a", "flurry", "air", 60, [0, 110], "A burst of kicks in mid-air.", [5, 18, 24, 2.8], [{ at: 2, to: 22, do: "float", vy: -2.6, vx: 1.6 }], { hits: 4, every: 4, hitstun: 16, push: 1.6, landLag: 6 }),
  ],
  ultimate: { name: "THUNDER OVERDRIVE", blurb: "Lights flicker, she strikes from every side and a storm comes down.", pose: "lunge", range: [30, 400],
    move: ult(30, 14, 26, 6, [shot(18, { look: "bolt", x: 0, y: 90, vx: 0, w: 40, h: 180, life: 16, arm: 6, foe: true }), { at: 29, to: 44, do: "dash", v: 9 }]),
    finish: finish(170, {
      me: [[0, -50, 0], [18, -90, 0], [28, 80, 10], [38, -70, 40], [48, 60, 0], [58, -40, 60], [68, 50, 30], [78, -60, 0], [96, -50, 130], [118, -16, 130], [134, 0, 40], [150, 40, 0], [170, -50, 0]],
      foe: [[0, 0, 0], [30, 0, 24], [80, 0, 36], [134, 0, 36], [146, 0, 0], [170, 44, 0]],
      beats: [{ at: 26, dmg: 4 }, { at: 36, dmg: 4 }, { at: 46, dmg: 4 }, { at: 56, dmg: 4 }, { at: 66, dmg: 4 }, { at: 134, dmg: 16 }],
      play: [[0, "idle"], [20, "t2"], [34, "jk"], [44, "t4"], [54, "jp"], [64, "t6"], [78, "crouch"], [88, "jump"], [120, "jk"], [146, "land"], [156, "idle"]],
    }) },
};
