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
export const ULT_COST = 100;
export const STUN_LIMIT = 100;
export const MAX_COMBO = 9;

/** Input bitmask: the ONLY thing a client may tell the server about combat. */
export const IN = {
  LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, LP: 16, HP: 32, LK: 64, HK: 128, BLOCK: 256, SPECIAL: 512, ULT: 1024, SKILL: 2048,
} as const;
export const INPUT_MASK = 4095;
export const ATTACK_MASK = IN.LP | IN.HP | IN.LK | IN.HK | IN.SPECIAL | IN.ULT | IN.SKILL;

/** The eight world stages, then the three classic ones. */
export const WORLD_STAGES = ["passage", "petra", "colosseum", "cloud", "sun", "moonlit", "summit", "empire"] as const;
export const CLASSIC_STAGES = ["sakura", "neon", "dragon"] as const;
export const STAGES = [...WORLD_STAGES, ...CLASSIC_STAGES] as const;
export type StageId = (typeof STAGES)[number];
export interface StageInfo { name: string; place: string; blurb: string; /** times of day this stage can appear in; the first is its usual one */ times: readonly [string, ...string[]] }
export const STAGE_INFO: Record<StageId, StageInfo> = {
  passage: { name: "DRAGON'S PASSAGE", place: "GREAT WALL, CHINA", blurb: "A watchtower road along the mountain peaks, with banners in the wind", times: ["sunset", "dawn", "night"] },
  petra: { name: "THE LOST KINGDOM", place: "PETRA, JORDAN", blurb: "A temple carved in rose rock at the end of a desert canyon", times: ["sunset", "night"] },
  colosseum: { name: "ARENA OF CHAMPIONS", place: "COLOSSEUM, ROME", blurb: "Sand, fire bowls and a crowd that never sits down", times: ["day", "sunset", "night"] },
  cloud: { name: "CLOUD KINGDOM", place: "MACHU PICCHU, PERU", blurb: "Stone terraces above the clouds, waterfalls below", times: ["day", "dawn"] },
  sun: { name: "TEMPLE OF THE SUN", place: "CHICHEN ITZA, MEXICO", blurb: "A stepped pyramid in the jungle, lit by the rays of the sun", times: ["day", "sunset"] },
  moonlit: { name: "MOONLIT SANCTUARY", place: "TAJ MAHAL, INDIA", blurb: "White marble and a still pool under a full moon", times: ["night", "dawn"] },
  summit: { name: "HEAVENLY SUMMIT", place: "CHRIST THE REDEEMER, RIO", blurb: "A mountain-top terrace over the bay, clouds at your feet", times: ["sunset", "day", "night"] },
  empire: { name: "FORGOTTEN EMPIRE", place: "ANGKOR WAT, CAMBODIA", blurb: "Temple towers held by giant roots, fireflies on the water", times: ["dusk", "dawn"] },
  sakura: { name: "SAKURA TEMPLE", place: "CLASSIC", blurb: "Falling petals at the mountain pagoda", times: ["sunset"] },
  neon: { name: "NEON DISTRICT", place: "CLASSIC", blurb: "Rain and holograms in the lower city", times: ["night"] },
  dragon: { name: "DRAGON ARENA", place: "CLASSIC", blurb: "Old stone, older fire", times: ["night"] },
};
