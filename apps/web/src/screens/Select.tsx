import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { FIGHTERS, STAGES, STAGE_INFO, VARIANTS, VARIANT_INFO, applyVariant, costumeUnlocked, defaultLoadout, fighterUnlocked, type Appearance, type Archetype, type CostumeId, type Loadout, type OutfitColors, type StageId } from "@p1/shared";
import type { AnimName } from "@p1/sprites";
import { DemoDriver, LocalDriver } from "../game/driver.ts";
import { play } from "../lib/audio.ts";
import { BUILTIN, costumeOf, findCharacter, lookOf, toLoadout, useRoster, wearing, type Character, type Pick } from "../lib/characters.ts";
import { useCareer } from "../lib/progress.ts";
import { loadoutPortrait, portraitUrl, stockUrl } from "../lib/sprites.ts";
import { STAGE_VERSION } from "../lib/stages.gen.ts";
import { inviteLink, leaveOnline, parseLoadout, sendRoom, useOnline } from "../net/online.ts";
import { useUi } from "../store.ts";
import Arena from "./Arena.tsx";
import { Signature } from "./Moves.tsx";
import { Btn, Chips, Page, SpriteView, Stats, useCopied } from "./ui.tsx";

export const face = (c: Character) => loadoutPortrait({ archetype: c.archetype, name: c.name, characterId: c.id, costume: "", appearance: c.costumes[0].appearance, portrait: c.portrait, sheetUrl: "" });
export const stageImage = (s: StageId, time: string = STAGE_INFO[s].times[0]) => `${import.meta.env.BASE_URL}assets/stages/${s}-${time}.webp?v=${STAGE_VERSION}`;
const pickOne = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
/** Built-in fighters breathe in their portrait; saved fighters show the player's own picture. */
const Portrait = ({ c, costume = "original" }: { c: Character; costume?: string }) => (c.builtin ? <i className="face" style={{ backgroundImage: `url(${stockUrl(c.archetype, `face-${costume}`)})` }} /> : <img src={face(c)} alt="" />);

export interface Cursor { id: string; tag: string; side: 0 | 1 }
/** The roster. Arrow keys move through it, and each side's cursor stays visible. */
export function Roster({ cursors, active, onPick, disabled }: { cursors: Cursor[]; active: 0 | 1; onPick(id: string): void; disabled?: boolean }) {
  const mine = useRoster((s) => s.mine), career = useCareer((s) => s.career), box = useRef<HTMLDivElement>(null), list = [...BUILTIN, ...mine], mineId = cursors.find((c) => c.side === active)?.id;
  const keys = (e: KeyboardEvent) => { const l = [...box.current!.querySelectorAll("button")], i = l.indexOf(document.activeElement as HTMLButtonElement); if (i < 0) return; const row = l.filter((b) => b.offsetTop === l[0].offsetTop).length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row }[e.key]; if (!d) return; e.preventDefault(); l[i + d]?.focus(); };
  return <div className="roster" role="listbox" aria-label="Fighters" ref={box} onKeyDown={keys}>
    {list.map((c) => { const open = !c.builtin || fighterUnlocked(c.archetype, career), on = cursors.filter((q) => q.id === c.id); return <button key={c.id} type="button" role="option" aria-label={c.name} disabled={disabled || !open} aria-selected={c.id === mineId} className={on.map((q) => `at${q.side}`).join(" ")} onClick={() => { play("move"); onPick(c.id); }}><Portrait c={c} /><span>{open ? c.name : "LOCKED"}</span>{on.map((q) => <em key={q.side} className={`cur c${q.side}`}>{q.tag}</em>)}</button>; })}
    <button type="button" role="option" aria-label="RANDOM FIGHTER" aria-selected={false} disabled={disabled} onClick={() => { play("move"); onPick(pickOne(list.filter((c) => c.id !== mineId && (!c.builtin || fighterUnlocked(c.archetype, career)))).id); }}><b className="dice">?</b><span>RANDOM</span></button>
  </div>;
}

