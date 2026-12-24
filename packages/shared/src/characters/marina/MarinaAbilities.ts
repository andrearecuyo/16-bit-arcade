import { finish, move, shot, tech, ult, type CharacterAbilities } from "../define.ts";

export const MarinaAbilities: CharacterAbilities = {
  special: { name: "TIDAL WAVE", blurb: "A glowing wave rolls across the floor and carries the opponent with it.", pose: "cast", range: [70, 300], move: move(19, 0, 24, 9, [shot(19, { look: "tide", x: 40, y: 27, vx: 4.2, w: 44, h: 54, life: 62, hits: 2, every: 10 })], { push: 5.5, launch: 5, knockdown: true }) },
  summons: { breaker: { look: "splash", x: 0, y: 24, vx: 0, w: 74, h: 46, life: 14, dmg: 0.4, by: "a" } },
  techniques: [
    tech("AQUA THRUST", "n", "thrust", "strike", 30, [30, 110], "A long, quick thrust of the trident.", [8, 6, 14, 8.6], [], { step: 18 }),
    tech("UNDERTOW", "f", "pull", "shot", 110, [110, 280], "A current that drags the opponent closer.", [13, 0, 22, 6], [shot(13, { look: "splash", x: 44, y: 18, vx: 6.5, w: 34, h: 32, life: 40, height: "low" })], { pull: true, push: 7, hitstun: 30 }),
    tech("WHIRLPOOL GUARD", "b", "shield", "guard", 200, [40, 200], "A standing whirlpool that stops shots and catches whoever walks into it.", [6, 0, 20, 6], [shot(6, { look: "whirl", x: 40, y: 40, vx: 0, w: 32, h: 76, life: 56, wall: true, hits: 2, dmg: 0.9, pull: true })], { push: 1, hitstun: 22 }),
    tech("WAVE SWEEP", "d", "sweep", "strike", 60, [0, 100], "A low turn of the shaft.", [10, 8, 18, 8], [], { height: "low", knockdown: true, launch: 3.4, step: 10 }),
    tech("TIDAL LEAP", "u", "upper", "launch", 90, [0, 110], "Rides a column of water up and over.", [6, 14, 30, 9], [{ at: 6, do: "rise", vy: 8.6, vx: 2.6 }], { zone: "up", launch: 6, landLag: 14, free: 26 }),
    tech("OCEAN BREAKER", "a", "overhead", "air", 90, [0, 140], "A falling slam that throws up a wall of water.", [10, 24, 40, 11], [{ at: 9, do: "rise", vy: -8, vx: 1.8 }], { zone: "down", height: "high", landLag: 26, knockdown: true, launch: 4.6, onLand: { look: "splash", x: 24, y: 24, vx: 0, w: 74, h: 46, life: 14, dmg: 0.4 } }),
  ],
  ultimate: { name: "TIDAL CATACLYSM", blurb: "The floor floods, a whirlpool turns behind her and a great wave falls.", pose: "raise", range: [40, 400],
    move: ult(28, 0, 34, 7, [shot(28, { look: "tide", x: 10, y: 60, vx: 5, w: 76, h: 120, life: 110 })], { push: 4.4 }),
    finish: finish(194, {
      me: [[0, -84, 0], [30, -84, 0], [50, -80, 24], [150, -80, 30], [172, -70, 0], [194, -60, 0]],
      foe: [[0, 0, 0], [50, 0, 20], [80, -20, 46], [110, 20, 70], [130, 0, 60], [156, 0, 0], [194, 34, 0]],
      beats: [{ at: 62, dmg: 4 }, { at: 84, dmg: 4 }, { at: 106, dmg: 4 }, { at: 154, dmg: 25 }],
      play: [[0, "ult"], [40, "win"], [90, "ult"], [130, "t6"], [164, "idle"], [178, "win"]],
    }) },
};
