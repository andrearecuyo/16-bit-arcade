import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const FrostAbilities: CharacterAbilities = {
  special: { name: "ICE SPEAR", blurb: "A giant spear forms over his hand and shatters into fragments. On a fully chilled target it freezes.", pose: "cast", range: [90, 400], move: move(20, 0, 28, 12, [shot(20, { look: "icespear", x: 44, y: 58, vx: 8.2, w: 44, h: 14, life: 90, clash: true, burst: "shards" })], { chill: 2, freeze: true, hitstun: 30, push: 2.5 }) },
  summons: { shards: { look: "burst", x: 0, y: 58, vx: 0, w: 56, h: 46, life: 10, dmg: 0.25, by: "sp" } },
  techniques: [
    tech("FROZEN EDGE", "n", "thrust", "strike", 40, [20, 88], "A long cold cut.", [9, 5, 15, 9], [], { chill: 1, step: 8 }),
    tech("SHATTER STEP", "f", "dash", "dash", 80, [80, 210], "A quick slide leaving an image of ice. Cancels into anything.", [3, 0, 12, 0], [{ at: 3, to: 11, do: "dash", v: 7 }, { at: 3, to: 9, do: "invincible" }], { free: 10 }),
    tech("WINTER COUNTER", "b", "parry", "counter", 120, [0, 100], "Turns a blade or a shot aside and answers with frost.", [28, 5, 18, 10], [{ at: 2, to: 24, do: "counter", shots: true, gain: 0, hold: 34 }], { chill: 2, freeze: true, launch: 4, knockdown: true }),
    tech("GLACIER GUARD", "d", "shield", "guard", 260, [110, 400], "A wall of ice that stops three shots.", [8, 0, 22, 0], [shot(8, { look: "icewall", x: 46, y: 40, vx: 0, w: 22, h: 80, life: 150, wall: true, hits: 3 })]),
    tech("ICE CRESCENT", "u", "slash", "shot", 100, [70, 250], "A flat blade of ice sent across the floor.", [16, 0, 24, 8], [shot(16, { look: "icecut", x: 40, y: 50, vx: 5.4, w: 30, h: 30, life: 55, clash: true })], { chill: 1 }),
    tech("FROST LANCE", "a", "thrust", "air", 70, [20, 150], "A thrust that carries him down and forward.", [9, 16, 30, 10], [{ at: 8, do: "rise", vy: -4.5, vx: 5 }], { zone: "down", chill: 1, height: "high", landLag: 16 }),
  ],
  ultimate: { name: "ABSOLUTE ZERO", blurb: "Snow falls, a frozen circle closes and precise cuts break the ice.", pose: "raise", range: [40, 400],
    move: ult(26, 0, 34, 6, [shot(26, { look: "glacier", x: 0, y: 55, vx: 0, w: 66, h: 110, life: 40, arm: 13, foe: true })]),
    finish: finish(184, {
      me: [[0, -80, 0], [60, -80, 0], [70, -44, 0], [82, 46, 0], [96, -40, 0], [110, 40, 0], [124, -46, 0], [140, -52, 0], [184, -70, 0]],
      foe: [[0, 0, 0], [150, 0, 0], [184, 36, 0]],
      beats: [{ at: 74, dmg: 5 }, { at: 86, dmg: 5 }, { at: 100, dmg: 5 }, { at: 114, dmg: 5 }, { at: 150, dmg: 18 }],
      play: [[0, "ult"], [60, "idle"], [70, "t1"], [82, "hp"], [96, "t1"], [110, "chp"], [126, "idle"], [144, "mech"], [160, "idle"]],
    }) },
};
