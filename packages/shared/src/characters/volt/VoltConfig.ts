import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const VoltConfig: CharacterConfig = {
    name: "VOLT", epithet: "THE STORM", style: "CYBER KICKBOXING", description: "The quickest hands in the city. Crosses the screen before you can blink.",
    stats: { attack: 7, defense: 5, speed: 10, range: 5, special: 8 },
    philosophy: "Never stop moving. Standing still is how the charge is lost.",
    motion: { gait: "sprint", run: 1.25, airJumps: 1, airDash: 7 },
    look: {
      build: "slim", skin: "#d8a080", eyes: "#40e0ff", hair: { style: "bob", length: 0.4, color: "#e8f4ff" }, face: "visor", top: "cyber", pants: "leggings", gloves: "gauntlet", boots: "greaves", accessory: "none",
      colors: { top: "#b8c4d4", trim: "#28c8ff", pants: "#2c3448", jacket: "#b8c4d4", gloves: "#98a8bc", boots: "#8898b0", accent: "#28c8ff" }, stance: "boxer", victory: "point", energy: "#38d0ff", energyStyle: "volt",
    },
    costumes: {
      elite: { name: "ELITE", look: { face: "none", jacket: "hooded", hair: { style: "bob", length: 0.6, color: "#ff50b0" }, boots: "sneakers", colors: { top: "#1c1c2c", trim: "#ffe040", pants: "#1c1c2c", jacket: "#f0c820", gloves: "#30304c", boots: "#f0c820", accent: "#ffe040" }, energy: "#ffe040" } },
      legendary: { name: "LEGENDARY", look: { helm: "mech", back: "wings", hair: { style: "ponytail", length: 1, color: "#40f0ff" }, colors: { top: "#f0f8ff", trim: "#8040ff", pants: "#4c2c90", gloves: "#d0dcf0", boots: "#c0cce8", accent: "#8040ff", cape: "#70f0ff" }, energy: "#a060ff" } },
    },
};
