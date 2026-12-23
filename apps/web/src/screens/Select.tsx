import { useEffect, useRef, useState } from "react";
import { FIGHTERS, STAGES, STAGE_INFO, VARIANTS, VARIANT_INFO, applyVariant, type OutfitColors, type StageId } from "@p1/shared";
import type { AnimName } from "@p1/sprites";
import { stageThumb } from "../game/stages.ts";
import { play } from "../lib/audio.ts";
import { BUILTIN, costumeOf, findCharacter, lookOf, toLoadout, useRoster, type Character } from "../lib/characters.ts";
import { loadoutPortrait, portraitUrl } from "../lib/sprites.ts";
import { inviteLink, leaveOnline, parseLoadout, sendRoom, useOnline } from "../net/online.ts";
import { useUi } from "../store.ts";
import { Btn, Chips, Page, SpriteView, Stats, useCopied } from "./ui.tsx";

export const face = (c: Character) => loadoutPortrait({ archetype: c.archetype, name: c.name, characterId: c.id, costume: "", appearance: c.costumes[0].appearance, portrait: c.portrait, sheetUrl: "" });
export function Roster({ value, onPick, disabled }: { value: string; onPick(id: string): void; disabled?: boolean }) { const mine = useRoster((s) => s.mine); return <div className="roster" role="listbox" aria-label="Fighters">{[...BUILTIN, ...mine].map((c) => <button key={c.id} type="button" role="option" disabled={disabled} aria-selected={c.id === value} onClick={() => { play("move"); onPick(c.id); }}><img src={face(c)} alt="" /><span>{c.name}</span></button>)}</div>; }

/** Fighter, costume and colour choice. Shared by the online lobby, practice and the main menu. */
export function FighterPicker({ locked }: { locked?: boolean }) {
  const { pick, setPick, mine } = useRoster(), c = findCharacter(pick.characterId), f = FIGHTERS[c.archetype], look = lookOf(pick), [anim, setAnim] = useState<AnimName>("idle"), [n, setN] = useState(0); void mine;
  const show = (a: AnimName) => { setAnim(a); setN(n + 1); }, base = costumeOf(c, pick.costumeId).appearance;
  return <section className="picker">
    <div className="stagebox"><SpriteView look={look} kind={c.archetype} anim={anim} nonce={n} onDone={() => setAnim("idle")} /><div className="row tight">{([["IDLE", "idle"], ["PUNCH", "hp"], ["KICK", "hk"], ["SPECIAL", "sp"], ["WIN", "win"], ["FRONT", "front"]] as const).map(([t, a]) => <button type="button" className="mini" key={a} onClick={() => show(a)}>{t}</button>)}</div></div>
    <div className="info"><h2>{c.name}</h2><p className="tag">{c.builtin ? f.title : `STYLE: ${f.name}`}</p><p>{c.description}</p><Stats kind={c.archetype} /><p className="spec"><b>{f.special.name}</b> {f.special.blurb}</p></div>
    <Roster value={c.id} disabled={locked} onPick={(id) => { setPick({ characterId: id, costumeId: findCharacter(id).costumes[0].id, variant: "original" }); show("idle"); }} />
    <fieldset disabled={locked} className="wardrobe">
      {c.costumes.length > 1 && <Chips label="COSTUME" value={pick.costumeId} options={c.costumes.map((k) => k.id)} names={Object.fromEntries(c.costumes.map((k) => [k.id, k.name]))} onChange={(costumeId) => setPick({ costumeId })} />}
      <div className="variants" role="radiogroup" aria-label="Colour">{VARIANTS.map((v) => <button key={v} type="button" role="radio" aria-checked={v === pick.variant} title={VARIANT_INFO[v].name} onClick={() => { play("move"); setPick({ variant: v }); }}><img src={portraitUrl(applyVariant(base, v, pick.custom), c.archetype)} alt="" /><i style={{ background: VARIANT_INFO[v].swatch }} /><span>{VARIANT_INFO[v].name}</span></button>)}</div>
      {pick.variant === "custom" && <div className="row tight">{(["top", "pants", "jacket", "gloves", "boots", "trim", "accent"] as (keyof OutfitColors)[]).map((k) => <label key={k} className="swatch">{k.toUpperCase()}<input type="color" value={pick.custom[k] ?? base.colors[k]} onChange={(e) => setPick({ custom: { ...pick.custom, [k]: e.target.value } })} /></label>)}</div>}
    </fieldset>
  </section>;
}
export function StagePicker({ value, onPick, disabled, votes }: { value: string; onPick(s: StageId): void; disabled?: boolean; votes?: string }) { return <div className="stages">{STAGES.map((s) => <button key={s} type="button" disabled={disabled} aria-pressed={s === value} onClick={() => { play("move"); onPick(s); }}><img src={stageThumb(s)} alt="" /><span>{STAGE_INFO[s].name}</span>{votes === s && <em>OPPONENT</em>}</button>)}</div>; }

