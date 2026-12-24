import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const ZeroAbilities: CharacterAbilities = {
  special: { name: "PLASMA CANNON", blurb: "The arm becomes a cannon and fires a charged sphere that bursts into hard light.", pose: "aim", range: [100, 400], move: move(24, 0, 28, 15, [shot(24, { look: "plasma", x: 46, y: 62, vx: 7.4, w: 26, h: 24, life: 90, clash: true, burst: "geometry" })], { push: 4, launch: 4.6, knockdown: true }) },
  summons: { geometry: { look: "burst", x: 0, y: 56, vx: 0, w: 58, h: 52, life: 10, dmg: 0.2, by: "sp" } },
  techniques: [
    tech("PLASMA JAB", "n", "jab", "strike", 30, [0, 72], "A charged punch. With enough data it fires a bolt too.", [5, 5, 11, 7], [shot(7, { look: "laser", x: 44, y: 60, vx: 11, w: 34, h: 8, life: 14, dmg: 0.45 }, { need: 40 })], { step: 8 }),
    tech("SERVO DASH", "f", "dash", "dash", 70, [70, 230], "A mechanical burst of speed. Cancels into anything.", [3, 0, 11, 0], [{ at: 3, to: 11, do: "dash", v: 7.4 }], { free: 9 }),
    tech("LASER COUNTER", "b", "parry", "counter", 110, [0, 400], "Catches a strike or a shot and returns fire at once.", [25, 0, 14, 9], [{ at: 2, to: 22, do: "counter", shots: true, gain: 20, hold: 28 }, { at: 25, do: "shot", shot: { look: "laser", x: 40, y: 56, vx: 11, w: 40, h: 8, life: 30 } }], { launch: 4.4, knockdown: true }),
    tech("CIRCUIT KICK", "d", "spin", "strike", 60, [0, 80], "A rotating kick.", [10, 8, 15, 9], [], { zone: "around", step: 8, launch: 4 }),
    tech("SYSTEM LOCK", "u", "palm", "shot", 240, [90, 320], "A grid that stops running, jumping and techniques for a moment.", [20, 0, 26, 4], [shot(20, { look: "grid", x: 40, y: 50, vx: 5.4, w: 30, h: 36, life: 55, clash: true })], { jam: 80, push: 1.5, hitstun: 24 }),
    tech("PULSE CANNON", "a", "aim", "air", 60, [50, 220], "A short plasma burst, angled down.", [9, 0, 20, 8], [{ at: 6, to: 12, do: "float", vy: 0.6, vx: -0.8 }, shot(9, { look: "pulse", x: 34, y: 46, vx: 6, vy: -3, w: 22, h: 18, life: 34 })], { landLag: 6 }),
  ],
  ultimate: { name: "SYSTEM OVERLOAD", blurb: "Targets lock, precision strikes land and the core goes off.", pose: "aim", range: [30, 400],
    move: ult(30, 0, 40, 7, [shot(30, { look: "beam", x: 204, y: 60, vx: 0, w: 330, h: 40, life: 30 })], { push: 2.4 }),
    finish: finish(180, {
      me: [[0, -90, 0], [44, -90, 0], [56, -30, 0], [68, 36, 0], [80, -32, 24], [92, -34, 0], [112, -64, 0], [180, -70, 0]],
      foe: [[0, 0, 0], [80, 0, 14], [110, 0, 0], [146, 0, 0], [180, 50, 0]],
      beats: [{ at: 60, dmg: 4 }, { at: 72, dmg: 4 }, { at: 84, dmg: 4 }, { at: 96, dmg: 5 }, { at: 146, dmg: 19 }],
      play: [[0, "ult"], [40, "idle"], [54, "t1"], [66, "t4"], [78, "jk"], [90, "hp"], [108, "crouch"], [124, "ult"], [160, "idle"]],
    }) },
};
