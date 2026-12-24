import type { Fx } from "../effects.ts";

export const DraevenEffects: Fx = {
  element: "blood", trail: "reap", palette: ["#200008", "#800818", "#f01830", "#ffb0a0"],
  techniques: ["strike", "rush", "guard", "slam", "pull", "spin"],
  finish: [{ at: 0, fx: "dark", to: 172, color: "#280004", k: 0.82 }, { at: 10, fx: "scene", to: 146 }, { at: 66, fx: "slashes", to: 100, n: 14 }, { at: 146, fx: "impact" }, { at: 146, fx: "blast", size: 2 }],
  voice: { wave: "sawtooth", pitch: 82, air: 900, body: 48, motif: [0, 3, 6, 9], tail: "whisper" },
};
