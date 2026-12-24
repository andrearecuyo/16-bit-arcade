import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const KageAbilities: CharacterAbilities = {
  special: { name: "SHADOW STRIKE", blurb: "Three silhouettes close on the opponent. Only one is real, and it comes from behind.", pose: "slash", range: [60, 400], move: move(22, 5, 20, 17, [{ at: 5, to: 17, do: "invincible" }, { at: 14, do: "blink", gap: 40 }], { launch: 4.6, knockdown: true }) },
  techniques: [
    tech("PHANTOM CLAW", "n", "jab", "strike", 36, [0, 70], "A rapid double slash.", [6, 8, 12, 4.5], [], { hits: 2, every: 4, step: 12, hitstun: 19 }),
    tech("SHADOW STEP", "f", "vanish", "dash", 90, [80, 240], "Leave a shadow standing and step through space. Cancels into anything.", [3, 0, 12, 0], [{ at: 1, do: "echo" }, { at: 2, to: 9, do: "invincible" }, { at: 9, do: "blink", gap: 96, to: "ahead" }], { free: 10 }),
    tech("NIGHTFALL COUNTER", "b", "parry", "counter", 120, [0, 90], "Struck, he is already behind you.", [25, 5, 20, 9], [{ at: 2, to: 20, do: "counter", blink: 38, gain: 0, hold: 34, shots: false }], { launch: 4.6, knockdown: true }),
    tech("PHANTOM CLONE", "d", "vanish", "clone", 200, [60, 220], "A short-lived double runs in and kicks.", [10, 0, 16, 7], [{ at: 8, do: "echo", act: "hk", x: 8, vx: 4.2, wait: 6 }]),
    tech("VOID REVERSAL", "u", "vanish", "dash", 90, [120, 400], "Trade places with a waiting shadow.", [6, 0, 10, 0], [{ at: 2, to: 8, do: "invincible" }, { at: 6, do: "blink", gap: 0, to: "echo" }], { free: 8 }),
    tech("ECLIPSE KICK", "a", "dive", "air", 90, [0, 320], "Vanish in the air and come down behind the opponent.", [14, 14, 30, 9], [{ at: 2, to: 11, do: "invincible" }, { at: 10, do: "blink", gap: 26 }, { at: 11, do: "rise", vy: -5.5, vx: 2.2 }], { zone: "down", height: "high", landLag: 18 }),
  ],
  summons: { shadow: { look: "body", x: 0, y: 0, vx: 0, w: 0, h: 0, life: 320, body: true, dmg: 0.6, by: "d" } },
  ultimate: { name: "THOUSAND NIGHT BLADES", blurb: "The arena goes dark, clones surround the opponent and one great cross ends it.", pose: "slash", range: [30, 400],
    move: ult(24, 6, 26, 6, [{ at: 18, do: "blink", gap: 44 }, shot(22, { look: "blade", x: 0, y: 150, vx: 0, vy: -13, w: 34, h: 50, life: 14, foe: true })]),
    finish: finish(180, {
      me: [[0, -56, 0], [20, -56, 0], [40, 0, 130], [130, 0, 140], [148, 0, 40], [160, 56, 0], [180, 60, 0]],
      foe: [[0, 0, 0], [30, 0, 10], [130, 0, 26], [150, 0, 12], [180, 30, 0]],
      beats: [{ at: 52, dmg: 4 }, { at: 66, dmg: 4 }, { at: 80, dmg: 4 }, { at: 94, dmg: 4 }, { at: 108, dmg: 4 }, { at: 150, dmg: 16 }],
      play: [[0, "idle"], [18, "crouch"], [24, "jump"], [120, "t6"], [140, "jp"], [158, "land"], [168, "idle"]],
      hide: [[36, 120]],
    }) },
};
