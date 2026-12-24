import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const SeraphinaConfig: CharacterConfig = {
    name: "SERAPHINA", epithet: "THE DIVINE", style: "CELESTIAL ARTS", description: "Fights from a distance. Light falls exactly where you are standing.",
    stats: { attack: 6, defense: 7, speed: 7, range: 9, special: 9 },
    philosophy: "Guard perfectly, answer exactly, and judge from above.",
    motion: { gait: "glide", run: 0.9, gravity: 0.68, airJumps: 1, glide: 1 },
    look: {
      build: "slim", skin: "#f0c8a4", eyes: "#4090e0", hair: { style: "long", length: 1, color: "#f0d070" }, helm: "halo", top: "plate", pants: "leggings", gloves: "gauntlet", boots: "greaves", accessory: "tassets", back: "wings",
      colors: { top: "#f4f0e8", trim: "#e8b840", pants: "#e0d8d0", jacket: "#f4f0e8", gloves: "#e8b840", boots: "#e8dcc0", accent: "#f0c850", cape: "#fffbe8" }, stance: "classic", victory: "float", energy: "#ffe080", energyStyle: "light",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "crown", hair: { style: "ponytail", length: 1, color: "#e8e4f0" }, colors: { top: "#a8b8e0", trim: "#f0f4ff", pants: "#6878b0", gloves: "#d0d8f0", boots: "#c0c8e8", accent: "#f0f4ff", cape: "#c0d8ff" }, energy: "#a0c8ff" } },
      legendary: { name: "LEGENDARY", look: { helm: "horns", hair: { style: "long", length: 1, color: "#2c1c38" }, eyes: "#ff60a0", colors: { top: "#281c3c", trim: "#ff70b0", pants: "#1c1430", gloves: "#50306c", boots: "#40285c", accent: "#c04890", cape: "#5c3080" }, energy: "#ff80c8" } },
    },
};
