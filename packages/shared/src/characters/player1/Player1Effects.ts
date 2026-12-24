import type { Fx } from "../effects.ts";

export const Player1Effects: Fx = {
  element: "nova", trail: "arc", palette: ["#500830", "#e0203c", "#ff48c0", "#fff0fa"],
  techniques: ["strike", "rush", "guard", "burst", "rise", "spin"],
  finish: [{ at: 0, fx: "dark", to: 160, color: "#14000c", k: 0.72 }, { at: 34, fx: "slashes", to: 90, n: 16 }, { at: 100, fx: "orb", to: 140, y: 150, size: 3.4 }, { at: 142, fx: "impact" }, { at: 142, fx: "blast", size: 2 }],
  voice: { wave: "square", pitch: 196, air: 2200, body: 80, motif: [0, 7, 12, 19], tail: "boom" },
};
