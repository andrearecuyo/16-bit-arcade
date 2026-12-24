import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const DraevenAbilities: CharacterAbilities = {
  special: { name: "BLOOD SLASH", blurb: "A great red crescent travels across the arena.", pose: "slash", range: [60, 260], move: move(19, 0, 28, 13, [shot(19, { look: "crescent", x: 46, y: 54, vx: 6, w: 28, h: 60, life: 48, clash: true })], { drain: 0.12, launch: 4.5, knockdown: true }) },
  techniques: [
    tech("CRIMSON SLASH", "n", "slash", "strike", 40, [20, 92], "A wide cut that drinks. Spends blood energy to throw a second edge.", [9, 5, 16, 9], [shot(11, { look: "crescent", x: 50, y: 52, vx: 3, w: 28, h: 56, life: 10, dmg: 0.5 }, { spend: 25 })], { drain: 0.2, step: 8 }),
    tech("CRIMSON RUSH", "f", "charge", "dash", 100, [60, 170], "Rushes in behind a cloud of dark smoke.", [8, 14, 20, 9], [{ at: 6, to: 20, do: "dash", v: 5 }], { launch: 4, knockdown: true, drain: 0.1 }),
    tech("SANGUINE COUNTER", "b", "parry", "counter", 120, [0, 100], "Takes some of the blow and turns it into blood energy.", [24, 5, 20, 9], [{ at: 2, to: 22, do: "counter", take: 0.4, gain: 40, hold: 30 }], { launch: 4.6, knockdown: true, drain: 0.15 }),
    tech("REAPER HOOK", "d", "hook", "strike", 90, [20, 92], "A slow, heavy hook that knocks down.", [17, 6, 24, 13], [], { step: 10, launch: 5.6, knockdown: true, pull: true }),
    tech("BLOOD CHAIN", "u", "pull", "shot", 130, [110, 240], "A chain that drags the opponent to him.", [15, 0, 24, 6], [shot(15, { look: "chain", x: 40, y: 52, vx: 9, w: 30, h: 14, life: 25, clash: true })], { pull: true, push: 8, hitstun: 30 }),
    tech("DARK HARVEST", "a", "whirl", "air", 90, [0, 110], "The scythe turns, again and again.", [8, 20, 28, 3], [{ at: 4, to: 28, do: "float", vy: -2.8, vx: 1.8 }], { zone: "around", hits: 4, every: 5, hitstun: 17, push: 1.6, drain: 0.2, landLag: 14 }),
  ],
  ultimate: { name: "CRIMSON ECLIPSE", blurb: "A red eclipse, chains from the dark and one final burst.", pose: "raise", range: [0, 140],
    move: ult(26, 0, 36, 7, [shot(26, { look: "eclipse", x: 24, y: 60, vx: 0.6, w: 150, h: 120, life: 40, pull: true })], { drain: 0.3 }),
    finish: finish(184, {
      me: [[0, -66, 0], [50, -66, 0], [66, 40, 0], [80, -36, 20], [94, 34, 0], [110, -44, 0], [184, -56, 0]],
      foe: [[0, 0, 0], [40, 0, 44], [132, 0, 54], [150, 0, 0], [184, 40, 0]],
      beats: [{ at: 68, dmg: 5 }, { at: 82, dmg: 5 }, { at: 96, dmg: 5 }, { at: 146, dmg: 21 }],
      play: [[0, "ult"], [44, "idle"], [62, "t1"], [78, "t6"], [92, "t4"], [108, "idle"], [130, "mech"], [160, "win"]],
    }) },
};
