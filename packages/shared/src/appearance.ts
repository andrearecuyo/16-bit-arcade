export const HAIR_STYLES = ["bangs", "spiky", "slick", "ponytail", "long", "mohawk", "bob", "afro", "bald"] as const;
export const FACES = ["none", "scar", "warpaint", "beard", "mask", "visor", "veil", "mech"] as const;
export const TOPS = ["tank", "tee", "gi", "bare", "armor", "crop", "emblem", "plate", "cyber"] as const;
export const PANTS = ["trousers", "baggy", "shorts", "gi", "leggings"] as const;
export const JACKETS = ["none", "open", "hooded", "sleeveless", "longcoat"] as const;
export const GLOVES = ["none", "wristbands", "fingerless", "boxing", "wraps", "gauntlet"] as const;
export const BOOTS = ["boots", "sneakers", "barefoot", "wraps", "greaves"] as const;
export const ACCESSORIES = ["none", "headband", "scarf", "belt", "sash", "shoulderpads", "necklace", "tassets"] as const;
export const HELMS = ["none", "kabuto", "crown", "hood", "halo", "horns", "mech"] as const;
export const BACKS = ["none", "cape", "tattered", "wings"] as const;
export const WEAPONS = ["none", "sword", "katana", "ninjato", "blades", "trident", "scythe", "cannon"] as const;
export const BUILDS = ["slim", "athletic", "heavy"] as const;
export const STANCES = ["classic", "wide", "low", "boxer"] as const;
export const VICTORIES = ["fist", "arms", "crossed", "raise", "bow", "kneel", "point", "flex", "float"] as const;
export const ENERGY_STYLES = ["nova", "void", "quake", "flame", "volt", "ice", "light", "sand", "blood", "water", "plasma"] as const;

export interface OutfitColors { top: string; trim: string; pants: string; jacket: string; gloves: string; boots: string; accent: string; cape: string; weapon: string }

export interface Appearance {
  build: (typeof BUILDS)[number];
  skin: string;
  eyes: string;
  hair: { style: (typeof HAIR_STYLES)[number]; length: number; color: string };
  face: (typeof FACES)[number];
  top: (typeof TOPS)[number];
  pants: (typeof PANTS)[number];
  jacket: (typeof JACKETS)[number];
  gloves: (typeof GLOVES)[number];
  boots: (typeof BOOTS)[number];
  accessory: (typeof ACCESSORIES)[number];
  helm: (typeof HELMS)[number];
  back: (typeof BACKS)[number];
  weapon: (typeof WEAPONS)[number];
  colors: OutfitColors;
  stance: (typeof STANCES)[number];
  victory: (typeof VICTORIES)[number];
  energy: string;
  energyStyle: (typeof ENERGY_STYLES)[number];
}

export const VARIANTS = ["original", "crimson", "shadow", "electric", "golden", "neon", "custom"] as const;
export type Variant = (typeof VARIANTS)[number];
export const VARIANT_INFO: Record<Variant, { name: string; swatch: string }> = {
  original: { name: "ORIGINAL", swatch: "#e8e0d0" },
  crimson: { name: "CRIMSON", swatch: "#d0203c" },
  shadow: { name: "SHADOW BLACK", swatch: "#23222e" },
  electric: { name: "ELECTRIC BLUE", swatch: "#1f7bff" },
  golden: { name: "GOLDEN", swatch: "#f0b428" },
  neon: { name: "NEON PURPLE", swatch: "#a034f0" },
  custom: { name: "CUSTOM", swatch: "#3cd0a0" },
};
const VARIANT_COLORS: Record<Exclude<Variant, "original" | "custom">, OutfitColors & { energy: string }> = {
  crimson: { top: "#b01830", trim: "#ffd0b0", pants: "#4a1020", jacket: "#d8283c", gloves: "#f04848", boots: "#380c18", accent: "#ffb038", cape: "#8c1024", weapon: "#ffd8c0", energy: "#ff2858" },
  shadow: { top: "#24232f", trim: "#6c6a80", pants: "#17161f", jacket: "#30303e", gloves: "#44424f", boots: "#101018", accent: "#a02038", cape: "#1c1a28", weapon: "#8c88a8", energy: "#7a5cff" },
  electric: { top: "#1c5ce0", trim: "#c8f0ff", pants: "#12307c", jacket: "#2888ff", gloves: "#50d8ff", boots: "#0c1c4c", accent: "#fff060", cape: "#1848c0", weapon: "#b8f0ff", energy: "#38c8ff" },
  golden: { top: "#d89818", trim: "#fff4c0", pants: "#6c4410", jacket: "#f4bc30", gloves: "#ffe070", boots: "#482c0c", accent: "#d03020", cape: "#b87010", weapon: "#fff0a0", energy: "#ffd038" },
  neon: { top: "#8420d8", trim: "#ff9cf8", pants: "#341060", jacket: "#b840ff", gloves: "#ff48d0", boots: "#200840", accent: "#38ffd0", cape: "#6010b0", weapon: "#70ffe0", energy: "#ff38f0" },
};

