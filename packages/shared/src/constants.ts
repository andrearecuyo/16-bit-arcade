export const TICK_RATE = 60;
export const TICK_MS = 1000 / TICK_RATE;
export const VIEW_W = 480;
export const VIEW_H = 270;
export const STAGE_W = 720;
export const WALL = 26;
export const GRAVITY = 0.5;
export const ROUND_SECONDS = 99;
export const ROUNDS_TO_WIN = 2;
export const MAX_ROUNDS = 5;
export const MAX_ENERGY = 100;
export const SPECIAL_COST = 50;
export const STUN_LIMIT = 100;
export const MAX_COMBO = 9;

/** Input bitmask: the ONLY thing a client may tell the server about combat. */
export const IN = {
  LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, LP: 16, HP: 32, LK: 64, HK: 128, BLOCK: 256, SPECIAL: 512,
} as const;
export const INPUT_MASK = 1023;
export const ATTACK_MASK = IN.LP | IN.HP | IN.LK | IN.HK | IN.SPECIAL;

export const STAGES = ["sakura", "neon", "dragon"] as const;
export type StageId = (typeof STAGES)[number];
export const STAGE_INFO: Record<StageId, { name: string; blurb: string }> = {
  sakura: { name: "SAKURA TEMPLE", blurb: "Falling petals at the mountain pagoda" },
  neon: { name: "NEON DISTRICT", blurb: "Rain and holograms in the lower city" },
  dragon: { name: "DRAGON ARENA", blurb: "Old stone, older fire" },
};
