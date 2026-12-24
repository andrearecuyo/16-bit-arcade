import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const Player1Config: CharacterConfig = {
    name: "PLAYER 1", epithet: "CRIMSON NOVA", style: "BALANCED MARTIAL ARTS", description: "A street champion who answers every style. Controls space with a charged sphere.",
    stats: { attack: 7, defense: 7, speed: 7, range: 6, special: 8 },
    philosophy: "Answers every style with the right tool, and grows stronger the longer the pressure holds.",
    motion: { gait: "sprint", run: 1 },
    // Read from docs/reference/player1.webp
    look: {
      build: "slim", skin: "#f2a874", eyes: "#4a2418", hair: { style: "bangs", length: 0.85, color: "#1c161e" }, top: "emblem", pants: "baggy", gloves: "wristbands", boots: "sneakers", accessory: "sash",
      colors: { top: "#282430", trim: "#d82820", pants: "#383240", jacket: "#282430", gloves: "#1c181f", boots: "#d02c20", accent: "#d82820" }, stance: "wide", victory: "fist", energy: "#f02cb4", energyStyle: "nova",
    },
    costumes: {
      elite: { name: "ELITE", look: { top: "plate", jacket: "sleeveless", gloves: "gauntlet", boots: "boots", colors: { top: "#f0ece4", trim: "#d8a030", pants: "#8c1420", jacket: "#b01c28", gloves: "#d8a030", boots: "#3c1014", accent: "#e8b840" }, energy: "#ff5030" } },
      legendary: { name: "LEGENDARY", look: { top: "plate", helm: "crown", back: "tattered", gloves: "gauntlet", boots: "greaves", hair: { style: "bangs", length: 1, color: "#c01838" }, eyes: "#ff50c0", colors: { top: "#1c1024", trim: "#ff38b0", pants: "#28122c", gloves: "#50204c", boots: "#50204c", accent: "#ff38b0", cape: "#a0104c" }, energy: "#ff38d0" } },
    },
};
