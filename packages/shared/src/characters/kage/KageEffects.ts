import type { Fx } from "../effects.ts";

export const KageEffects: Fx = {
  element: "shadow", trail: "claw", palette: ["#14081e", "#4a2090", "#9048ff", "#e8d0ff"],
  techniques: ["strike", "vanish", "guard", "vanish", "vanish", "rush"],
  finish: [{ at: 0, fx: "dark", to: 165, color: "#040008", k: 0.9 }, { at: 40, fx: "scene", to: 140 }, { at: 46, fx: "slashes", to: 130, n: 46 }, { at: 150, fx: "impact" }, { at: 150, fx: "blast", size: 1.6 }],
  voice: { wave: "sawtooth", pitch: 147, air: 4600, body: 60, motif: [0, 1, 6, 13], tail: "whisper" },
};
