import type { Fx } from "../effects.ts";

export const TitanEffects: Fx = {
  element: "stone", trail: "crush", palette: ["#3c2410", "#a86828", "#ffa028", "#ffe8c0"],
  techniques: ["strike", "rush", "pull", "slam", "pull", "slam"],
  finish: [{ at: 0, fx: "dark", to: 170, color: "#180c04", k: 0.5 }, { at: 22, fx: "scene", to: 150 }, { at: 54, fx: "impact" }, { at: 128, fx: "impact" }, { at: 128, fx: "blast", size: 1.8 }, { at: 160, fx: "blast", size: 1.2 }],
  voice: { wave: "triangle", pitch: 65, air: 500, body: 40, motif: [0, 0, 5, -7], tail: "boom" },
};
