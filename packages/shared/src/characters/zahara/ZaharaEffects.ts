import type { Fx } from "../effects.ts";

export const ZaharaEffects: Fx = {
  element: "sand", trail: "cross", palette: ["#604018", "#c89038", "#ffc850", "#fff4d0"],
  techniques: ["strike", "rush", "vanish", "cast", "vanish", "spin"],
  finish: [{ at: 0, fx: "dark", to: 170, color: "#201000", k: 0.5 }, { at: 0, fx: "rain", to: 170 }, { at: 44, fx: "scene", to: 150 }, { at: 52, fx: "slashes", to: 100, n: 14 }, { at: 156, fx: "impact" }, { at: 156, fx: "blast", size: 1.6 }],
  voice: { wave: "triangle", pitch: 294, air: 2600, body: 90, motif: [0, 1, 4, 8], tail: "gust" },
};
