import type { Appearance, Archetype } from "@p1/shared";
import { renderSheet } from "@p1/sprites";
/** Paints custom fighters away from the page, so menus never stall while a costume is being drawn. */
onmessage = (e: MessageEvent<{ id: number; look: Appearance; kind: Archetype }>) => { const s = renderSheet(e.data.look, e.data.kind), d = s.raster.data; (postMessage as (m: unknown, t: Transferable[]) => void)({ id: e.data.id, data: d, w: s.raster.w, h: s.raster.h }, [d.buffer]); };
