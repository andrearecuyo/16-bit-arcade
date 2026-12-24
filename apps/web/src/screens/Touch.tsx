import { useRef, useState, type PointerEvent } from "react";
import { IN } from "@p1/shared";
import { input } from "../game/input.ts";
import { touchDevice, useSettings } from "../lib/settings.ts";
const BTNS: [string, string, number][] = [["LP", "lp", IN.LP], ["HP", "hp", IN.HP], ["LK", "lk", IN.LK], ["HK", "hk", IN.HK], ["GUARD", "bl", IN.BLOCK], ["SKILL", "sk", IN.SKILL], ["SPECIAL", "sp", IN.SPECIAL], ["ULT", "ul", IN.ULT]];
export function TouchControls() {
  const mode = useSettings((s) => s.touch), held = useRef(new Map<number, number>()), pad = useRef<HTMLDivElement>(null), [dir, setDir] = useState(0);
  if (mode === "off" || (mode === "auto" && !touchDevice())) return null;
  const push = () => { let b = 0; for (const v of held.current.values()) b |= v; input.setTouch(b); };
  const stick = (e: PointerEvent) => { const r = pad.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; let b = 0; if (Math.hypot(x, y) > 0.13) { const a = Math.atan2(y, x) * 57.3; if (Math.abs(a) < 67) b |= IN.RIGHT; if (Math.abs(a) > 113) b |= IN.LEFT; if (a < -28 && a > -152) b |= IN.UP; if (a > 28 && a < 152) b |= IN.DOWN; } held.current.set(e.pointerId, b); setDir(b); push(); };
  const end = (e: PointerEvent) => { held.current.delete(e.pointerId); push(); };
  return <div className="touch" onContextMenu={(e) => e.preventDefault()}>
    <div ref={pad} className="pad" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); stick(e); }} onPointerMove={(e) => held.current.has(e.pointerId) && stick(e)} onPointerUp={(e) => { end(e); setDir(0); }} onPointerCancel={(e) => { end(e); setDir(0); }}>{([["▲", IN.UP], ["◀", IN.LEFT], ["▶", IN.RIGHT], ["▼", IN.DOWN]] as const).map(([t, b]) => <i key={t} className={dir & b ? "on" : ""}>{t}</i>)}</div>
    <div className="acts">{BTNS.map(([t, c, b]) => <button key={c} type="button" className={c} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); held.current.set(e.pointerId, b); push(); }} onPointerUp={end} onPointerCancel={end}>{t}</button>)}</div>
  </div>;
}
