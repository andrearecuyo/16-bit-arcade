import Phaser from "phaser";
import { FIGHTERS, VIEW_H, VIEW_W, TECHS, type Beat, type FightEvent, type FightState, type FighterState, type Fx } from "@p1/shared";
import { useSettings } from "../lib/settings.ts";
import type { SpriteSet } from "../lib/sprites.ts";
import { canvas } from "./paint.ts";
import { FLOOR } from "./kit.ts";
import { drawFinish } from "./cinematics.ts";

/**
 * VFXManager: every effect that is not a projectile. It owns its objects and their lifetimes,
 * keeps a ceiling on how many are alive, and reads the fight state: it never changes it.
 */
export const col = (h: string) => parseInt(h.slice(1), 16);
export interface Palette { dark: number; main: number; light: number; core: number }
const MAX_POPS = 90, MAX_GHOSTS = 28;

/** Pixel shapes left by strikes, one per fighting style, painted white and tinted when used. */
export function trailTextures(t: Phaser.Textures.TextureManager) {
  const make = (k: string, draw: (dot: (x: number, y: number, w?: number, h?: number, a?: number) => void) => void) => { if (!t.exists(`trail-${k}`)) t.addCanvas(`trail-${k}`, canvas(64, 64, (c) => draw((x, y, w = 1, h = 1, a = 1) => { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }))); };
  const curve = (dot: Function, r: number, w: number, from = -1.3, to = 1.3, cx = 20) => { for (let a = from; a <= to; a += 0.03) { const k = Math.sin(((a - from) / (to - from)) * Math.PI); for (let i = 0; i < w * k + 1; i++) dot(cx + Math.cos(a) * (r - i), 32 + Math.sin(a) * (r - i), 2, 2, 1 - i / (w + 2)); } };
  make("arc", (d) => curve(d, 30, 9));
  make("claw", (d) => { for (const o of [-13, 0, 13]) for (let x = 6; x < 58; x++) { const k = Math.sin(((x - 6) / 52) * Math.PI); d(x, 20 + o + x * 0.42, 1, 4 * k + 1); } });
  make("crush", (d) => { curve(d, 28, 15, -1.1, 1.1); for (let i = 0; i < 26; i++) d(30 + ((i * 37) % 30), 6 + ((i * 23) % 52), 4, 4); });
  make("flame", (d) => { for (let x = 4; x < 60; x++) { const k = (x - 4) / 56, h = 22 * Math.sin(k * Math.PI) * (1 + 0.35 * Math.sin(x * 0.7)); for (let y = -h; y < h * 0.5; y += 2) d(x, 32 + y - k * 6, 2, 2, 1 - Math.abs(y) / (h + 4)); } });
  make("frost", (d) => { curve(d, 30, 4); for (let i = 0; i < 6; i++) { const a = -1.1 + i * 0.44, x = 20 + Math.cos(a) * 30, y = 32 + Math.sin(a) * 30; for (let j = -6; j <= 6; j++) { d(x + j, y, 1, 1); d(x, y + j, 1, 1); d(x + j * 0.7, y + j * 0.7); } } });
  make("zap", (d) => { let y = 32; for (let x = 2; x < 62; x += 6) { const n = 32 + (((x * 13) % 34) - 17); for (let j = 0; j <= 6; j++) d(x + j, y + ((n - y) * j) / 6, 2, 3); y = n; } });
  make("katana", (d) => { curve(d, 31, 3, -1.45, 1.45); curve(d, 36, 1, -1, 1); });
  make("feather", (d) => { curve(d, 28, 5); for (let i = 0; i < 9; i++) { const x = 24 + ((i * 29) % 34), y = 8 + ((i * 41) % 48); for (let j = 0; j < 8; j++) d(x + j, y + j * 0.5, 2, 2, 1 - j / 9); } });
  make("cross", (d) => { for (let i = 0; i < 56; i++) { const w = Math.sin((i / 56) * Math.PI) * 5 + 1; d(4 + i, 4 + i, w, 2); d(60 - i, 4 + i, w, 2); } });
  make("reap", (d) => { curve(d, 32, 12, -1.6, 1.0, 24); curve(d, 20, 3, -1.2, 0.6, 24); });
  make("ripple", (d) => { for (const r of [30, 22, 14]) curve(d, r, 3, -1.1, 1.1); });
  make("hex", (d) => { for (const r of [28, 18]) for (let s = 0; s < 6; s++) { const a = (s / 6) * 6.283, b = ((s + 1) / 6) * 6.283; for (let k = 0; k <= 1; k += 0.04) d(32 + (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * k) * r, 32 + (Math.sin(a) + (Math.sin(b) - Math.sin(a)) * k) * r, 2, 2); } });
}

