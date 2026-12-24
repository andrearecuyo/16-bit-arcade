import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const PhoenixConfig: CharacterConfig = {
    name: "PHOENIX", epithet: "THE INFERNO", style: "AERIAL KICKBOXING", description: "At home in the air, with a rising strike that cannot be stopped.",
    stats: { attack: 9, defense: 6, speed: 8, range: 6, special: 8 },
    philosophy: "The ground is only where the next flight starts.",
    motion: { gait: "sprint", run: 1.05, airJumps: 1, glide: 1.3 },
    look: {
      build: "slim", skin: "#f0bc94", eyes: "#30c060", hair: { style: "long", length: 0.9, color: "#e05820" }, top: "plate", pants: "leggings", jacket: "none", gloves: "gauntlet", boots: "greaves", accessory: "belt",
      colors: { top: "#d83818", trim: "#ffc840", pants: "#7c1c20", jacket: "#e04c1c", gloves: "#f0902c", boots: "#b02c18", accent: "#ffd040" }, stance: "classic", victory: "arms", energy: "#ff7820", energyStyle: "flame",
    },
    costumes: {
      elite: { name: "ELITE", look: { top: "crop", jacket: "sleeveless", boots: "boots", hair: { style: "ponytail", length: 1, color: "#ffb030" }, colors: { top: "#f0a020", trim: "#fff0b0", pants: "#2c1420", jacket: "#e04c1c", gloves: "#3c1c28", boots: "#3c1c28", accent: "#e04c1c" }, energy: "#ffb020" } },
      legendary: { name: "LEGENDARY", look: { back: "wings", helm: "crown", accessory: "tassets", hair: { style: "long", length: 1, color: "#38a0ff" }, eyes: "#60e0ff", colors: { top: "#1c3c9c", trim: "#90f0ff", pants: "#14205c", gloves: "#3c78e0", boots: "#2850b8", accent: "#90f0ff", cape: "#40a8ff" }, energy: "#40b0ff" } },
    },
};
