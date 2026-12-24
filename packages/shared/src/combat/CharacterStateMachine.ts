import { IN, MAX_ENERGY } from "../constants.ts";
import { FIGHTERS } from "../fighters.ts";
import { CDS, actionable, clampX, defOf, faceOpponent, gravityOf, hurting, isAir, isAttack, isTech, set, total, type Act, type Emit, type FightState } from "./FighterBase.ts";
import { startAttack, stepCues } from "./CharacterAbilityManager.ts";
import { bonusOf, tickResource } from "./CombatResourceManager.ts";
import { tickCombo } from "./ComboManager.ts";
import { recover, slowness, sluggish, tickStatus } from "./StatusEffectManager.ts";
import { spawn } from "./ProjectileManager.ts";
import { stepFinish } from "./UltimateManager.ts";

/** What a fighter does with one tick: timers, the current state, new input, then movement. */
export function stepFighter(s: FightState, i: number, bits: number, pressed: number, emit: Emit) {
  const f = s.p[i], o = s.p[1 - i], d = defOf(f), mo = d.motion;
  f.f++;
  if (f.inv > 0) f.inv--;
  if (s.phase === "fight") {
    f.en = Math.min(MAX_ENERGY, f.en + 0.035 * d.energyMul);
    if (!hurting(f)) f.stun = Math.max(0, f.stun - 0.22);
    tickStatus(f); tickCombo(f); tickResource(s, i, emit);
    const haste = bonusOf(f).haste ?? 1; for (const k of CDS) if (f[k] > 0) f[k] = Math.max(0, f[k] - haste); if (f.cm > 0) f.cm--;
  }
  const speed = d.walk * slowness(f) * (bonusOf(f).speed ?? 1);

  // Held in a throw or an ultimate: the other fighter moves us.
  if (f.act === "held") {
    if (o.act !== "fin") {
      // A punch in the first moments breaks a throw.
      if (o.hold && f.f <= 9 && pressed & (IN.LP | IN.LK)) { o.hold = 0; o.f = Math.max(o.f, total(defOf(o).moves[o.act as "t1"]) - 26); set(f, "idle"); f.inv = 20; f.x = clampX(f.x - f.face * 18); o.x = clampX(o.x - o.face * 18); emit("escape", i, f.x, 46, 0, o.aid); }
      else if (!o.hold) { set(f, f.y > 0 ? "air" : "idle"); }
    }
    return;
  }
  if (f.act === "fin") { stepFinish(s, i, emit); return; }

  // Stunned states run on a timer.
  if (f.act === "hit" || f.act === "chit" || f.act === "dizzy") {
    f.vx *= 0.86;
    if (--f.lock <= 0) { f.lock = 0; if (f.act === "dizzy") set(f, "idle"); else recover(s, i, emit); }
  } else if ((f.act === "block" || f.act === "cblock") && f.lock > 0) {
    f.vx *= 0.84; f.lock--;
    const next: Act = bits & IN.DOWN ? "cblock" : "block";
    if (f.act !== next) f.act = next;
  } else if (f.act === "down") {
    f.vx *= 0.8;
    if (--f.lock <= 0) set(f, "getup");
  } else if (f.act === "getup") {
    f.vx = 0;
    if (f.f >= 20) { f.inv = 14; if (recover(s, i, emit)) f.inv = 0; }
  } else if (f.act === "land") {
    f.vx *= 0.6;
    if (--f.lock <= 0) set(f, "idle");
  } else if (isAttack(f.act)) {
    const m = d.moves[f.act];
    if (m.cues?.length) stepCues(s, i, m, emit);
    else if (f.y <= 0) f.vx *= 0.7;
    if (isAttack(f.act)) {
      if (f.y <= 0 && f.touched && m.rank < 3 && bonusOf(f).leap && pressed & IN.UP && f.jam <= 0) { f.vy = d.jump; f.y = 0.01; f.vx = f.face * d.walk; set(f, "jump"); emit("jump", i, f.x, 0, 0, s.tick >> 3); }
      else if (m.rank < 3 && (f.y <= 0 || isTech(f.act) || bits & IN.SKILL || f.buf & IN.SKILL) && startAttack(s, i, bits, emit)) { /* cancelled into the next move */ }
      else if (f.f >= total(m) + sluggish(f, m)) { if (f.y <= 0) set(f, "idle"); else if (m.recovery < 90 && !isAir(f.act)) set(f, "jump"); }
    }
  } else if (f.act === "win" || f.act === "lose" || f.act === "ko" || f.act === "air") {
    if (f.y <= 0) f.vx *= 0.85;
  } else if (f.act === "jump") {
    // Pressed a moment after leaving the ground: still the upward technique.
    if (pressed & IN.SKILL && bits & IN.UP && f.f <= 5 && d.techniques.some((t) => t.input === "u")) { f.y = 0; f.vy = 0; f.air = 0; set(f, "idle"); }
    else if (!startAttack(s, i, bits, emit) && f.jam <= 0) {
      const dir = (bits & IN.RIGHT ? 1 : 0) - (bits & IN.LEFT ? 1 : 0);
      if (mo.airDash && !(f.air & 128) && f.run && pressed & (IN.LEFT | IN.RIGHT)) { f.air |= 128; f.vx = f.run * mo.airDash; f.vy = 1.6; emit("dash", i, f.x, f.y + 40, 0, s.tick >> 2); }
      else if (mo.airJumps && !(f.air & 64) && pressed & IN.UP && f.f > 6) { f.air |= 64; f.vy = d.jump * 0.82; f.vx = dir * speed * 1.25; set(f, "jump"); emit("jump", i, f.x, f.y, 0, s.tick >> 3); }
    }
  }

  if (actionable(f)) {
    faceOpponent(s, i);
    if (!startAttack(s, i, bits, emit)) {
      const dir = (bits & IN.RIGHT ? 1 : 0) - (bits & IN.LEFT ? 1 : 0);
      let next: Act;
      if (bits & IN.BLOCK) { next = bits & IN.DOWN ? "cblock" : "block"; f.vx = 0; }
      else if (bits & IN.UP && f.jam <= 0) { next = "jump"; f.vy = d.jump; f.vx = dir * speed * 1.25; f.y = 0.01; f.air = 0; emit("jump", i, f.x, 0, 0, s.tick >> 3); }
      else if (bits & IN.DOWN) { next = "crouch"; f.vx = 0; }
      else if (dir) { next = dir === f.face ? "fwd" : "back"; f.vx = dir * speed * (dir === f.face ? 1 : 0.8); }
      else { next = "idle"; f.vx = mo.slide && Math.abs(f.vx) > 0.4 ? f.vx * mo.slide : 0; }
      if (next === "fwd" && f.run === f.face && f.jam <= 0) { next = "run"; f.vx = f.face * speed * 1.75 * mo.run; }
      if (next !== f.act) set(f, next);
    }
  }

  // Physics.
  f.x = clampX(f.x + f.vx);
  if (f.y > 0 || f.vy > 0) {
    f.y += f.vy; f.vy -= gravityOf(f);
    if (mo.glide && f.act === "jump" && bits & IN.UP && f.vy < -mo.glide) f.vy = -mo.glide;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0; f.air = 0;
      if (f.act === "air" || f.act === "ko") {
        emit("down", i, f.x, 0, 0, s.tick >> 3);
        if (f.act === "air") { set(f, f.hp <= 0 ? "ko" : "down"); f.lock = 34; }
      } else if (isAir(f.act)) { f.vx = 0; set(f, "land"); f.lock = 4; emit("land", i, f.x, 0, 0, s.tick >> 3); }
      else if (isAttack(f.act) && FIGHTERS[f.kind].moves[f.act].rank >= 2.5) {
        const m = d.moves[f.act]; f.vx = 0; if (m.onLand) spawn(s, i, m.onLand, emit);
        set(f, "land"); f.lock = m.landLag ?? 20; emit("land", i, f.x, 0, 0, s.tick >> 3);
      }
    }
  }
}