export function SelectScreen() { const go = useUi((s) => s.go); return <Page title="CHARACTER SELECT" wide><FighterPicker /><div className="row end"><Btn onClick={() => go("creator")}>CREATE A FIGHTER</Btn><Btn kind="gold" onClick={() => go("menu")}>CONFIRM</Btn></div></Page>; }
export function PracticeScreen() {
  const { go, practice: p, setPractice } = useUi();
  return <Page title="PRACTICE MODE" wide><FighterPicker /><section className="panel"><h3>OPPONENT</h3><Roster value={p.opponent} onPick={(opponent) => setPractice({ opponent })} /><Chips label="CPU LEVEL" value={p.cpu} options={["dummy", "easy", "normal", "hard"] as const} onChange={(cpu) => setPractice({ cpu })} /><h3>STAGE</h3><StagePicker value={p.stage} onPick={(stage) => setPractice({ stage })} /></section><div className="row end"><Btn kind="gold" onClick={() => go("fight")}>START FIGHT</Btn></div></Page>;
}

export function LobbyScreen() {
  const { lobby, me } = useOnline(), pick = useRoster((s) => s.pick), go = useUi((s) => s.go), [stage, setStage] = useState<StageId | "">(""), [copied, copy] = useCopied(), last = useRef(""), confirmed = useRef(false);
  const mine = lobby?.seats[me], opp = lobby?.seats[1 - me], ready = !!mine?.ready;
  // Share the current choice as it changes, so the opponent sees it live.
  useEffect(() => { if (ready || !opp?.occupied) return; confirmed.current = false; const t = setTimeout(async () => { const loadout = await toLoadout(pick); if (confirmed.current) return; const k = JSON.stringify([loadout, stage, opp.occupied]); if (k !== last.current) { last.current = k; sendRoom("select", { loadout, stage, ready: false }); } }, 160); return () => clearTimeout(t); }, [pick, stage, ready, opp?.occupied]);
  if (!lobby || !mine || !opp) return null;
  const them = parseLoadout(opp.loadout), waiting = lobby.phase === "waiting", quit = () => { go("menu"); void leaveOnline(); };
  const status = waiting ? "WAITING FOR OPPONENT" : !opp.connected ? `OPPONENT RECONNECTING ${lobby.reconnectLeft}` : ready && opp.ready ? "BOTH PLAYERS READY" : ready ? "WAITING FOR OPPONENT TO CONFIRM" : opp.ready ? "OPPONENT IS READY" : "CHARACTER SELECTION";
  const share = () => { const url = inviteLink(lobby.code); if (navigator.share && matchMedia("(pointer: coarse)").matches) void navigator.share({ title: "16-BIT ARCADE", text: `Fight me! Room ${lobby.code}`, url }).catch(() => {}); else copy(url); };
  const Card = ({ i }: { i: 0 | 1 }) => { const s = lobby.seats[i], l = i === me ? null : parseLoadout(s.loadout); return <article className={`seat ${i === me ? "me" : ""} ${s.ready ? "ready" : ""}`}><b>{i + 1}P</b>{s.occupied ? <><strong>{s.name}</strong><span>{i === me ? "YOU" : l ? `${l.name} / ${l.costume}` : "CHOOSING"}</span><span className={s.connected ? "ok" : "bad"}>{s.connected ? `ONLINE ${s.ping} MS` : "DISCONNECTED"}</span><em>{s.ready ? "READY" : "NOT READY"}</em></> : <strong className="blink">OPEN SEAT</strong>}</article>; };
  return <Page title={lobby.isPrivate ? "PRIVATE MATCH" : "ONLINE MATCH"} wide back={quit}>
    <section className="lobby"><Card i={0} /><div className="mid"><p className="status" role="status">{status}</p>{lobby.notice && <p className="notice">{lobby.notice}</p>}{lobby.code && <><p className="code" aria-label={`Room code ${lobby.code}`}>{lobby.code}</p><div className="row tight"><Btn onClick={() => copy(lobby.code)}>{copied ? "COPIED" : "COPY CODE"}</Btn><Btn onClick={share}>INVITE LINK</Btn></div></>}{waiting && !lobby.isPrivate && <Btn kind="gold" onClick={() => { void leaveOnline().then(() => go("online")); }}>FIND NEW OPPONENT</Btn>}</div><Card i={1} /></section>
    <FighterPicker locked={ready} />
    <section className="panel"><div className="duo"><div><h3>STAGE VOTE</h3><StagePicker value={stage} votes={opp.stageVote} disabled={ready} onPick={setStage} /><p className="hint">If the votes differ, the server draws one of the two.</p></div>{them && <div className="foe"><h3>OPPONENT</h3><SpriteView look={them.appearance} kind={them.archetype} flip scale={1.1} /><p>{them.name}</p></div>}</div></section>
    <div className="row end sticky">{ready ? <Btn onClick={() => sendRoom("unready")}>CHANGE SELECTION</Btn> : <Btn kind="gold" disabled={waiting} onClick={async () => { confirmed.current = true; last.current = ""; sendRoom("select", { loadout: await toLoadout(pick), stage, ready: true }); }}>{waiting ? "WAITING FOR OPPONENT" : "READY"}</Btn>}</div>
  </Page>;
}
