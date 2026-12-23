import { useEffect, useMemo, useState } from "react";
import { FIGHTERS, STAGE_INFO, type Loadout } from "@p1/shared";
import { LocalDriver, type Driver } from "../game/driver.ts";
import { input } from "../game/input.ts";
import { playSong, unlockAudio } from "../lib/audio.ts";
import { toLoadout, useRoster } from "../lib/characters.ts";
import { playerName } from "../lib/supabase.ts";
import { useSettings } from "../lib/settings.ts";
import { leaveOnline, sendRoom, useOnline } from "../net/online.ts";
import { useUi } from "../store.ts";
import Arena from "./Arena.tsx";
import { TouchControls } from "./Touch.tsx";
import { Btn, SpriteView, useArrows } from "./ui.tsx";

const MOVES = [["A / D", "MOVE"], ["W / S", "JUMP / CROUCH"], ["J / K", "LIGHT / HEAVY PUNCH"], ["U / I", "LIGHT / HEAVY KICK"], ["L", "BLOCK (+S FOR LOW)"], ["SPACE", "SPECIAL, HALF METER"]];
function Shell({ driver, onReady, children, menu, setMenu, live, foot }: { driver: Driver; onReady?: () => void; children?: React.ReactNode; menu: boolean; setMenu(v: boolean): void; live: boolean; foot?: React.ReactNode }) {
  useEffect(() => { playSong(driver.stage); return () => playSong("menu"); }, [driver]);
  useEffect(() => { input.enabled = live && !menu; if (!input.enabled) input.clear(); return () => { input.enabled = false; input.clear(); }; }, [live, menu]);
  useEffect(() => { const h = (e: KeyboardEvent) => { unlockAudio(); if (e.key === "Escape") setMenu(!menu); }; addEventListener("keydown", h); return () => removeEventListener("keydown", h); }, [menu, setMenu]);
  useArrows(".overlay .btn");
  return <div className="fight"><Arena driver={driver} onReady={onReady} /><button type="button" className="pausebtn" aria-label="Pause menu" onClick={() => setMenu(!menu)}>Ⅱ</button>{live && !menu && <TouchControls />}{foot}{children}</div>;
}
function Result({ winner, me, driver, notice, children }: { winner: number; me: number; driver: Driver; notice?: string; children: React.ReactNode }) {
  const t = driver.truth(), w = winner < 0 ? me : winner, l = driver.loadouts[w], won = winner === me;
  return <div className="overlay result"><h2 className={won ? "win" : ""}>{winner < 0 ? "DRAW GAME" : won ? "YOU WIN" : "YOU LOSE"}</h2>{notice && <p className="notice">{notice}</p>}<div className="resrow"><SpriteView look={l.appearance} kind={l.archetype} anim={winner < 0 ? "idle" : "win"} scale={1.5} /><div><p className="big">{l.name}</p><p>{winner < 0 ? "NO WINNER THIS TIME" : `${driver.names[w]} TAKES THE MATCH`}</p>{t && <p className="score">{t.p[0].wins} : {t.p[1].wins}</p>}</div></div><div className="row menu">{children}</div></div>;
}
export function PracticeFight() {
  const go = useUi((s) => s.go), setup = useUi((s) => s.practice), pick = useRoster((s) => s.pick), [l, setL] = useState<[Loadout, Loadout] | null>(null), [round, setRound] = useState(0), [winner, setWinner] = useState<number | null>(null), [menu, setMenu] = useState(false), st = useSettings();
  useEffect(() => { void Promise.all([toLoadout(pick), toLoadout({ characterId: setup.opponent, costumeId: "original", variant: setup.opponent === pick.characterId ? "shadow" : "original", custom: {} })]).then(setL); }, []);
  const driver = useMemo(() => l && new LocalDriver({ loadouts: l, names: [playerName(), setup.cpu === "dummy" ? "DUMMY" : `CPU ${setup.cpu.toUpperCase()}`], stage: setup.stage, cpu: setup.cpu, onOver: setWinner }), [l, round]);
  useEffect(() => { if (driver) driver.paused = menu; }, [driver, menu]);
  if (!driver) return <div className="fight"><p className="center blink">LOADING…</p></div>;
  const again = () => { setWinner(null); setMenu(false); setRound(round + 1); };
  return <Shell key={round} driver={driver} menu={menu && winner === null} setMenu={setMenu} live={winner === null}>
    {menu && winner === null && <div className="overlay"><h2>PAUSED</h2><dl className="keys">{MOVES.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><div className="menu col"><Btn autoFocus kind="gold" onClick={() => setMenu(false)}>RESUME</Btn><Btn onClick={() => st.set({ hitboxes: !st.hitboxes })}>HITBOXES: {st.hitboxes ? "ON" : "OFF"}</Btn><Btn onClick={again}>RESTART</Btn><Btn kind="ghost" onClick={() => go("practice")}>QUIT</Btn></div></div>}
    {winner !== null && <Result winner={winner} me={0} driver={driver}><Btn autoFocus kind="gold" onClick={again}>FIGHT AGAIN</Btn><Btn onClick={() => go("practice")}>CHANGE FIGHTER</Btn><Btn kind="ghost" onClick={() => go("menu")}>MAIN MENU</Btn></Result>}
  </Shell>;
}
export function OnlineFight() {
  const { driver, lobby, me, dropped } = useOnline(), go = useUi((s) => s.go), [menu, setMenu] = useState(false);
  if (!driver || !lobby) return null;
  const opp = lobby.seats[1 - me], mine = lobby.seats[me], over = lobby.phase === "finished", quit = () => { go("menu"); void leaveOnline(); };
  return <Shell key={lobby.matchNo} driver={driver} onReady={() => sendRoom("loaded")} menu={menu && !over} setMenu={setMenu} live={!over} foot={<div className={`ping ${mine.ping > 150 ? "bad" : ""}`}>{mine.ping} MS</div>}>
    {lobby.phase === "starting" && <div className="overlay clear"><p className="notice">{STAGE_INFO[driver.stage].name}</p><h2>{mine.loaded && opp.loaded ? lobby.countdown : mine.loaded ? "WAITING FOR OPPONENT" : "LOADING"}</h2></div>}
    {(lobby.paused || dropped) && !over && <div className="overlay"><h2 className="blink">{dropped ? "RECONNECTING" : "OPPONENT DISCONNECTED"}</h2><p className="notice">{dropped ? "Hold on, your seat is reserved." : `They have ${lobby.reconnectLeft} seconds to return.`}</p></div>}
    {menu && !over && !lobby.paused && <div className="overlay"><h2>MATCH IN PROGRESS</h2><p className="notice">Online fights do not pause. Leaving now counts as a loss.</p><div className="menu col"><Btn autoFocus kind="gold" onClick={() => setMenu(false)}>KEEP FIGHTING</Btn><Btn kind="danger" onClick={quit}>FORFEIT</Btn></div></div>}
    {over && <Result winner={lobby.winner} me={me} driver={driver} notice={lobby.notice}>{opp.occupied && <Btn autoFocus kind="gold" disabled={mine.rematch} onClick={() => sendRoom("rematch")}>{mine.rematch ? "WAITING FOR OPPONENT" : opp.rematch ? "ACCEPT REMATCH" : "REMATCH"}</Btn>}{(opp.occupied || lobby.isPrivate) && <Btn onClick={() => sendRoom("lobby")}>RETURN TO LOBBY</Btn>}<Btn kind="ghost" onClick={quit}>LEAVE</Btn></Result>}
  </Shell>;
}
export { MOVES, FIGHTERS };
