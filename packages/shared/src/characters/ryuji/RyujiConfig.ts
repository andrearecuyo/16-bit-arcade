import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const RyujiConfig: CharacterConfig = {
    name: "RYUJI", epithet: "THE DRAGON KING", style: "SAMURAI SWORDPLAY", description: "Every cut is meant to be the last one. Breathes fire when you come too close.",
    stats: { attack: 9, defense: 6, speed: 4, range: 8, special: 5 },
    philosophy: "Three stances, one blade. Choose the right one before the cut.",
    motion: { gait: "glide", run: 1 },
    look: {
      build: "athletic", skin: "#d8a478", eyes: "#ffb020", hair: { style: "ponytail", length: 0.8, color: "#201418" }, face: "none", helm: "kabuto", top: "armor", pants: "gi", gloves: "gauntlet", boots: "greaves", accessory: "tassets", weapon: "katana",
      colors: { top: "#8c1c20", trim: "#f0b838", pants: "#30141c", jacket: "#8c1c20", gloves: "#701820", boots: "#601820", accent: "#a82424", weapon: "#e8e4dc" }, stance: "wide", victory: "bow", energy: "#ff8020", energyStyle: "flame",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "none", top: "gi", hair: { style: "ponytail", length: 1, color: "#c8c4c0" }, face: "beard", accessory: "sash", colors: { top: "#1c2c4c", trim: "#e0d8c0", pants: "#14203c", gloves: "#28385c", boots: "#28385c", accent: "#c89830", weapon: "#f0ece0" }, energy: "#60a0ff" } },
      legendary: { name: "LEGENDARY", look: { back: "cape", eyes: "#50ffb0", colors: { top: "#0c6048", trim: "#ffe068", pants: "#10382c", gloves: "#188060", boots: "#14684c", accent: "#20a078", cape: "#ffc030", weapon: "#a0ffd8" }, energy: "#40ff98" } },
    },
};
