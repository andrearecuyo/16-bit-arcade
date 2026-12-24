import { useEffect, useMemo, useState } from "react";
import { ARCHETYPES, FIGHTERS, defaultLoadout, type Archetype } from "@p1/shared";
import { DemoDriver } from "../game/driver.ts";
import { playSong, unlockAudio } from "../lib/audio.ts";
import { useUi } from "../store.ts";
import Arena from "./Arena.tsx";
import { MoveList, Signature, moveEntries } from "./Moves.tsx";
import { Btn, Chips, Page } from "./ui.tsx";

/** Every fighter performing their own moves, one at a time or all in turn. */
export function ShowcaseScreen() {
  const go = useUi((s) => s.go), [kind, setKind] = useState<Archetype>("player1"), [key, setKey] = useState("t1"), [tour, setTour] = useState(true);
  const f = FIGHTERS[kind], rows = moveEntries(f), now = rows.find((r) => r.key === key) ?? rows[0];
  const driver = useMemo(() => new DemoDriver([defaultLoadout(kind), defaultLoadout(kind === "titan" ? "player1" : "titan")], "passage", "night", now.moves), [kind, now.key]);
  useEffect(() => { unlockAudio(); playSong("menu"); }, []);
  // The tour moves on after each move has had time to play out.
  useEffect(() => { if (!tour) return; const t = setTimeout(() => setKey(rows[(rows.indexOf(now) + 1) % rows.length].key), now.key === "ult" ? 9000 : now.moves.length > 1 ? 5500 : 3600); return () => clearTimeout(t); }, [tour, kind, now.key]);
  return <Page title="COMBAT SHOWCASE">
    <Chips label="Fighter" value={kind} options={ARCHETYPES} onChange={(k: Archetype) => { setKind(k); setKey("t1"); }} names={Object.fromEntries(ARCHETYPES.map((a) => [a, FIGHTERS[a].name])) as Record<Archetype, string>} />
    <div className="showcase">
      <div><div className="screen"><Arena driver={driver} hud={false} /></div><p className="spec"><b>{now.name}</b> {f.philosophy}</p><Signature fighter={f} />
        <div className="row"><Btn kind="gold" onClick={() => setTour(!tour)}>{tour ? "STOP THE TOUR" : "PLAY ALL MOVES"}</Btn><Btn kind="ghost" onClick={() => go("menu")}>MAIN MENU</Btn></div></div>
      <div className="side panel"><MoveList fighter={f} chosen={now.key} onPick={(e) => { setTour(false); setKey(e.key); }} /></div>
    </div>
  </Page>;
}
