import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const KageConfig: CharacterConfig = {
    name: "KAGE", epithet: "THE SHADOW", style: "NINJUTSU", description: "Fast and fragile. Vanishes from in front of you and strikes from behind.",
    stats: { attack: 6, defense: 4, speed: 10, range: 6, special: 6 },
    philosophy: "Never be where the eye is. Make the opponent answer a shadow, then punish.",
    motion: { gait: "ninja", run: 1.18, airJumps: 1 },
    look: {
      build: "athletic", skin: "#d8b498", eyes: "#b070ff", hair: { style: "ponytail", length: 0.9, color: "#383450" }, face: "mask", helm: "hood", top: "armor", pants: "gi", gloves: "wraps", boots: "wraps", accessory: "scarf", weapon: "ninjato",
      colors: { top: "#2c2a40", trim: "#7848d8", pants: "#22202f", jacket: "#2c2a40", gloves: "#8c86a8", boots: "#565070", accent: "#8038e8", weapon: "#c0b8e8" }, stance: "low", victory: "crossed", energy: "#9048ff", energyStyle: "void",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "none", top: "gi", hair: { style: "ponytail", length: 1, color: "#e0dcec" }, colors: { top: "#e8e4f0", trim: "#5030a8", pants: "#c8c4d8", gloves: "#5030a8", boots: "#5030a8", accent: "#5030a8", weapon: "#f0e8ff" }, energy: "#7088ff" } },
      legendary: { name: "LEGENDARY", look: { helm: "horns", face: "mask", back: "tattered", accessory: "shoulderpads", gloves: "gauntlet", eyes: "#ff3050", colors: { top: "#181020", trim: "#e02850", pants: "#140c1c", gloves: "#3c2848", boots: "#3c2848", accent: "#4c2470", cape: "#3c0c58", weapon: "#ff5078" }, energy: "#d020ff" } },
    },
};
