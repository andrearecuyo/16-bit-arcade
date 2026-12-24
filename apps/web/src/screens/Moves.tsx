import type { FighterDef, MoveId, TechInput } from "@p1/shared";

export interface Entry { key: string; moves: MoveId[]; input: string; name: string; blurb: string }
const DIR: Record<TechInput, string> = { n: "H", f: "FORWARD + H", b: "BACK + H", d: "DOWN + H", u: "UP + H", a: "JUMP, H", ad: "JUMP, DOWN + H" };
const SHORT: Record<string, string> = { lp: "J", hp: "K", lk: "U", hk: "I", clp: "S+J", chp: "S+K", clk: "S+U", chk: "S+I", sp: "SPACE", ult: "O" };
/** Every move a fighter has, with the buttons for it. */
export function moveEntries(f: FighterDef): Entry[] {
  const out: Entry[] = f.techniques.map((t, i) => ({ key: `t${i + 1}`, moves: [`t${i + 1}` as MoveId], input: DIR[t.input], name: t.name, blurb: t.blurb }));
  const a = f.mechanic.action; if (a) out.push({ key: "mech", moves: ["mech"], input: "L + H", name: a.name, blurb: a.blurb });
  out.push({ key: "sp", moves: ["sp"], input: "SPACE", name: f.special.name, blurb: f.special.blurb }, { key: "ult", moves: ["ult"], input: "O", name: f.ultimate.name, blurb: f.ultimate.blurb });
  for (const r of f.routes) out.push({ key: r.name, moves: r.steps, input: r.steps.map((s) => SHORT[s] ?? DIR[f.techniques[+s.slice(1) - 1].input]).join("  ›  "), name: r.name, blurb: "Combo route" });
  return out;
}
export function MoveList({ fighter, chosen, onPick }: { fighter: FighterDef; chosen?: string; onPick?: (e: Entry) => void }) {
  const rows = moveEntries(fighter);
  return <ul className="movelist">{rows.map((e) => {
    const body = <><kbd>{e.input}</kbd><span><b>{e.name}</b><p>{e.blurb}</p></span></>;
    return <li key={e.key}>{onPick ? <button type="button" aria-pressed={chosen === e.key} onClick={() => onPick(e)}>{body}</button> : body}</li>;
  })}</ul>;
}
export const Signature = ({ fighter }: { fighter: FighterDef }) => <p className="spec"><b>{fighter.mechanic.name}</b> {fighter.mechanic.blurb}</p>;
