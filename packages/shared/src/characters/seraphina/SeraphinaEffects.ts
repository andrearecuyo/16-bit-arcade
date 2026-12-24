import type { Fx } from "../effects.ts";

export const SeraphinaEffects: Fx = {
  element: "holy", trail: "feather", palette: ["#806018", "#e8b830", "#ffe890", "#ffffff"],
  techniques: ["strike", "cast", "guard", "guard", "vanish", "slam"],
  finish: [{ at: 0, fx: "dark", to: 172, color: "#201408", k: 0.45 }, { at: 16, fx: "scene", to: 168 }, { at: 62, fx: "rain", to: 130 }, { at: 156, fx: "impact" }, { at: 156, fx: "blast", size: 2 }],
  voice: { wave: "sine", pitch: 659, air: 7200, body: 160, motif: [0, 4, 7, 12], tail: "chime" },
};
