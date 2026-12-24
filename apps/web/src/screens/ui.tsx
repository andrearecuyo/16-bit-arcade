import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { FIGHTERS, type Appearance, type Archetype } from "@p1/shared";
import { COLS, FRAME_H, FRAME_W, ORIGIN_X, ORIGIN_Y, frameAt, type AnimName } from "@p1/sprites";
import { play } from "../lib/audio.ts";
import { loadSet, stockCostume, type SpriteSet } from "../lib/sprites.ts";
import { useUi } from "../store.ts";

export function Btn({ kind = "", className = "", onClick, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "" | "gold" | "ghost" | "danger" }) { return <button type="button" {...p} className={`btn ${kind} ${className}`} onClick={(e) => { play(kind === "ghost" ? "back" : "confirm"); onClick?.(e); }} onFocus={(e) => { play("move"); p.onFocus?.(e); }} />; }
export function Page({ title, children, back, wide }: { title: string; children: ReactNode; back?: () => void; wide?: boolean }) { const go = useUi((s) => s.go); return <main className={`page ${wide ? "wide" : ""}`}><header><Btn kind="ghost" onClick={back ?? (() => go("menu"))}>◀ BACK</Btn><h1>{title}</h1></header>{children}</main>; }
export function Chips<T extends string>({ label, value, options, onChange, names }: { label: string; value: T; options: readonly T[]; onChange(v: T): void; names?: Partial<Record<T, string>> }) { return <fieldset className="chips"><legend>{label}</legend>{options.map((o) => <button type="button" key={o} aria-pressed={o === value} onClick={() => { play("move"); onChange(o); }}>{(names?.[o] ?? o).toUpperCase()}</button>)}</fieldset>; }
export function Stats({ kind }: { kind: Archetype }) { return <dl className="stats">{Object.entries(FIGHTERS[kind].stats).map(([k, v]) => <div key={k}><dt>{k.toUpperCase()}</dt><dd aria-label={`${v} of 10`}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < v ? "on" : ""} />)}</dd></div>)}</dl>; }

const VW = FRAME_W + 4, VH = FRAME_H + 6;
/** Plays a fighter's real game frames. `nonce` restarts the animation. */
export function SpriteView({ look, kind, anim = "idle", nonce = 0, flip, scale = 2, sheet, onDone }: { look: Appearance; kind: Archetype; anim?: AnimName; nonce?: number; flip?: boolean; scale?: number; sheet?: HTMLImageElement | null; onDone?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), done = useRef(onDone); done.current = onDone;
  const [set, setSet] = useState<SpriteSet | null>(null), kindRef = useRef(kind), key = JSON.stringify(look);
  // A slider can change the look many times a second: wait for it to settle before painting.
  useEffect(() => { let off = false; if (kindRef.current !== kind) { kindRef.current = kind; setSet(null); } const t = setTimeout(() => void loadSet(look, kind).then((s) => !off && setSet(s)), stockCostume(look, kind) ? 0 : 140); return () => { off = true; clearTimeout(t); }; }, [key, kind]);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, VW, VH); if (!set) return; const src = sheet ?? set.canvas; let raf = 0; const t0 = performance.now(); let ended = false;
    const m = FIGHTERS[kind].moves[anim as "sp"], once = !!m, len = m ? m.startup + Math.max(m.active, 6) + Math.min(22, m.recovery) + 8 : 1e9, px = ORIGIN_X + 2, py = ORIGIN_Y + 1;
    const draw = (now: number) => {
      const f = Math.max(0, Math.floor((now - t0) / 16.67)), i = frameAt(set.layout, once && f > len ? "idle" : anim, once ? Math.min(f, len) : f, kind); if (once && f > len && !ended) { ended = true; done.current?.(); }
      c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, VW, VH); if (flip) c.setTransform(-1, 0, 0, 1, VW, 0);
      c.fillStyle = "rgba(8,2,20,.45)"; c.beginPath(); c.ellipse(px, py + 1, 25, 4, 0, 0, 7); c.fill();
      if ((anim === "sp" || anim === "ult") && f < len) { const k = Math.min(1, f / m.startup); c.globalAlpha = 0.28; c.fillStyle = look.energy; for (const r of [44, 32, 21]) { c.beginPath(); c.arc(px, py - 46, r * (0.4 + k * 0.6), 0, 7); c.fill(); } c.globalAlpha = 1; }
      c.drawImage(src, (i % COLS) * FRAME_W, Math.floor(i / COLS) * FRAME_H, FRAME_W, FRAME_H, px - ORIGIN_X, py - ORIGIN_Y, FRAME_W, FRAME_H);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [set, kind, anim, nonce, flip, sheet]);
  return <canvas ref={ref} className="sprite" width={VW} height={VH} style={{ width: VW * scale }} aria-label="Fighter preview" />;
}
/** Arrow keys move between the buttons of a list. */
export function useArrows(sel = ".menu .btn") { useEffect(() => { const h = (e: KeyboardEvent) => { if (!["ArrowDown", "ArrowUp"].includes(e.key) || ["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName)) return; const l = [...document.querySelectorAll<HTMLElement>(sel)], i = l.indexOf(document.activeElement as HTMLElement); l[(i + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length]?.focus(); e.preventDefault(); }; addEventListener("keydown", h); return () => removeEventListener("keydown", h); }, [sel]); }
export function useCopied(): [boolean, (t: string) => void] { const [c, s] = useState(false); return [c, (t) => { void navigator.clipboard?.writeText(t).then(() => { s(true); setTimeout(() => s(false), 1600); }).catch(() => {}); }]; }
