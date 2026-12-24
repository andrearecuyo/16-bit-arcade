import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const TitanConfig: CharacterConfig = {
    name: "TITAN", epithet: "THE COLOSSUS", style: "TITAN WRESTLING", description: "Slow, heavy, hard to move. His slam shakes the ground.",
    stats: { attack: 9, defense: 9, speed: 3, range: 5, special: 5 },
    philosophy: "Walk through it. Every blow taken is weight behind the next one.",
    motion: { gait: "stomp", run: 0.82 },
    look: {
      build: "heavy", skin: "#a86c48", eyes: "#ffc040", hair: { style: "mohawk", length: 0.5, color: "#d8d4cc" }, face: "beard", top: "armor", pants: "trousers", gloves: "gauntlet", boots: "greaves", accessory: "shoulderpads",
      colors: { top: "#a86830", trim: "#f0c048", pants: "#54381e", jacket: "#a86830", gloves: "#b87838", boots: "#8c5428", accent: "#e8a830" }, stance: "boxer", victory: "flex", energy: "#ffa028", energyStyle: "quake",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "horns", top: "bare", back: "cape", hair: { style: "bald", length: 0, color: "#d8d4cc" }, colors: { top: "#6c7484", trim: "#c0c8d4", pants: "#2c3444", gloves: "#7c8494", boots: "#5c6474", accent: "#8c94a4", cape: "#9c2020" }, energy: "#ff6030" } },
      legendary: { name: "LEGENDARY", look: { helm: "crown", back: "cape", skin: "#7c8494", eyes: "#60ffe0", hair: { style: "mohawk", length: 1, color: "#40e0c8" }, colors: { top: "#e8e0c8", trim: "#30c8b0", pants: "#3c4450", gloves: "#d8d0b8", boots: "#c0b89c", accent: "#30c8b0", cape: "#145c58" }, energy: "#40ffd8" } },
    },
};
