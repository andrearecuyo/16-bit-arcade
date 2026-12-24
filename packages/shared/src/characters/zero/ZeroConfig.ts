import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const ZeroConfig: CharacterConfig = {
    name: "ZERO", epithet: "THE MACHINE", style: "PRECISION COMBAT", description: "Calculates, aims, fires. Two shots leave the cannon before you move.",
    stats: { attack: 7, defense: 8, speed: 4, range: 7, special: 7 },
    philosophy: "Observe, adapt, answer. A trick works on the machine twice at most.",
    motion: { gait: "skate", run: 0.92, airDash: 6.5 },
    look: {
      build: "athletic", skin: "#a8b0b8", eyes: "#50ff60", hair: { style: "bald", length: 0, color: "#606870" }, face: "mech", helm: "mech", top: "cyber", pants: "leggings", gloves: "gauntlet", boots: "greaves", accessory: "shoulderpads", weapon: "cannon",
      colors: { top: "#a0a8b4", trim: "#40f060", pants: "#404854", jacket: "#a0a8b4", gloves: "#8890a0", boots: "#788090", accent: "#b0b8c4", weapon: "#687080" }, stance: "boxer", victory: "point", energy: "#48ff60", energyStyle: "plasma",
    },
    costumes: {
      elite: { name: "ELITE", look: { colors: { top: "#28303c", trim: "#ff8020", pants: "#1c2028", gloves: "#3c4450", boots: "#30383f", accent: "#ff8020", weapon: "#4c5460" }, eyes: "#ff8020", skin: "#505860", back: "cape", energy: "#ff9030" } },
      legendary: { name: "LEGENDARY", look: { helm: "crown", back: "wings", skin: "#d8b850", eyes: "#60e0ff", colors: { top: "#e8c040", trim: "#50e0ff", pants: "#6c4c14", gloves: "#f0d060", boots: "#c89828", accent: "#fff0a0", cape: "#70e8ff", weapon: "#f0d060" }, energy: "#50e0ff" } },
    },
};
