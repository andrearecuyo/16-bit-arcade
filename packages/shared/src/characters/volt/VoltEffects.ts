import type { Fx } from "../effects.ts";

export const VoltEffects: Fx = {
  element: "storm", trail: "zap", palette: ["#082050", "#1878ff", "#38e0ff", "#ffffff"],
  techniques: ["strike", "rush", "guard", "spin", "rise", "spin"],
  finish: [{ at: 0, fx: "dark", to: 150, color: "#000818", k: 0.7 }, { at: 8, fx: "scene", to: 134 }, { at: 24, fx: "slashes", to: 76, n: 18 }, { at: 90, fx: "orb", to: 130, y: 190, size: 2.2 }, { at: 134, fx: "impact" }, { at: 134, fx: "blast", size: 1.8 }],
  voice: { wave: "square", pitch: 440, air: 5200, body: 100, motif: [0, 12, 7, 24], tail: "crackle" },
};
