import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const MarinaConfig: CharacterConfig = {
    name: "MARINA", epithet: "ABYSS QUEEN", style: "TRIDENT ARTS", description: "Moves like the tide: long reach going out, a wave coming in.",
    stats: { attack: 7, defense: 7, speed: 6, range: 9, special: 7 },
    philosophy: "Water does not stop. One strike runs into the next.",
    motion: { gait: "glide", run: 1.02, gravity: 0.82, slide: 0.8, airJumps: 1 },
    look: {
      build: "slim", skin: "#c8e0d0", eyes: "#30e0c8", hair: { style: "long", length: 1, color: "#1c8c94" }, helm: "crown", top: "plate", pants: "leggings", gloves: "gauntlet", boots: "greaves", accessory: "tassets", weapon: "trident",
      colors: { top: "#18a098", trim: "#f0d890", pants: "#14406c", jacket: "#18a098", gloves: "#1c6c9c", boots: "#1c5c8c", accent: "#28c0b0", weapon: "#f0d890" }, stance: "wide", victory: "raise", energy: "#30d0e8", energyStyle: "water",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "none", top: "crop", accessory: "sash", hair: { style: "ponytail", length: 1, color: "#f08070" }, colors: { top: "#f0f0e8", trim: "#f08070", pants: "#28507c", gloves: "#f0f0e8", boots: "#f0f0e8", accent: "#f08070", weapon: "#ffc0a8" }, energy: "#60c0ff" } },
      legendary: { name: "LEGENDARY", look: { helm: "horns", back: "cape", eyes: "#a0ff60", hair: { style: "long", length: 1, color: "#5030a0" }, colors: { top: "#1c1450", trim: "#80ffa0", pants: "#140c38", gloves: "#30208c", boots: "#281c78", accent: "#50d088", cape: "#2c1c80", weapon: "#a0ffc0" }, energy: "#60ffb0" } },
    },
};
