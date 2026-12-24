import type { Cue, Move, MoveId, TechInput } from "../abilities.ts";
import { IN, SPECIAL_COST, ULT_COST } from "../constants.ts";
import { FIGHTERS } from "../fighters.ts";
import { ACTS, CDS, clampX, defOf, faceOpponent, hurting, set, total, type Emit, type FightState, type FighterState } from "./FighterBase.ts";
import { canCancel } from "./ComboManager.ts";
import { add, bonusOf, gain } from "./CombatResourceManager.ts";
import { eruptAll, markers, shotOf, spawn, waiting } from "./ProjectileManager.ts";

/** Turns button presses into moves, checks what they cost, and runs their timed actions. */
export function techInput(f: FighterState, bits: number, air: boolean): TechInput {
  if (air) return bits & IN.DOWN ? "ad" : "a";
  if (bits & IN.DOWN) return "d"; if (bits & IN.UP) return "u";
  const dir = (bits & IN.RIGHT ? 1 : 0) - (bits & IN.LEFT ? 1 : 0);
  return dir ? (dir === f.face ? "f" : "b") : "n";
}
/** The technique in that direction, or the plain one when there is none. */
export function techSlot(f: FighterState, input: TechInput): number {
  const l = defOf(f).techniques, find = (k: TechInput) => l.findIndex((t) => t.input === k);
  const n = find(input); return n >= 0 ? n : input === "ad" ? find("a") : input === "a" ? -1 : find("n");
}
/** Whether a technique could start now, apart from timing. The move list, the computer and the engine all ask here. */
export const techReady = (f: FighterState, n: number) => f[CDS[n]] <= 0 && f.jam <= 0 && !(f.y > 0 && f.air & (1 << n));

export function startAttack(s: FightState, i: number, bits: number, emit: Emit): boolean {
  const f = s.p[i], d = defOf(f);
  if (f.bufT <= 0) return false;
  const b = f.buf, air = f.y > 0, low = !!(bits & IN.DOWN), action = d.mechanic.action;
  let id: MoveId | null = null, slot = -1;
  if (b & IN.ULT && !air && f.en >= ULT_COST) id = "ult";
  else if (b & IN.SPECIAL && !air && f.en >= SPECIAL_COST) id = "sp";
  else if (b & IN.SKILL) {
    if (bits & IN.BLOCK && !air) { if (action && f.cm <= 0 && f.res >= action.cost && (action.move.cues?.every((c) => c.do !== "sacrifice" || f.hp > c.hp + 8) ?? true)) id = "mech"; }
    else { slot = techSlot(f, techInput(f, bits, air)); if (slot >= 0 && techReady(f, slot)) id = `t${slot + 1}` as MoveId; }
  }
  else if (b & IN.HK) id = air ? "jk" : low ? "chk" : "hk";
  else if (b & IN.HP) id = air ? "jp" : low ? "chp" : "hp";
  else if (b & IN.LK) id = air ? "jk" : low ? "clk" : "lk";
  else if (b & IN.LP) id = air ? "jp" : low ? "clp" : "lp";
  if (!id || (f.act in d.moves && !canCancel(f, id))) return false;
  const m = d.moves[id];
  if (id === "sp") f.en -= SPECIAL_COST;
  if (id === "ult") { f.en -= ULT_COST; s.stop = 28; }
  if (id === "mech") { f.res -= action!.cost; f.cm = action!.cd; }
  if (slot >= 0) { f[CDS[slot]] = d.techniques[slot].cd; if (air) f.air |= 1 << slot; gain(s, i, m.cues?.some((c) => c.do === "dash" || c.do === "blink") ? "dash" : "special", emit); }
  const ran = f.act === "run";
  f.bufT = 0; f.hits = 0; f.touched = 0; f.aid++;
  if (!air) { f.vx = 0; faceOpponent(s, i); }
  set(f, id);
  // Friction below is 0.7 a tick, so this covers `step` pixels in total.
  if (!air) f.vx = f.face * ((m.step ?? 0) * 0.3 + (ran && m.rank < 3 ? d.walk * 1.5 : 0));
  // A shadow left standing repeats a heavy strike a moment later, from where it stands.
  if (d.mechanic.show === "echo" && m.rank === 2 && !air) { const q = waiting(s, i)[0]; if (q) { q.act = ACTS.indexOf(id); q.age = -16; q.life = 16 + total(m) + 2; q.face = s.p[1 - i].x > q.x ? 1 : -1; } }
  emit(id === "ult" ? "ult" : id === "sp" ? "charge" : slot >= 0 ? "tech" : id === "mech" ? "mech" : "swing", i, f.x, f.y + 60, slot >= 0 ? slot : m.rank);
  return true;
}

const allowed = (f: FighterState, c: Cue) => (c.need === undefined || f.res >= c.need) && (c.stance === undefined || f.st === c.stance);

