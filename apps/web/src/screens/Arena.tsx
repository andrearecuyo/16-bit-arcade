import { useEffect, useRef } from "react";
import type { Driver } from "../game/driver.ts";
import { createGame } from "../game/scenes.ts";
export default function Arena({ driver, hud = true, onReady }: { driver: Driver; hud?: boolean; onReady?: () => void }) {
  const ref = useRef<HTMLDivElement>(null), ready = useRef(onReady); ready.current = onReady;
  useEffect(() => { const g = createGame(ref.current!, driver, hud, () => ready.current?.()); if (import.meta.env.DEV || import.meta.env.VITE_E2E) (window as any).__p1 = { game: g, driver }; return () => g.destroy(true); }, [driver, hud]);
  return <div ref={ref} className={hud ? "arena" : "arena back"} />;
}
