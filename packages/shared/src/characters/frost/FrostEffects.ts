import type { Fx } from "../effects.ts";

export const FrostEffects: Fx = {
  element: "ice", trail: "frost", palette: ["#0c2858", "#3080d0", "#80e0ff", "#ffffff"],
  techniques: ["strike", "rush", "guard", "cast", "cast", "rush"],
  finish: [{ at: 0, fx: "dark", to: 170, color: "#021430", k: 0.6 }, { at: 0, fx: "rain", to: 180 }, { at: 24, fx: "scene", to: 150 }, { at: 70, fx: "slashes", to: 118, n: 10 }, { at: 150, fx: "impact" }, { at: 150, fx: "blast", size: 1.8 }],
  voice: { wave: "triangle", pitch: 523, air: 6500, body: 120, motif: [0, 4, 11, 16], tail: "chime" },
};
