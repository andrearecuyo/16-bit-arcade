import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const ZaharaAbilities: CharacterAbilities = {
  special: { name: "SAND VORTEX", blurb: "Spinning blades raise a tornado that lifts whoever it catches.", pose: "whirl", range: [50, 260], move: move(18, 0, 26, 5.4, [shot(17, { look: "vortex", x: 40, y: 45, vx: 2.6, w: 36, h: 90, life: 80, hits: 3, every: 9, pull: true })], { push: 2, launch: 5.6, knockdown: true }) },
  summons: {
    eruption: { look: "eruption", x: 0, y: 34, vx: 0, w: 46, h: 68, life: 20, arm: 7, pull: true, by: "d" },
    mirage: { look: "body", x: 0, y: 0, vx: 0, w: 0, h: 0, life: 200, body: true, dmg: 0.6, by: "u" },
  },
  techniques: [
    tech("DUNE SLASH", "n", "cross", "strike", 36, [0, 80], "A cross slash with both blades.", [8, 8, 14, 4.8], [], { hits: 2, every: 4, step: 10, hitstun: 19 }),
    tech("DESERT FANG", "f", "slide", "dash", 100, [60, 170], "A low slide under high attacks.", [9, 14, 18, 8], [{ at: 7, to: 22, do: "dash", v: 5.2 }], { height: "low", knockdown: true, launch: 3.4 }),
    tech("SAND STEP", "b", "vanish", "dash", 110, [60, 400], "Sinks into the sand and rises at her mark, or behind.", [6, 0, 14, 0], [{ at: 3, to: 14, do: "invincible" }, { at: 12, do: "blink", gap: 44, to: "marker" }], { free: 16 }),
    tech("BURIED TRAP", "d", "plant", "trap", 90, [60, 300], "Hides a charge in the sand. It erupts under whoever stands on it.", [10, 0, 14, 8], [
      shot(10, { look: "sandmark", x: 72, y: 5, vx: 0, w: 40, h: 10, life: 620, arm: 40, marker: true, trap: true, burst: "eruption" })], { launch: 6, knockdown: true }),
    tech("MIRAGE CLONE", "u", "vanish", "clone", 170, [60, 220], "An illusion rushes in ahead of her.", [8, 0, 14, 7], [{ at: 7, do: "echo", act: "hp", x: 6, vx: 4.4, wait: 6 }]),
    tech("TORNADO CUT", "a", "whirl", "air", 60, [0, 110], "Turns both blades into a falling whirlwind.", [6, 18, 26, 3.8], [{ at: 4, to: 24, do: "float", vy: -3, vx: 2.4 }], { zone: "around", hits: 3, every: 6, hitstun: 19, push: 2, landLag: 10 }),
  ],
  ultimate: { name: "DESERT BURIAL", blurb: "Mirages attack from every side, the sand collapses and the blades finish.", pose: "raise", range: [30, 400],
    move: ult(25, 0, 32, 6, [shot(25, { look: "burial", x: 0, y: 40, vx: 0, w: 82, h: 80, life: 40, arm: 12, foe: true, pull: true })]),
    finish: finish(184, {
      me: [[0, -80, 0], [40, -80, 0], [52, 66, 0], [66, -60, 30], [80, 54, 40], [94, -50, 0], [108, -60, 0], [134, -40, 80], [150, 30, 0], [184, 60, 0]],
      foe: [[0, 0, 0], [50, 0, 8], [108, 0, 40], [126, 0, 0], [146, 0, -24], [158, 0, 0], [184, 36, 0]],
      beats: [{ at: 54, dmg: 4 }, { at: 68, dmg: 4 }, { at: 82, dmg: 4 }, { at: 96, dmg: 4 }, { at: 120, dmg: 5 }, { at: 156, dmg: 17 }],
      play: [[0, "ult"], [40, "idle"], [50, "t1"], [64, "t6"], [78, "t6"], [92, "t2"], [108, "crouch"], [128, "jump"], [146, "t1"], [164, "idle"]],
    }) },
};