export class VFXManager {
  private fx: Phaser.GameObjects.Particles.ParticleEmitter; private pops = 0; private ghosts = 0;
  /** behind the fighters and in front of them: cleared and redrawn every frame */
  readonly back: Phaser.GameObjects.Graphics; readonly front: Phaser.GameObjects.Graphics;
  private veil: Phaser.GameObjects.Rectangle; private flashRect: Phaser.GameObjects.Rectangle;
  private struck = [-1, -1]; private lastT = [-1, -1]; private stateT = 0; private impact = 0;
  constructor(readonly scene: Phaser.Scene, private sets: SpriteSet[], private energy: number[], private kinds: FighterState["kind"][]) {
    this.fx = scene.add.particles(0, 0, "px", { emitting: false, lifespan: { min: 180, max: 460 }, speed: { min: 50, max: 190 }, scale: { start: 1.5, end: 0 }, blendMode: "ADD", maxAliveParticles: 420 }).setDepth(30);
    this.veil = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x080418).setOrigin(0).setScrollFactor(0).setDepth(0.5).setAlpha(0);
    this.back = scene.add.graphics().setDepth(7); this.front = scene.add.graphics().setDepth(24);
    this.flashRect = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(9).setAlpha(0);
  }
  fxOf(i: number): Fx { return FIGHTERS[this.kinds[i]].effects; }
  /** The fighter's own palette, with the colour the player chose as the main one. */
  pal(i: number): Palette { const p = this.fxOf(i).palette, e = this.energy[i]; return { dark: col(p[0]), main: e, light: col(p[2]), core: col(p[3]) }; }


  burst(x: number, y: number, tint: number[], n: number, speed = 150, life = 380) { this.fx.ops.tint.loadConfig({ tint }); this.fx.updateConfig({ tint, speed: { min: speed * 0.25, max: speed }, lifespan: { min: life * 0.4, max: life }, scale: { start: 1.5, end: 0 }, blendMode: "ADD" }); this.fx.emitParticleAt(x, y, n); }
  dust(x: number, y: number, n: number, tint = 0xc8b8a8) { this.fx.ops.tint.loadConfig({ tint: [tint] }); this.fx.updateConfig({ tint: [tint], speed: { min: 10, max: 52 }, lifespan: { min: 140, max: 320 }, scale: { start: 1.2, end: 0 }, blendMode: "NORMAL" }); this.fx.emitParticleAt(x, y, n); }
  pop(key: string, x: number, y: number, tint: number, from: number, to: number, ms: number, o: { flip?: boolean; angle?: number; spin?: number; depth?: number; alpha?: number } = {}) {
    if (this.pops >= MAX_POPS) return null; this.pops++;
    const im = this.scene.add.image(x, y, key).setTint(tint).setScale(from).setDepth(o.depth ?? 31).setBlendMode("ADD").setFlipX(!!o.flip).setAngle(o.angle ?? 0).setAlpha(o.alpha ?? 1);
    this.scene.tweens.add({ targets: im, scale: to, alpha: 0, angle: (o.angle ?? 0) + (o.spin ?? 0), duration: ms, ease: "Quad.out", onComplete: () => { this.pops--; im.destroy(); } });
    return im;
  }
  shake(ms: number, k: number) { if (useSettings.getState().shake) this.scene.cameras.main.shake(ms, k); }
  /** A fading copy of a fighter left where it was. */
  ghost(i: number, sp: Phaser.GameObjects.Sprite, tint: number, alpha = 0.55, ms = 240) {
    if (this.ghosts >= MAX_GHOSTS) return; this.ghosts++;
    const g = this.scene.add.sprite(sp.x, sp.y, `f${i}`, sp.frame.name).setOrigin(sp.originX, sp.originY).setFlipX(sp.flipX).setTintFill(tint).setAlpha(alpha).setDepth(9.5);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => { this.ghosts--; g.destroy(); } });
  }
  trail(i: number, x: number, y: number, face: number, scale = 1, angle = 0, ms = 160) { const p = this.pal(i), k = `trail-${this.fxOf(i).trail}`, flip = face < 0; this.pop(k, x, y, p.main, scale * 0.8, scale * 1.15, ms, { flip, angle: angle * face }); this.pop(k, x, y, p.core, scale * 0.6, scale * 0.8, ms * 0.7, { flip, angle: angle * face, alpha: 0.7 }); }

  /** The shape of each technique, chosen by its fighter. */
  private technique(i: number, f: FighterState, x: number, y: number, slot: number) {
    const p = this.pal(i), face = f.face, ax = x + face * 34, ay = y - 46, kind = this.fxOf(i).techniques[slot] ?? "strike";
    switch (kind) {
      case "strike": this.trail(i, ax, ay, face, 0.95); this.burst(ax + face * 12, ay, [p.main, p.core], 6, 110); break;
      case "spin": this.trail(i, ax, ay, face, 1.1, 20, 220); this.trail(i, x - face * 30, ay + 8, -face, 0.9, -20, 220); this.pop("ring", x, ay, p.main, 0.5, 1.3, 220); break;
      case "rush": this.trail(i, ax, ay, face, 1.2); this.pop("ring", x - face * 18, ay, p.light, 0.2, 0.9, 200); this.burst(x - face * 24, ay, [p.main, p.light], 14, 130); break;
      case "burst": this.pop("glow", ax, ay, p.main, 0.6, 2.4, 260); this.pop("spark", ax, ay, p.core, 0.8, 1.8, 200); this.trail(i, ax, ay, face, 1.3); this.shake(90, 0.006); break;
      case "guard": this.pop("ring", x, ay, p.light, 1.1, 0.5, 340); this.pop("glow", x, ay, p.main, 2, 0.8, 340, { alpha: 0.6 }); break;
      case "rise": this.trail(i, x + face * 20, y - 76, face, 1.15, -70, 220); this.burst(x, FLOOR - 4, [p.main, p.light, p.core], 18, 190, 460); break;
      case "slam": this.pop("ring", ax, FLOOR, p.light, 0.3, 1.8, 280); this.trail(i, ax, y - 30, face, 1.2, 55, 200); this.dust(ax, FLOOR - 2, 14); this.shake(160, 0.011); break;
      case "vanish": this.pop("glow", x, ay, p.dark, 1.8, 0.3, 260); this.burst(x, ay, [p.main, p.dark, p.core], 18, 130, 420); break;
      case "pull": this.pop("ring", ax, ay, p.main, 1.5, 0.2, 320); this.trail(i, ax, ay, -face, 0.9, 0, 260); break;
      case "cast": this.pop("orb", x + face * 30, ay, p.light, 1.1, 0.1, 220); this.pop("ring", x + face * 30, ay, p.main, 0.2, 1, 220); break;
    }
  }

  /** Runs once per frame for each fighter: strike shapes, movement afterimages and signs of the fighter's state. */
  fighter(s: FightState, i: number, sp: Phaser.GameObjects.Sprite, x: number, y: number) {
    const f = s.p[i], d = FIGHTERS[f.kind], p = this.pal(i), t = this.stateT, m = f.act in d.moves ? d.moves[f.act as "lp"] : null, g = this.front, bg = this.back;
    if (m && f.act !== "fin" && f.f >= m.startup && this.struck[i] !== f.aid) {
      this.struck[i] = f.aid; const slot = TECHS.indexOf(f.act as "t1");
      if (slot >= 0) this.technique(i, f, x, y, slot);
      else if (m.rank === 2) this.trail(i, x + f.face * 36, y - (f.act[0] === "c" ? 24 : 48), f.face, 0.75, f.act === "chp" ? -60 : f.act === "chk" ? 25 : 0);
    }
    // Speed leaves a shape of its own.
    const moving = Math.abs(f.vx) > 3.6 && !["hit", "chit", "air", "held"].includes(f.act), over = this.fxOf(i).element === "storm" && f.st === 1, crimson = this.fxOf(i).element === "nova" && f.res >= 20;
    if ((moving || over) && t % (over && !moving ? 9 : 4) === 0) this.ghost(i, sp, p.main, over ? 0.5 : 0.42);
    if (crimson && m && t % 5 === 0) this.ghost(i, sp, 0xe0203c, 0.15 + f.res / 320, 200);
    if (d.motion.gait === "stomp" && (f.act === "fwd" || f.act === "run") && t % 16 === 0) { this.dust(x, FLOOR - 2, 7); this.shake(40, 0.002); }
    if (d.motion.gait === "glide" && (f.act === "fwd" || f.act === "run") && t % 6 === 0) this.burst(x - f.face * 14, FLOOR - 4, [p.light], 1, 20, 420);

    // ---- states ----
    const orbit = (n: number, r: number, h: number, draw: (px: number, py: number, k: number) => void) => { for (let k = 0; k < n; k++) { const a = t * 0.06 + (k / n) * 6.283; draw(x + Math.cos(a) * r, y - h + Math.sin(a) * r * 0.32, k); } };
    const aura = (c: number, a: number, w: number, h: number) => bg.fillStyle(c, a).fillEllipse(x, y - h / 2, w + Math.sin(t * 0.2) * 4, h + Math.cos(t * 0.17) * 5);
    switch (this.fxOf(i).element) {
      case "nova": if (f.res >= 40) aura(p.main, 0.05 + f.res / 900, 46, 92); if (f.res >= 100) { aura(0xffffff, 0.08, 28, 72); if (t % 3 === 0) this.burst(x + (Math.random() - 0.5) * 34, y - Math.random() * 70, [0xe0203c, p.main, 0xffffff], 2, 46, 380); } break;
      case "fire": if (f.res >= 40 && t % (f.res >= 80 ? 2 : 4) === 0) this.burst(x + (Math.random() - 0.5) * 26, y - (f.y > 0 ? 6 : 0) - Math.random() * 20, [p.main, p.light, p.core], 2, 40, 420); if (f.res >= 80) aura(p.main, 0.1, 40, 84); break;
      case "stone": if (f.res >= 60) { bg.lineStyle(2, p.light, 0.5); for (let k = -2; k <= 2; k++) bg.lineBetween(x + k * 9, FLOOR, x + k * 17, FLOOR + 5 + (k % 2) * 2); if (t % 9 === 0) this.dust(x + (Math.random() - 0.5) * 36, FLOOR - 2, 2, p.light); } break;
      case "storm": if (over && t % 3 === 0) this.pop("trail-zap", x + (Math.random() - 0.5) * 46, y - 20 - Math.random() * 60, p.light, 0.5, 0.3, 90, { angle: Math.random() * 360 }); break;
      case "dragon": { const c = col(d.mechanic.stances![f.st].color); bg.lineStyle(2, c, 0.8).strokeEllipse(x, FLOOR + 1, 46 + Math.sin(t * 0.1) * 3, 10); if (t % 7 === 0) this.burst(x + (Math.random() - 0.5) * 30, FLOOR - 3, [c], 1, 24, 500); break; }
      case "holy": orbit(Math.floor(f.res / 20 + 0.01), 26, 62, (px, py) => g.fillStyle(p.core, 0.95).fillCircle(px, py, 2.5).fillStyle(p.light, 0.35).fillCircle(px, py, 5)); break;
      case "blood": if (f.res >= 25) aura(p.dark, f.res / 420, 44, 88); if (f.res >= 60 && t % 8 === 0) this.burst(x + (Math.random() - 0.5) * 30, y - 20 - Math.random() * 50, [p.main, p.dark], 1, 14, 600); break;
      case "water": if (f.res >= 40 && t % (f.res >= 80 ? 3 : 6) === 0) this.burst(x + (Math.random() - 0.5) * 30, FLOOR - 4 - Math.random() * 16, [p.light, p.core], 2, 50, 360); if (f.res >= 60) { bg.lineStyle(2, p.light, 0.55); bg.strokeEllipse(x, FLOOR - 2 - ((t % 30) / 30) * 20, 40, 8); } break;
      case "plasma": if (f.res >= 40) { const o = s.p[1 - i], ox = o.x, oy = FLOOR - o.y - 46, r = 17 + Math.sin(t * 0.1) * 2; g.lineStyle(1, p.light, 0.8); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.lineBetween(ox + a * r, oy + b * r, ox + a * (r - 6), oy + b * r); g.lineBetween(ox + a * r, oy + b * r, ox + a * r, oy + b * (r - 6)); } } break;
      case "ice": if (t % 14 === 0) this.burst(x + f.face * 10, y - 66, [p.core], 1, 18, 700); break;
      case "shadow": if (t % 6 === 0) this.burst(x + (Math.random() - 0.5) * 24, FLOOR - f.y - 4, [p.main, p.dark], 1, 14, 620); break;
      case "sand": if (t % (moving ? 2 : 10) === 0) this.dust(x - f.face * 12, FLOOR - 2, moving ? 3 : 1, p.light); break;
    }
    // Things done to this fighter.
    if (f.chill > 0) orbit(f.chill, 22, 30, (px, py) => g.fillStyle(0xbfefff, 0.95).fillTriangle(px, py - 4, px - 3, py, px + 3, py).fillTriangle(px, py + 4, px - 3, py, px + 3, py));
    if (f.ice > 0) { g.fillStyle(0x9fe0ff, 0.34).fillRect(x - 20, y - 82, 40, 82); g.lineStyle(2, 0xffffff, 0.85).strokeRect(x - 20, y - 82, 40, 82).lineBetween(x - 20, y - 66, x - 4, y - 82).lineBetween(x + 6, y, x + 20, y - 18); }
    if (f.jam > 0) { g.fillStyle(0x60ff80, 0.8); for (let k = 0; k < 6; k++) g.fillRect(x - 20 + ((k * 17 + t * 2) % 40), y - 12 - ((k * 29) % 60), 5, 2); }
    if (f.shield > 0) { g.lineStyle(2, p.light, f.shield < 40 && t % 8 < 4 ? 0.25 : 0.7).strokeEllipse(x, y - 44, 50, 96); g.lineStyle(1, p.core, 0.8).strokeEllipse(x, y - 92, 24, 6); }
    // Winning has its own weather.
    if (f.act === "win" && t % 5 === 0) this.burst(x + (Math.random() - 0.5) * 60, y - Math.random() * 90, [p.main, p.light, p.core], 3, 60, 700);
  }

  /** Call once per rendered frame before the fighters. */
  begin() { this.stateT++; this.back.clear(); this.front.clear(); }

  /** The scene of a connected ultimate. Driven by the fight state, so a rollback never skips or repeats it. */
  cinematic(s: FightState, sp: Phaser.GameObjects.Sprite[], base: number[]) {
    let dark = 0, color = 0x080418, white = 0, running = false;
    for (let i = 0; i < 2; i++) {
      const f = s.p[i];
      // While an ultimate starts, the stage steps back.
      if (f.act === "ult" && f.f < FIGHTERS[f.kind].moves.ult.startup + 14) { dark = Math.max(dark, 0.55); color = this.pal(i).dark; }
      if (f.act !== "fin") { this.lastT[i] = -1; continue; }
      running = true; const t = f.f, was = this.lastT[i] < 0 ? t - 1 : this.lastT[i]; this.lastT[i] = t;
      const v = sp[1 - i], me = sp[i], p = this.pal(i), beats = this.fxOf(i).finish, once = (b: Beat) => b.at > was && b.at <= t;
      for (const b of beats) {
        if (b.fx === "dark" && t >= b.at && t <= b.to) { dark = b.k ?? 0.7; color = col(b.color); }
        else if (b.fx === "slashes" && t >= b.at && t <= b.to && t > was) { for (let k = 0; k < Math.ceil((b.n * 3) / Math.max(1, b.to - b.at)); k++) { const a = Math.random() * 180, ox = (Math.random() - 0.5) * 46, oy = (Math.random() - 0.5) * 60; this.pop("trail-katana", v.x + ox, v.y - 46 + oy, k % 2 ? p.core : p.main, 0.9, 1.6, 170, { angle: a }); } this.burst(v.x, v.y - 46, [p.main, p.core], 3, 170, 260); }
        else if (b.fx === "orb" && t >= b.at && t <= b.to) { const k = (t - b.at) / (b.to - b.at), r = 6 + b.size * 13 * k, cy = FLOOR - b.y; this.front.fillStyle(p.main, 0.45).fillCircle(v.x, cy, r * 1.35).fillStyle(p.main, 0.9).fillCircle(v.x, cy, r).fillStyle(p.core, 1).fillCircle(v.x, cy, r * 0.55); if (t % 3 === 0) this.burst(v.x, cy, [p.main, p.core], 4, 90, 320); }
        else if (b.fx === "blast" && once(b)) { const k = b.size ?? 1, y = v.y - 46; this.pop("glow", v.x, y, p.main, 1, 5.5 * k, 520); this.pop("glow", v.x, y, p.core, 0.6, 2.6 * k, 300); for (let n = 0; n < 3; n++) this.pop("ring", v.x, y, n ? p.light : p.core, 0.2 + n * 0.2, (1.5 + n) * k, 340 + n * 110); this.pop("spark", v.x, y, p.core, 1, 4 * k, 280); this.burst(v.x, y, [p.main, p.light, p.core], 60, 330, 800); this.shake(320, 0.014 * k); }
        else if (b.fx === "impact" && once(b)) this.impact = 7;
        else if (b.fx === "rain" && t >= b.at && t <= b.to && t % 2 === 0) { const x = this.scene.cameras.main.scrollX + Math.random() * VIEW_W; this.dust(x, 20 + Math.random() * 120, 1, p.light); }
        else if (b.fx === "scene" && t >= b.at && t <= b.to) drawFinish({ vfx: this, i, element: this.fxOf(i).element, t: t - b.at, len: b.to - b.at, k: (t - b.at) / (b.to - b.at), pal: p, me, foe: v, back: this.back, front: this.front });
      }
      for (const [from, to] of FIGHTERS[f.kind].ultimate.finish.hide ?? []) if (t >= from && t < to) me.setAlpha(0);
    }
    // The blow that matters: a white frame with both figures in silhouette.
    if (this.impact > 0 && running) { this.impact--; white = this.impact > 2 ? 0.92 : 0.45; if (this.impact > 2) for (const v of sp) v.setTintFill(0x14040c); else sp.forEach((v, i) => v.setTint(base[i])); } else { if (this.impact) this.impact = 0; sp.forEach((v, i) => { if (v.tintFill) v.setTint(base[i]); }); }
    this.flashRect.setAlpha(white);
    this.veil.setFillStyle(color).setAlpha(Phaser.Math.Linear(this.veil.alpha, dark, running ? 0.25 : 0.16));
  }

  /** What the newer events look like. Returns false for events this does not handle. */
  event(e: FightEvent, sp: Phaser.GameObjects.Sprite[]): boolean {
    const x = e.x, y = FLOOR - e.y, i = Math.max(0, e.p), p = this.pal(i);
    switch (e.type) {
      case "tech": case "swing": return e.type === "tech";
      case "mech": this.pop("ring", x, y, p.light, 0.3, 1.6, 300); this.pop("glow", x, y, p.main, 0.8, 2.4, 320); break;
      case "level": this.pop("ring", x, y, p.main, 0.4, 1.2 + e.n * 0.12, 260); this.burst(x, y, [p.main, p.core], 10, 110); break;
      case "burst": this.scene.cameras.main.flash(90, 255, 255, 255); for (let k = 0; k < 3; k++) this.pop("ring", x, y, k ? p.main : p.core, 0.3, 2 + k, 340 + k * 90); this.burst(x, y, [p.main, p.light, p.core], 40, 250, 620); this.shake(200, 0.01); break;
      case "chill": this.burst(x, y, [0xffffff, 0x80d8ff], 6 + e.n * 2, 90, 400); break;
      case "freeze": this.pop("trail-frost", x, y, 0xffffff, 0.6, 2.4, 360); this.pop("trail-frost", x, y, 0x80d8ff, 0.6, 2.4, 360, { flip: true }); this.burst(x, y, [0xffffff, 0x80d8ff], 30, 200, 620); break;
      case "jam": this.pop("trail-hex", x, y, 0x60ff80, 2.2, 0.8, 320); break;
      case "grab": this.pop("ring", x, y, 0xffffff, 1.2, 0.3, 200); this.pop("spark", x, y, p.light, 0.5, 1, 140); break;
      case "throw": this.pop("spark", x, y, p.core, 1, 2.4, 220); this.pop("ring", x, y, p.main, 0.3, 1.8, 300); this.burst(x, y, [p.main, p.core], 24, 230); this.dust(x, FLOOR - 3, 14); this.shake(240, 0.014); break;
      case "escape": this.pop("ring", x, y, 0x80ffe0, 0.2, 1.4, 260); break;
      case "erupt": this.pop("ring", x, FLOOR, p.light, 0.3, 1.4, 260); this.burst(x, FLOOR - 6, [p.main, p.light], 24, 230, 520); this.dust(x, FLOOR - 4, 10, p.main); this.shake(140, 0.008); break;
      case "echo": this.pop("glow", x, y, p.main, 1.6, 0.4, 260); this.burst(x, y, [p.main, p.dark], 12, 100, 380); break;
      case "shield": this.pop("ring", x, y, p.light, 1.8, 0.8, 360); break;
      case "heal": for (let k = 0; k < 8; k++) this.pop("px", x + (Math.random() - 0.5) * 30, y - Math.random() * 30, p.main, 1.6, 0.4, 420 + k * 40); break;
      case "finish": this.scene.cameras.main.flash(140, 255, 255, 255); this.shake(200, 0.012); break;
      case "beat": { const k = e.n ? 2 : 1, v = sp[1 - i]; this.pop("spark", v.x, v.y - 46, p.core, 0.8 * k, 1.8 * k, 180, { angle: Math.random() * 90 }); this.pop("ring", v.x, v.y - 46, p.main, 0.2, 1.1 * k, 240); this.burst(v.x, v.y - 46, [p.core, p.main], 14 * k, 220); this.shake(110 * k, 0.008 * k); break; }
      default: return false;
    }
    return true;
  }
}

