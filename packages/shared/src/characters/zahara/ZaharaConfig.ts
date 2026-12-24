import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const ZaharaConfig: CharacterConfig = {
    name: "ZAHARA", epithet: "SANDSTORM", style: "TWIN BLADES", description: "Never where the dust says she is. Draws you into the wind and cuts.",
    stats: { attack: 6, defense: 4, speed: 9, range: 7, special: 7 },
    philosophy: "The sand remembers where she has been. The opponent does not.",
    motion: { gait: "skate", run: 1.12, airDash: 6 },
    look: {
      build: "slim", skin: "#b07848", eyes: "#50e0b0", hair: { style: "long", length: 0.8, color: "#241812" }, face: "veil", helm: "none", top: "plate", pants: "gi", gloves: "wraps", boots: "wraps", accessory: "belt", weapon: "blades",
      colors: { top: "#d8a038", trim: "#fff0b8", pants: "#c89c64", jacket: "#d8a038", gloves: "#e8d0a0", boots: "#a87840", accent: "#c04028", weapon: "#ffe8b0" }, stance: "low", victory: "crossed", energy: "#ffc050", energyStyle: "sand",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "hood", top: "crop", colors: { top: "#1c5c6c", trim: "#f0c860", pants: "#143c4c", jacket: "#1c5c6c", gloves: "#f0e0c0", boots: "#2c4c54", accent: "#f0c860", weapon: "#e0f0f0" }, energy: "#40d8c8" } },
      legendary: { name: "LEGENDARY", look: { helm: "crown", back: "tattered", eyes: "#ffe060", accessory: "tassets", colors: { top: "#2c1c48", trim: "#ffd048", pants: "#3c2860", gloves: "#ffd048", boots: "#5c4080", accent: "#ffd048", cape: "#6c40a8", weapon: "#ffe070" }, energy: "#c080ff" } },
    },
};