/** One side of the versus screen: the fighter moving, what it can do, and its wardrobe when it can be changed. */
export function Side({ side, tag, name, title, text, look, kind, pick, onPick, locked, active, onFocus, badge }: { side: 0 | 1; tag: string; name: string; title: string; text: string; look: Appearance; kind: Archetype; pick?: Pick; onPick?(p: Partial<Pick>): void; locked?: boolean; active?: boolean; onFocus?(): void; badge?: string }) {
  const f = FIGHTERS[kind], career = useCareer((s) => s.career), [anim, setAnim] = useState<AnimName>("idle"), [n, setN] = useState(0), [demo, setDemo] = useState<"special" | "ultimate" | null>(null), show = (a: AnimName) => { setDemo(null); setAnim(a); setN((x) => x + 1); };
  useEffect(() => { setDemo(null); setAnim("idle"); }, [kind, name]);
  const c = pick && findCharacter(pick.characterId), base = c && pick && costumeOf(c, pick.costumeId).appearance;
  return <section className={`side s${side} ${active ? "active" : ""} ${locked ? "locked" : ""}`} aria-label={`${tag} ${name}`} onPointerDown={onFocus}>
    <header><b className="cur">{tag}</b><h2>{name}</h2>{badge && <em>{badge}</em>}</header>
    <div className="stand">{demo ? <Demo look={look} kind={kind} move={demo} /> : <SpriteView look={look} kind={kind} anim={anim} nonce={n} flip={side === 1} onDone={() => setAnim("idle")} />}</div>
    <div className="row tight">{([["IDLE", "idle"], ["ATTACK", "hk"], ["WIN", "win"]] as const).map(([t, a]) => <button type="button" className="mini" key={a} aria-pressed={!demo && anim === a} onClick={() => show(a)}>{t}</button>)}{(["special", "ultimate"] as const).map((m) => <button type="button" className="mini" key={m} aria-pressed={demo === m} onClick={() => { play("move"); setDemo(demo === m ? null : m); }}>{m.toUpperCase()}</button>)}</div>
    {pick && c && base && onPick && <fieldset disabled={locked} className="wardrobe">
      <div className="costumes" role="radiogroup" aria-label="Costume">{c.costumes.map((k) => { const open = !c.builtin || costumeUnlocked(c.archetype, k.id as CostumeId, career); return <button key={k.id} type="button" role="radio" disabled={!open} aria-checked={k.id === pick.costumeId} onClick={() => { play("move"); onPick({ costumeId: k.id }); show("idle"); }}><img src={portraitUrl(k.appearance, c.archetype)} alt="" /><span>{open ? k.name : "LOCKED"}</span></button>; })}</div>
      <div className="dyes" role="radiogroup" aria-label="Colour">{VARIANTS.map((v) => <button key={v} type="button" role="radio" aria-checked={v === pick.variant} aria-label={VARIANT_INFO[v].name} title={VARIANT_INFO[v].name} onClick={() => { play("move"); onPick({ variant: v }); }}><i style={{ background: VARIANT_INFO[v].swatch }} /></button>)}<span className="hint">{VARIANT_INFO[pick.variant].name}</span></div>
      {pick.variant === "custom" && <div className="row tight">{(["top", "pants", "jacket", "gloves", "boots", "trim", "accent"] as (keyof OutfitColors)[]).map((k) => <label key={k} className="swatch">{k.toUpperCase()}<input type="color" value={pick.custom[k] ?? base.colors[k]} onChange={(e) => onPick({ custom: { ...pick.custom, [k]: e.target.value } })} /></label>)}</div>}
    </fieldset>}
    <p className="tag">{title}</p><p className="about">{text}</p><Stats kind={kind} />
    <p className="spec"><b>{f.special.name}</b> {f.special.blurb}</p><p className="spec ult"><b>{f.ultimate.name}</b> {f.ultimate.blurb}</p><Signature fighter={f} />
  </section>;
}
const PickSide = ({ side, tag, pick, onPick, ...o }: { side: 0 | 1; tag: string; pick: Pick; onPick(p: Partial<Pick>): void; locked?: boolean; active?: boolean; onFocus?(): void; badge?: string }) => { const c = findCharacter(pick.characterId), look = useMemo(() => lookOf(pick), [pick, c]); return <Side side={side} tag={tag} name={c.name} title={c.builtin ? FIGHTERS[c.archetype].title : `STYLE: ${FIGHTERS[c.archetype].name}`} text={c.description} look={look} kind={c.archetype} pick={pick} onPick={onPick} {...o} />; };

