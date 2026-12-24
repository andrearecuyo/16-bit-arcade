import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const FrostConfig: CharacterConfig = {
    name: "FROST", epithet: "THE ETERNAL WINTER", style: "SWORDSMANSHIP", description: "A patient swordsman. Keeps you at the end of his blade, then freezes the way out.",
    stats: { attack: 6, defense: 6, speed: 5, range: 8, special: 7 },
    philosophy: "Wait, answer once, and let the cold do the rest.",
    motion: { gait: "glide", run: 0.95, slide: 0.84 },
    look: {
      build: "athletic", skin: "#e4bca4", eyes: "#50c8ff", hair: { style: "slick", length: 0.8, color: "#d8e8f8" }, top: "armor", pants: "trousers", gloves: "gauntlet", boots: "greaves", accessory: "shoulderpads", back: "cape", weapon: "sword",
      colors: { top: "#5880b4", trim: "#e0f4ff", pants: "#202c48", jacket: "#5078a8", gloves: "#a0b8d4", boots: "#5878a4", accent: "#c0d4e8", cape: "#2c5cb0", weapon: "#a8f0ff" }, stance: "classic", victory: "raise", energy: "#50c8ff", energyStyle: "ice",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "hood", jacket: "longcoat", back: "none", accessory: "belt", top: "tee", colors: { top: "#28303c", trim: "#c0d8e8", pants: "#1c2430", jacket: "#e8f0f8", gloves: "#404c5c", boots: "#28303c", accent: "#5078a8", weapon: "#d8f8ff" }, energy: "#90e0ff" } },
      legendary: { name: "LEGENDARY", look: { helm: "crown", back: "wings", skin: "#90b8dc", eyes: "#f0ffff", hair: { style: "long", length: 1, color: "#f0f8ff" }, colors: { top: "#3860c0", trim: "#c0f8ff", pants: "#20306c", gloves: "#5080e0", boots: "#4068c8", accent: "#80d8ff", cape: "#90e0ff", weapon: "#e8ffff" }, energy: "#70f0ff" } },
    },
};
