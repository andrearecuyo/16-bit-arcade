import type { CharacterConfig } from "../define.ts";

/** Who this fighter is: numbers, way of moving and looks. */
export const DraevenConfig: CharacterConfig = {
    name: "DRAEVEN", epithet: "BLOOD REAPER", style: "BLOOD MAGIC", description: "Lets you swing first. Turns your own strike into his, and heals from it.",
    stats: { attack: 7, defense: 5, speed: 5, range: 8, special: 6 },
    philosophy: "Power has a price, and he pays it on purpose.",
    motion: { gait: "stomp", run: 0.95 },
    look: {
      build: "athletic", skin: "#d8ccd0", eyes: "#ff2838", hair: { style: "long", length: 0.9, color: "#e4e0e8" }, top: "armor", pants: "trousers", jacket: "none", gloves: "gauntlet", boots: "greaves", accessory: "shoulderpads", back: "tattered", weapon: "scythe",
      colors: { top: "#3c1018", trim: "#c82030", pants: "#1c1218", jacket: "#5c1018", gloves: "#4c1820", boots: "#2c1218", accent: "#701420", cape: "#700c18", weapon: "#d82838" }, stance: "classic", victory: "kneel", energy: "#f01830", energyStyle: "blood",
    },
    costumes: {
      elite: { name: "ELITE", look: { helm: "none", jacket: "longcoat", back: "none", accessory: "necklace", top: "gi", hair: { style: "slick", length: 1, color: "#281c20" }, colors: { top: "#e0d8d0", trim: "#c0a050", pants: "#28202c", jacket: "#28182c", gloves: "#c0a050", boots: "#28182c", accent: "#c0a050", weapon: "#e8d8a0" }, energy: "#ff5060" } },
      legendary: { name: "LEGENDARY", look: { helm: "horns", back: "wings", eyes: "#ffe040", hair: { style: "long", length: 1, color: "#701018" }, colors: { top: "#180c10", trim: "#ff4020", pants: "#140c10", gloves: "#50141c", boots: "#381018", accent: "#a01c18", cape: "#a81420", weapon: "#ff6030" }, energy: "#ff3018" } },
    },
};
