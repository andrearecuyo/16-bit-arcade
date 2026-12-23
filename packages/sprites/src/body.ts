import type { Appearance } from "@p1/shared";
import { drawPainted } from "./painted.ts";
import type { Pose } from "./poses.ts";
import type { Raster } from "./raster.ts";

export const LAYERS = ["base", "clothing", "hair", "accessory"] as const;
export type Layer = (typeof LAYERS)[number];
export const FRAME_W = 160, FRAME_H = 128, ORIGIN_X = 66, ORIGIN_Y = 121;
export const drawFighter = (r: Raster, a: Appearance, p: Pose, only?: ReadonlySet<Layer>) => drawPainted(r, a, p, ORIGIN_X, ORIGIN_Y, only);
