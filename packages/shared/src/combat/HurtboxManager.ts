import { BOXES, type FitBox } from "../boxes.ts";
import type { Box } from "../fighters.ts";
import { frameIndex } from "../frames.ts";
import type { FighterState } from "./FighterBase.ts";
import { hitbox } from "./HitboxManager.ts";

export const hitTest = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const fit = (f: Pick<FighterState, "kind" | "act">) => BOXES[f.kind][f.act];
export const drawing = (f: Pick<FighterState, "kind" | "act" | "f">) => frameIndex(fit(f).t, f.act, f.f, f.kind);
/** A box measured from the drawing, placed in the arena. */
export const place = (f: Pick<FighterState, "x" | "y" | "face">, [x, y, w, h]: FitBox): Box => ({ x: f.face > 0 ? f.x + x : f.x - x - w, y: f.y + y, w, h });

/** Head, body and legs as drawn on this tick, plus the limb while it is out: a limb that is out can itself be hit. */
export function hurtboxes(f: FighterState): Box[] {
  if (f.inv > 0 || ["down", "getup", "held", "fin", "ko", "win", "lose"].includes(f.act)) return [];
  const out = fit(f).body[drawing(f)].map((b) => place(f, b)), h = hitbox(f, true);
  // The last few pixels of a fist or foot are safe, so a clean hit at full reach is not a trade.
  if (h) out.push({ x: f.face > 0 ? h.x : h.x + 10, y: h.y + 2, w: Math.max(4, h.w - 10), h: Math.max(4, h.h - 4) });
  return out;
}
