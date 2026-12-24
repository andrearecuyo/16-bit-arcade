import type { Fx } from "../effects.ts";

export const MarinaEffects: Fx = {
  element: "water", trail: "ripple", palette: ["#04284c", "#1070a0", "#30d0e8", "#e0ffff"],
  techniques: ["strike", "cast", "guard", "spin", "rise", "slam"],
  finish: [{ at: 0, fx: "dark", to: 180, color: "#001428", k: 0.55 }, { at: 14, fx: "scene", to: 176 }, { at: 154, fx: "impact" }, { at: 154, fx: "blast", size: 1.8 }],
  voice: { wave: "sine", pitch: 262, air: 1800, body: 75, motif: [0, 7, 5, 14], tail: "splash" },
};
