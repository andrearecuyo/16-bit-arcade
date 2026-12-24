import type { Fx } from "../effects.ts";

export const ZeroEffects: Fx = {
  element: "plasma", trail: "hex", palette: ["#043010", "#18a038", "#48ff60", "#f0fff0"],
  techniques: ["strike", "rush", "guard", "spin", "cast", "burst"],
  finish: [{ at: 0, fx: "dark", to: 164, color: "#001408", k: 0.7 }, { at: 8, fx: "scene", to: 146 }, { at: 56, fx: "slashes", to: 100, n: 12 }, { at: 110, fx: "orb", to: 144, y: 60, size: 2 }, { at: 146, fx: "impact" }, { at: 146, fx: "blast", size: 2 }],
  voice: { wave: "square", pitch: 330, air: 3800, body: 85, motif: [0, 0, 12, 12], tail: "glitch" },
};
