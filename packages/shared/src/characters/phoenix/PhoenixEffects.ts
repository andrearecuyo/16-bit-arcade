import type { Fx } from "../effects.ts";

export const PhoenixEffects: Fx = {
  element: "fire", trail: "flame", palette: ["#581000", "#e83c10", "#ff9020", "#fff4a0"],
  techniques: ["strike", "rush", "guard", "rise", "spin", "slam"],
  finish: [{ at: 0, fx: "dark", to: 170, color: "#100000", k: 0.82 }, { at: 8, fx: "orb", to: 30, y: 60, size: 0.5 }, { at: 30, fx: "scene", to: 120 }, { at: 100, fx: "scene", to: 150 }, { at: 148, fx: "impact" }, { at: 148, fx: "blast", size: 2.4 }],
  voice: { wave: "sawtooth", pitch: 220, air: 3000, body: 70, motif: [0, 5, 9, 17], tail: "crackle" },
};
