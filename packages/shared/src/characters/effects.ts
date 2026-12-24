/** What a fighter looks and sounds like in motion. Data only: VFXManager and SFXManager in the web app perform it. */
export const ELEMENTS = ["nova", "shadow", "stone", "fire", "ice", "storm", "dragon", "holy", "sand", "blood", "water", "plasma"] as const;
export type Element = (typeof ELEMENTS)[number];
/** Shape left in the air by a strike. */
export type Trail = "arc" | "claw" | "crush" | "flame" | "frost" | "zap" | "katana" | "feather" | "cross" | "reap" | "ripple" | "hex";
/** One thing that happens on screen during the finish of an ultimate. */
export type Beat =
  | { at: number; fx: "dark"; to: number; color: string; k?: number }
  | { at: number; fx: "slashes"; to: number; n: number }
  | { at: number; fx: "orb"; to: number; y: number; size: number }
  | { at: number; fx: "blast"; size?: number }
  | { at: number; fx: "impact" }
  | { at: number; fx: "scene"; to: number }
  | { at: number; fx: "rain"; to: number }
  | { at: number; fx: "text"; text: string };
export interface Voice {
  /** wave and pitch of this fighter's strikes, and the colour of the noise in them */
  wave: "square" | "sawtooth" | "triangle" | "sine"; pitch: number; air: number; body: number;
  /** notes played by the special and, higher and longer, by the ultimate */
  motif: number[];
  tail: "crackle" | "boom" | "chime" | "gust" | "splash" | "glitch" | "growl" | "whisper";
}
export interface Fx {
  element: Element; trail: Trail;
  /** dark, main, light, core */
  palette: [string, string, string, string];
  /** effect played by each technique, in order */
  techniques: ("strike" | "spin" | "rush" | "burst" | "guard" | "rise" | "slam" | "vanish" | "pull" | "cast")[];
  finish: Beat[]; voice: Voice;
}