export function stepCues(s: FightState, i: number, m: Move, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i], big = f.act === "ult";
  if (f.y <= 0) f.vx = 0;
  for (const c of m.cues!) {
    if (c.do === "blink" && f.f === c.at - 9) emit("vanish", i, f.x, f.y + 46);
    const end = "to" in c && typeof c.to === "number" ? c.to : c.at;
    if (f.f < c.at || f.f > end || !allowed(f, c)) continue;
    if (c.spend !== undefined) { if (f.f !== c.at || f.res < c.spend) continue; f.res -= c.spend; emit("mech", i, f.x, f.y + 60, 1, f.aid * 10 + 1); }
    switch (c.do) {
      case "invincible": f.inv = Math.max(f.inv, 1); break;
      case "dash": f.vx = f.face * c.v; if (f.f === c.at) emit("dash", i, f.x, f.y + 46, big ? 1 : 0); break;
      case "rise": f.vy = c.vy; f.y = Math.max(f.y, 0.01); f.vx = f.face * c.vx; emit(c.vy > 0 ? "rise" : "dash", i, f.x, f.y + 40); break;
      case "float": f.vy = c.vy + 0.5 * (defOf(f).motion.gravity ?? 1); f.y = Math.max(f.y, 0.01); f.vx = f.face * c.vx; break;
      case "quake": emit("quake", i, f.x + f.face * 40, 0); break;
      case "blink": {
        const mark = c.to === "echo" ? waiting(s, i)[0] : c.to === "marker" ? markers(s, i).find((q) => Math.sign(q.x - o.x) === Math.sign(o.x - f.x)) : undefined;
        if (mark) { if (c.to === "echo") { const x = f.x; f.x = clampX(mark.x); mark.x = x; mark.age = 0; } else { f.x = clampX(mark.x); mark.life = 0; } }
        else if (c.to === "echo") break;
        else if (c.to === "ahead") f.x = clampX(f.x + f.face * c.gap);
        else { const behind = o.x - o.face * c.gap; f.x = clampX(Math.abs(clampX(behind) - o.x) < 20 ? o.x + o.face * c.gap : behind); }
        faceOpponent(s, i); emit("appear", i, f.x, f.y + 46); break;
      }
      case "shot": spawn(s, i, c.shot, emit); break;
      case "echo": {
        const d = defOf(f).shots.find((e) => e.shot.body)!.shot, q = spawn(s, i, d, emit, { x: clampX(f.x + f.face * (c.x ?? 0)), y: 0, act: c.act ? ACTS.indexOf(c.act) : 0 });
        if (c.act) { q.age = -(c.wait ?? 0); q.life = (c.wait ?? 0) + total(defOf(f).moves[c.act]) + 2; q.vx = f.face * (c.vx ?? 0); }
        break;
      }
      case "erupt": eruptAll(s, i, emit); break;
      case "stance": f.st = (f.st + 1) % defOf(f).mechanic.stances!.length; emit("level", i, f.x, f.y + 60, f.st, f.aid * 10 + 2); break;
      case "sacrifice": f.hp = Math.max(1, f.hp - c.hp); add(s, i, c.gain, emit); break;
      case "shield": f.shield = c.ticks; emit("shield", i, f.x, f.y + 46, c.ticks); break;
      case "grab": {
        if (f.hold) break;
        const dist = (o.x - f.x) * f.face;
        if (o.y <= 0 && o.inv <= 0 && !hurting(o) && !["down", "getup", "ko", "fin"].includes(o.act) && dist > -16 && dist <= c.range) {
          f.hold = 1; f.f = end; o.hold = 0; o.lock = 0; o.vx = o.vy = 0; set(o, "held"); o.face = -f.face; emit("grab", i, o.x, 46);
        } else if (f.f === end) f.f = Math.max(f.f, total(m) - 26);
        break;
      }
      case "carry": if (f.hold) { o.x = clampX(f.x + f.face * c.x); o.y = c.y; f.inv = Math.max(f.inv, 2); } break;
      case "throw": if (f.hold) {
        f.hold = 0; const d = defOf(f), dmg = m.damage * d.damageMul * (bonusOf(f).dmg ?? 1);
        o.hp = Math.max(0, o.hp - dmg); set(o, "air"); o.y = Math.max(0.01, o.y); o.vx = f.face * c.vx; o.vy = c.vy; o.inv = 40;
        gain(s, i, "grab", emit); f.en = Math.min(100, f.en + dmg * 1.2 * d.energyMul); o.en = Math.min(100, o.en + dmg * 0.8 * defOf(o).energyMul);
        s.stop = 10; emit("throw", i, o.x, o.y + 46, 0, f.aid); if (o.hp <= 0) emit("ko", i, o.x, o.y + 46, 0, s.round);
      } break;
      case "counter": {
        const longer = m.cues!.some((x) => x.do === "counter" && x.to > c.to && allowed(f, x));
        if (f.f === c.to && !longer) f.f = Math.max(f.f, m.startup + m.active + 1);
        break;
      }
    }
  }
}