/** The move itself, in the real engine, on a loop. */
function Demo({ look, kind, move }: { look: Appearance; kind: Archetype; move: "special" | "ultimate" }) {
  const key = JSON.stringify(look), d = useMemo(() => new DemoDriver([{ ...defaultLoadout(kind), appearance: look }, defaultLoadout(kind === "titan" ? "player1" : "titan")], "passage", "night", [move === "special" ? "sp" : "ult"]), [key, kind, move]);
  return <div className="screen"><Arena driver={d} hud={false} /></div>;
}
/** A stage, alive, with the two chosen fighters trading blows on it. */
export function StagePreview({ stage, time, fighters }: { stage: StageId; time: string; fighters?: [Loadout, Loadout] | null }) {
  const [n, setN] = useState(0), pair = JSON.stringify(fighters?.map((l) => [l.archetype, l.appearance]) ?? ""), d = useMemo(() => new LocalDriver({ loadouts: fighters ?? [defaultLoadout("player1"), defaultLoadout("kage")], names: ["", ""], stage, time, cpu: "normal", attract: true, onOver: () => setTimeout(() => setN((x) => x + 1), 1200) }), [stage, time, pair, n]);
  return <div className="screen" style={{ backgroundImage: `url(${stageImage(stage, time)})` }}><Arena driver={d} hud={false} /></div>;
}
export function StagePicker({ value, onPick, disabled, votes }: { value: string; onPick(s: StageId | "random"): void; disabled?: boolean; votes?: string }) {
  return <div className="stages" role="group" aria-label="Stages">{STAGES.map((s) => <button key={s} type="button" aria-label={STAGE_INFO[s].name} disabled={disabled} aria-pressed={s === value} onClick={() => { play("move"); onPick(s); }}><img src={stageImage(s)} alt="" loading="lazy" /><span>{STAGE_INFO[s].name}</span>{votes === s && <em>OPPONENT</em>}</button>)}<button type="button" aria-label="RANDOM STAGE" disabled={disabled} aria-pressed={value === "random"} onClick={() => { play("move"); onPick("random"); }}><b className="dice">?</b><span>RANDOM</span>{votes === "random" && <em>OPPONENT</em>}</button></div>;
}
const About = ({ s }: { s: StageId }) => <><h2>{STAGE_INFO[s].name}</h2><p className="tag">{STAGE_INFO[s].place}</p><p>{STAGE_INFO[s].blurb}.</p></>;

/** The player's own fighter, used online and in practice. */
export function SelectScreen() {
  const go = useUi((s) => s.go), { pick, setPick } = useRoster();
  return <Page title="CHARACTER SELECT" wide><div className="versus one"><PickSide side={0} tag="P1" pick={pick} onPick={setPick} active /><Roster cursors={[{ id: pick.characterId, tag: "P1", side: 0 }]} active={0} onPick={(id) => setPick(wearing(id))} /></div><div className="row end sticky"><Btn onClick={() => go("creator")}>CREATE A FIGHTER</Btn><Btn kind="gold" onClick={() => go("menu")}>CONFIRM</Btn></div></Page>;
}
export function PracticeScreen() {
  const { go, practice: p, setPractice } = useUi(), { pick, setPick } = useRoster(), [side, setSide] = useState<0 | 1>(0), [ready, setReady] = useState([false, false]);
  const choose = (id: string) => (side === 0 ? setPick(wearing(id)) : setPractice({ foe: { characterId: id, costumeId: findCharacter(id).costumes[0].id, variant: "original", custom: {} } })), focus = (s: 0 | 1) => { if (s !== side || ready[s]) { setSide(s); setReady((r) => r.map((v, i) => v && i !== s)); } };
  const confirm = () => { const r = ready.map((v, i) => v || i === side); setReady(r); if (r[0] && r[1]) go("stage"); else setSide(side ? 0 : 1); };
  return <Page title="PRACTICE MODE" wide><div className="versus">
    <PickSide side={0} tag="P1" pick={pick} onPick={setPick} active={side === 0} onFocus={() => focus(0)} badge={ready[0] ? "READY" : ""} />
    <div className="middle"><p className="status" role="status">{side === 0 ? "CHOOSE YOUR FIGHTER" : "CHOOSE YOUR OPPONENT"}</p><Roster cursors={[{ id: pick.characterId, tag: "P1", side: 0 }, { id: p.foe.characterId, tag: "P2", side: 1 }]} active={side} onPick={choose} /><Chips label="CPU LEVEL" value={p.cpu} options={["dummy", "easy", "normal", "hard"] as const} onChange={(cpu) => setPractice({ cpu })} /></div>
    <PickSide side={1} tag="P2" pick={p.foe} onPick={(x) => setPractice({ foe: { ...p.foe, ...x } })} active={side === 1} onFocus={() => focus(1)} badge={ready[1] ? "READY" : ""} />
  </div><div className="row end sticky"><Btn kind="gold" onClick={confirm}>{side === 0 ? "PLAYER 1 READY" : "OPPONENT READY"}</Btn></div></Page>;
}
export function StageScreen() {
  const { go, practice: p, setPractice } = useUi(), pick = useRoster((s) => s.pick), [pair, setPair] = useState<[Loadout, Loadout] | null>(null), [dice, setDice] = useState<StageId>("passage");
  useEffect(() => { void Promise.all([toLoadout(pick), toLoadout(p.foe)]).then(setPair); }, [pick, p.foe]);
  useEffect(() => { if (p.stage !== "random") return; const t = setInterval(() => setDice((d) => STAGES[(STAGES.indexOf(d) + 1) % STAGES.length]), 700); return () => clearInterval(t); }, [p.stage]);
  const s = p.stage === "random" ? null : p.stage;
  return <Page title="SELECT STAGE" wide back={() => go("practice")}><div className="stagepick"><div className="big">{s ? <StagePreview stage={s} time={p.time} fighters={pair} /> : <div className="screen" style={{ backgroundImage: `url(${stageImage(dice)})` }} />}</div><div className="about">{s ? <><About s={s} />{STAGE_INFO[s].times.length > 1 && <Chips label="TIME OF DAY" value={p.time} options={STAGE_INFO[s].times as readonly string[]} onChange={(time) => setPractice({ time })} />}</> : <><h2>RANDOM</h2><p>One of the {STAGES.length} stages, at any time of day.</p></>}<Btn kind="gold" onClick={() => { if (!s) { const r = pickOne(STAGES); setPractice({ stage: r, time: pickOne(STAGE_INFO[r].times) }); } go("fight"); }}>START FIGHT</Btn></div></div><StagePicker value={p.stage} onPick={(x) => setPractice({ stage: x, time: x === "random" ? "" : STAGE_INFO[x].times[0] })} /></Page>;
}

