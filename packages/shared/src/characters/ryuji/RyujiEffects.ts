import type { Fx } from "../effects.ts";

export const RyujiEffects: Fx = {
  element: "dragon", trail: "katana", palette: ["#500808", "#c01818", "#ffb020", "#fff0c0"],
  techniques: ["strike", "rush", "guard", "burst", "rise", "slam"],
  finish: [{ at: 0, fx: "dark", to: 180, color: "#100000", k: 0.66 }, { at: 8, fx: "scene", to: 164 }, { at: 84, fx: "slashes", to: 146, n: 12 }, { at: 164, fx: "impact" }, { at: 164, fx: "blast", size: 2.2 }],
  voice: { wave: "sawtooth", pitch: 110, air: 1500, body: 55, motif: [0, 5, 7, 12], tail: "growl" },
};