/** Applies a colour variant to the clothing only: skin, hair and shape keep the character's identity. */
export function applyVariant(a: Appearance, v: Variant, custom?: Partial<OutfitColors>): Appearance {
  if (v === "original") return a;
  if (v === "custom") return { ...a, colors: { ...a.colors, ...custom } };
  const { energy, ...colors } = VARIANT_COLORS[v];
  return { ...a, colors, energy };
}

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);
const pick = <T extends readonly string[]>(l: T, v: unknown, d: T[number]): T[number] => (l.includes(v as string) ? (v as T[number]) : d);

export const DEFAULT_APPEARANCE: Appearance = {
  build: "athletic", skin: "#e0a878", eyes: "#4a2c24",
  hair: { style: "spiky", length: 0.5, color: "#30202c" }, face: "none",
  top: "tee", pants: "trousers", jacket: "none", gloves: "fingerless", boots: "boots", accessory: "none", helm: "none", back: "none", weapon: "none",
  colors: { top: "#e8e4dc", trim: "#d02840", pants: "#30405c", jacket: "#c02038", gloves: "#30303c", boots: "#28242c", accent: "#d02840", cape: "#a01c30", weapon: "#c8d0dc" },
  stance: "classic", victory: "fist", energy: "#ff2868", energyStyle: "nova",
};

/** Rebuilds an appearance from untrusted JSON. Anything unknown falls back to the default. */
export function sanitizeAppearance(raw: unknown, d: Appearance = DEFAULT_APPEARANCE): Appearance {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const h = a.hair && typeof a.hair === "object" ? a.hair : {}, c = a.colors && typeof a.colors === "object" ? a.colors : {};
  const len = Number(h.length);
  return {
    build: pick(BUILDS, a.build, d.build), skin: hex(a.skin, d.skin), eyes: hex(a.eyes, d.eyes),
    hair: { style: pick(HAIR_STYLES, h.style, d.hair.style), length: Number.isFinite(len) ? Math.min(1, Math.max(0, len)) : d.hair.length, color: hex(h.color, d.hair.color) },
    face: pick(FACES, a.face, d.face), top: pick(TOPS, a.top, d.top), pants: pick(PANTS, a.pants, d.pants),
    jacket: pick(JACKETS, a.jacket, d.jacket), gloves: pick(GLOVES, a.gloves, d.gloves), boots: pick(BOOTS, a.boots, d.boots),
    accessory: pick(ACCESSORIES, a.accessory, d.accessory), helm: pick(HELMS, a.helm, d.helm), back: pick(BACKS, a.back, d.back), weapon: pick(WEAPONS, a.weapon, d.weapon),
    colors: {
      top: hex(c.top, d.colors.top), trim: hex(c.trim, d.colors.trim), pants: hex(c.pants, d.colors.pants), jacket: hex(c.jacket, d.colors.jacket),
      gloves: hex(c.gloves, d.colors.gloves), boots: hex(c.boots, d.colors.boots), accent: hex(c.accent, d.colors.accent), cape: hex(c.cape, d.colors.cape), weapon: hex(c.weapon, d.colors.weapon),
    },
    stance: pick(STANCES, a.stance, d.stance), victory: pick(VICTORIES, a.victory, d.victory),
    energy: hex(a.energy, d.energy), energyStyle: pick(ENERGY_STYLES, a.energyStyle, d.energyStyle),
  };
}