export function LobbyScreen() {
  const { lobby, me } = useOnline(), { pick, setPick } = useRoster(), go = useUi((s) => s.go), [stage, setStage] = useState<StageId | "random">("random"), [copied, copy] = useCopied(), last = useRef(""), confirmed = useRef(false);
  const mine = lobby?.seats[me], opp = lobby?.seats[1 - me], ready = !!mine?.ready;
  // Share the current choice as it changes, so the opponent sees it live.
  useEffect(() => { if (ready || !opp?.occupied) return; confirmed.current = false; const t = setTimeout(async () => { const loadout = await toLoadout(pick); if (confirmed.current) return; const k = JSON.stringify([loadout, stage, opp.occupied, lobby?.phase]); if (k !== last.current) { last.current = k; sendRoom("select", { loadout, stage, ready: false }); } }, 160); return () => clearTimeout(t); }, [pick, stage, ready, opp?.occupied, lobby?.phase]);
  if (!lobby || !mine || !opp) return null;
  const them = parseLoadout(opp.loadout), waiting = lobby.phase === "waiting", quit = () => { go("menu"); void leaveOnline(); }, other = (1 - me) as 0 | 1;
  const share = () => { const url = inviteLink(lobby.code); if (navigator.share && matchMedia("(pointer: coarse)").matches) void navigator.share({ title: "16-BIT ARCADE", text: `Fight me! Room ${lobby.code}`, url }).catch(() => {}); else copy(url); };
  if (lobby.phase === "agree") return <Agree quit={quit} />;
  const status = waiting ? "WAITING FOR OPPONENT" : !opp.connected ? `OPPONENT RECONNECTING ${lobby.reconnectLeft}` : ready ? "WAITING FOR OPPONENT TO CONFIRM" : opp.ready ? "OPPONENT IS READY" : "CHARACTER SELECTION";
  const Card = ({ i }: { i: 0 | 1 }) => { const s = lobby.seats[i], l = i === me ? null : them; return <article className={`seat ${i === me ? "me" : ""} ${s.ready ? "ready" : ""}`}><b>{i + 1}P</b>{s.occupied ? <><strong>{s.name}</strong><span>{i === me ? "YOU" : l ? `${l.name} / ${l.costume}` : "CHOOSING"}</span><span className={s.connected ? "ok" : "bad"}>{s.connected ? `ONLINE ${s.ping} MS` : "DISCONNECTED"}</span><em>{s.ready ? "READY" : "NOT READY"}</em></> : <strong className="blink">OPEN SEAT</strong>}</article>; };
  const Me = <PickSide side={me} tag={`P${me + 1}`} pick={pick} onPick={setPick} locked={ready} active badge={ready ? "READY" : ""} />;
  const Foe = them && opp.occupied ? <Side side={other} tag={`P${other + 1}`} name={them.name} title={`${opp.name} / ${them.costume}`} text={FIGHTERS[them.archetype].description} look={them.appearance} kind={them.archetype} badge={opp.ready ? "READY" : ""} /> : <section className={`side s${other} empty`}><p className="blink">{opp.occupied ? "CHOOSING" : "OPEN SEAT"}</p></section>;
  return <Page title={lobby.isPrivate ? "PRIVATE MATCH" : "ONLINE MATCH"} wide back={quit}>
    <section className="lobby"><Card i={0} /><div className="mid"><p className="status" role="status">{status}</p>{lobby.notice && <p className="notice">{lobby.notice}</p>}{lobby.code && <><p className="code" aria-label={`Room code ${lobby.code}`}>{lobby.code}</p><div className="row tight"><Btn onClick={() => copy(lobby.code)}>{copied ? "COPIED" : "COPY CODE"}</Btn><Btn onClick={share}>INVITE LINK</Btn></div></>}{waiting && !lobby.isPrivate && <Btn kind="gold" onClick={() => { void leaveOnline().then(() => go("online")); }}>FIND NEW OPPONENT</Btn>}</div><Card i={1} /></section>
    <div className="versus">{me === 0 ? Me : Foe}<div className="middle"><Roster cursors={[{ id: pick.characterId, tag: `P${me + 1}`, side: me }, ...(them && opp.occupied ? [{ id: them.characterId, tag: `P${other + 1}`, side: other }] : [])]} active={me} disabled={ready} onPick={(id) => setPick(wearing(id))} /></div>{me === 0 ? Foe : Me}</div>
    <section className="panel"><h3>STAGE</h3><StagePicker value={stage} votes={opp.stageVote} disabled={ready} onPick={setStage} /><p className="hint">{stage === "random" ? "Any stage. A stage your opponent picks goes first." : `${STAGE_INFO[stage].name}: ${STAGE_INFO[stage].blurb}.`} You both see the final setup and say yes before the fight starts.</p></section>
    <div className="row end sticky">{ready ? <Btn onClick={() => sendRoom("unready")}>CHANGE SELECTION</Btn> : <Btn kind="gold" disabled={waiting} onClick={async () => { confirmed.current = true; last.current = ""; sendRoom("select", { loadout: await toLoadout(pick), stage, ready: true }); }}>{waiting ? "WAITING FOR OPPONENT" : "READY"}</Btn>}</div>
  </Page>;
}
/** The whole match on one card. It starts only when both players accept it. */
function Agree({ quit }: { quit(): void }) {
  const { lobby, me } = useOnline(), s = lobby!.stage as StageId, l = lobby!.seats.map((x) => parseLoadout(x.loadout) ?? defaultLoadout("player1")) as [Loadout, Loadout], mine = lobby!.seats[me], opp = lobby!.seats[1 - me];
  return <Page title="MATCH SETUP" wide back={quit}><p className="status center1" role="status">{!opp.connected ? `OPPONENT RECONNECTING ${lobby!.reconnectLeft}` : mine.agreed ? "WAITING FOR OPPONENT TO ACCEPT" : opp.agreed ? "OPPONENT ACCEPTED" : "DO YOU BOTH AGREE?"}</p>
    <div className="setup">{([0, 1] as const).map((i) => <article key={i} className={`seat c${i} ${lobby!.seats[i].agreed ? "ready" : ""}`}><b>{i + 1}P</b><SpriteView look={l[i].appearance} kind={l[i].archetype} flip={i === 1} scale={1.3} /><strong>{l[i].name}</strong><span>{lobby!.seats[i].name} / {l[i].costume}</span><em>{lobby!.seats[i].agreed ? "ACCEPTED" : "DECIDING"}</em></article>)}<div className="where"><StagePreview stage={s} time={lobby!.time} fighters={l} /><About s={s} />{STAGE_INFO[s].times.length > 1 && <p className="hint">Time of day: {lobby!.time}</p>}</div></div>
    <div className="row end sticky"><Btn onClick={() => sendRoom("agree", { ok: false })}>CHANGE SETUP</Btn><Btn kind="gold" autoFocus disabled={mine.agreed} onClick={() => sendRoom("agree", { ok: true })}>{mine.agreed ? "ACCEPTED" : "ACCEPT MATCH"}</Btn></div></Page>;
}
