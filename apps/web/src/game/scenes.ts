import Phaser from "phaser";
import { ACTS, FIGHTERS, MAX_ENERGY, ROUNDS_TO_WIN, SPECIAL_COST, STAGE_W, TICK_RATE, ULT_COST, VIEW_H, VIEW_W, hitbox, hurtboxes, shotBox, shotOf, type FightEvent, type FighterState, type FightState, type MoveId, type Shot } from "@p1/shared";
import { COLS, FRAME_H, FRAME_W, ORIGIN_X, ORIGIN_Y, FLAME, frameAt } from "@p1/sprites";
import { play, type Sound } from "../lib/audio.ts";
import { useSettings } from "../lib/settings.ts";
import { loadImage, loadoutPortrait, spritesFor, type SpriteSet } from "../lib/sprites.ts";
import type { Driver } from "./driver.ts";
import { input } from "./input.ts";
import { canvas, disc } from "./paint.ts";
import { FLOOR, stageArt, type StageArt } from "./stages.ts";
import { SHOTS, energyMix, paintShot, shotArt } from "./effects.ts";
import { VFXManager, trailTextures } from "./vfx.ts";

export interface Bag { driver: Driver; sets: SpriteSet[]; faces: (HTMLImageElement | null)[]; hud: boolean; onReady?: () => void }
const bag = (s: Phaser.Scene) => s.registry.get("bag") as Bag;
const col = (h: string) => parseInt(h.slice(1), 16);

/** Prepares every texture before the fight: sprites, stage layers, effects. */
export class BootScene extends Phaser.Scene {
  constructor() { super("boot"); }
  async create() {
    const b = bag(this), t = this.textures;
    [b.sets, b.faces] = await Promise.all([Promise.all(b.driver.loadouts.map(spritesFor)), Promise.all(b.driver.loadouts.map((l) => loadImage(loadoutPortrait(l, 36)))), document.fonts.load('8px "Press Start 2P"').catch(() => null)]);
    if (!this.sys.isActive()) return;
    b.sets.forEach((s, i) => { const x = t.addCanvas(`f${i}`, s.canvas)!; for (let k = 0; k < s.frames; k++) x.add(k, 0, (k % COLS) * FRAME_W, Math.floor(k / COLS) * FRAME_H, FRAME_W, FRAME_H); });
    b.faces.forEach((im, i) => im && t.addCanvas(`face${i}`, canvas(36, 36, (c) => { c.imageSmoothingEnabled = im.width > 36; c.drawImage(im, 0, 0, 36, 36); })));
    const art = stageArt(b.driver.stage, b.driver.time); art.layers.forEach((l, i) => t.addCanvas(`bg${i}`, l.canvas)); art.front?.forEach((l, i) => t.addCanvas(`fg${i}`, l.canvas)); this.registry.set("art", art);
    t.addCanvas("px", canvas(3, 3, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 3, 3); })); t.addCanvas("drop", canvas(1, 9, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 1, 9); }));
    t.addCanvas("glow", canvas(48, 48, (c) => { for (let r = 23; r > 0; r -= 3) disc(c, `rgba(255,255,255,${0.05 + ((23 - r) / 23) * 0.09})`, 24, 24, r); }));
    t.addCanvas("orb", canvas(33, 33, (c) => { disc(c, "rgba(255,255,255,.35)", 16, 16, 15); disc(c, "rgba(255,255,255,.75)", 16, 16, 12); disc(c, "#fff", 16, 16, 8); }));
    // Cut from the reference picture: a grey body the game tints with the fighter's energy, and the pale core.
    const flame = (core: boolean) => canvas(FLAME[0].length, FLAME.length, (c) => FLAME.forEach((row, y) => [...row].forEach((v, x) => { if (v === "0" || +v > 3 !== core) return; c.fillStyle = core ? (v === "5" ? "#fff" : "#ffd0e4") : ["#a8a8a8", "#e8e8e8", "#ffffff"][+v - 1]; c.fillRect(x, y, 1, 1); })));
    t.addCanvas("comet", flame(false)); t.addCanvas("cometCore", flame(true));
    t.addCanvas("spark", canvas(33, 33, (c) => { c.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2, l = i % 2 ? 9 : 16; for (let r = 0; r < l; r++) { const w = Math.max(1, Math.round((1 - r / l) * 4)); c.fillRect(Math.round(16 + Math.cos(a) * r - w / 2), Math.round(16 + Math.sin(a) * r - w / 2), w, w); } } }));
    t.addCanvas("ring", canvas(65, 65, (c) => { c.fillStyle = "#fff"; for (let i = 0; i < 260; i++) { const a = (i / 260) * 6.283; c.fillRect(Math.round(32 + Math.cos(a) * 30), Math.round(32 + Math.sin(a) * 30), 3, 3); } }));
    t.addCanvas("slash", canvas(80, 50, (c) => { c.fillStyle = "#fff"; for (let x = 0; x < 80; x++) { const k = x / 80, y = 44 - Math.sin(k * 2.2) * 38, w = Math.sin(k * 3.14) * 9; c.fillRect(x, Math.round(y), 1, Math.max(1, Math.round(w))); } }));
    for (const l of b.driver.loadouts) for (const q of FIGHTERS[l.archetype].shots) if (!t.exists(`shot-${q.shot.look}`) && SHOTS[q.shot.look]) t.addCanvas(`shot-${q.shot.look}`, shotArt(q.shot.look)!);
    trailTextures(t);
    t.addCanvas("shade", canvas(44, 9, (c) => disc(c, "rgba(8,2,20,.5)", 22, 4, 21, 4)));
    this.scene.start("fight");
    if (b.hud) this.scene.launch("hud");
    b.onReady?.();
  }
}

export class FightScene extends Phaser.Scene {
  private sp: Phaser.GameObjects.Sprite[] = []; private sh: Phaser.GameObjects.Image[] = []; private shots = new Map<number, Phaser.GameObjects.Container>();
  private vfx!: VFXManager; private box!: Phaser.GameObjects.Graphics; private aura: Phaser.GameObjects.Image[] = []; private bodies = new Map<number, Phaser.GameObjects.Sprite>(); private base = [0xffffff, 0xffffff]; private camX = (STAGE_W - VIEW_W) / 2; private trail = 0;
  constructor() { super("fight"); }
  create() {
    this.sp = []; this.sh = []; this.aura = []; this.shots.clear(); this.bodies.clear();
    const art = this.registry.get("art") as StageArt;
    art.layers.forEach((l, i) => this.add.image(0, 0, `bg${i}`).setOrigin(0).setScrollFactor(l.f, 1).setDepth(-50 + i * 10));
    art.front?.forEach((l, i) => this.add.image(0, 0, `fg${i}`).setOrigin(0).setScrollFactor(l.f, 1).setDepth(43 + i));
    art.animate(this);
    // Two identical fighters: the second one turns blue, so nobody loses track of who is who.
    const [one, two] = bag(this).driver.loadouts, twins = one.archetype === two.archetype && JSON.stringify(one.appearance) === JSON.stringify(two.appearance);
    for (let i = 0; i < 2; i++) { this.sh.push(this.add.image(0, FLOOR, "shade").setDepth(1)); this.aura.push(this.add.image(0, 0, "glow").setDepth(8).setBlendMode("ADD").setVisible(false)); this.base[i] = i && twins ? 0x98b0ff : art.light; this.sp.push(this.add.sprite(0, 0, `f${i}`, 0).setDepth(10).setTint(this.base[i])); }
    const d = bag(this).driver; this.vfx = new VFXManager(this, bag(this).sets, [this.energy(0), this.energy(1)], d.loadouts.map((l) => l.archetype));
    this.box = this.add.graphics().setDepth(60); this.cameras.main.setBounds(0, 0, STAGE_W, VIEW_H);
  }
  private energy(i: number) { return col(bag(this).driver.loadouts[i].appearance.energy); }
  private burst(x: number, y: number, tint: number[], n: number, speed = 150, life = 380) { this.vfx.burst(x, y, tint, n, speed, life); }
  private pop(key: string, x: number, y: number, tint: number, from: number, to: number, ms: number, o: { flip?: boolean; angle?: number } = {}) { return this.vfx.pop(key, x, y, tint, from, to, ms, o); }
  private shake(ms: number, k: number) { this.vfx.shake(ms, k); }

  update(_t: number, dt: number) {
    const { driver: d, sets, hud } = bag(this); d.advance(dt, () => input.read());
    const s = d.view(), truth = d.truth(); if (!s || !truth) return;
    for (const e of d.drain()) { if (hud) this.game.events.emit("fight-event", e); this.react(e, hud); }
    const want = Phaser.Math.Clamp((s.p[0].x + s.p[1].x) / 2 - VIEW_W / 2, 0, STAGE_W - VIEW_W); this.camX += (want - this.camX) * Math.min(1, dt / 90); this.cameras.main.setScroll(Math.round(this.camX), 0);
    this.trail++; this.vfx.begin();
    s.p.forEach((f, i) => {
      const sp = this.sp[i], x = Math.round(f.x + d.drift[i] + (s.stop > 0 && (f.act === "hit" || f.act === "chit" || f.act === "air") ? (this.trail % 4 < 2 ? 1 : -1) : 0)), y = Math.round(FLOOR - f.y);
      const [anim, at] = this.showing(s, i); sp.setFrame(frameAt(sets[i].layout, anim, at, f.kind)).setFlipX(f.face < 0).setOrigin((f.face < 0 ? FRAME_W - ORIGIN_X : ORIGIN_X) / FRAME_W, ORIGIN_Y / FRAME_H).setPosition(x, y).setDepth(f.act in FIGHTERS[f.kind].moves ? 12 : f.act === "down" || f.act === "ko" ? 9 : 10);
      const m = f.act in FIGHTERS[f.kind].moves ? FIGHTERS[f.kind].moves[f.act as MoveId] : null, gone = !!m?.cues?.some((q) => q.do === "blink" && f.f >= q.at - 9 && f.f < q.at); sp.setAlpha(gone ? 0 : f.inv > 0 && !m?.cues && this.trail % 6 < 3 ? 0.55 : 1);
      this.sh[i].setPosition(x, FLOOR + 1).setScale(Math.max(0.45, 1 - f.y / 160), 1).setAlpha(gone ? 0 : 1);
      this.power(f, i, x, y); this.vfx.fighter(s, i, sp, x, y);
    });
    this.vfx.cinematic(s, this.sp, this.base);
    const live = new Set<number>();
    for (const q of s.shots) {
      live.add(q.id); let o = this.shots.get(q.id); const def = shotOf(s, q), look = d.loadouts[q.owner].appearance;
      if (def.body) { this.double(s, q.id, q.owner, q.act, q.age, q.x, q.y, q.face, q.life); continue; }
      if (def.marker) { this.mark(q.owner, q.x, q.age >= (def.arm ?? 0), !!def.trap); continue; }
      if (!o) { o = this.add.container(0, 0); this.shots.set(q.id, o); }
      paintShot({ scene: this, o, q, def, tint: this.energy(q.owner), extra: energyMix[look.energyStyle], n: this.trail, near: Math.abs(q.x - s.p[q.owner].x) < 70, burst: (x, y, t, n, v, l) => this.burst(x, y, t, n, v, l) });
    }
    for (const [id, o] of this.shots) if (!live.has(id)) { o.destroy(); this.shots.delete(id); }
    for (const [id, o] of this.bodies) if (!live.has(id)) { o.destroy(); this.bodies.delete(id); }
    this.box.clear();
    if (hud && d.me === 0 && useSettings.getState().hitboxes && !("room" in d)) { const r = (b: { x: number; y: number; w: number; h: number }, c: number) => { this.box.lineStyle(1, c).fillStyle(c, 0.22).fillRect(b.x, FLOOR - b.y - b.h, b.w, b.h).strokeRect(b.x, FLOOR - b.y - b.h, b.w, b.h); }; for (const f of s.p) { hurtboxes(f).forEach((b) => r(b, 0x40ff80)); const h = hitbox(f); if (h) r(h, 0xff3040); } s.shots.forEach((q) => { const w = shotOf(s, q); if (q.age >= (w.arm ?? 0)) r(shotBox(q, w), 0xffb030); }); }
  }
  /** Which animation is on screen. A finishing scene borrows other animations; its victim reels or hangs. */
  private showing(s: FightState, i: number): [(typeof ACTS)[number], number] {
    const f = s.p[i];
    if (f.act === "fin") { let shown: (typeof ACTS)[number] = "idle", from = 0; for (const [at, name] of FIGHTERS[f.kind].ultimate.finish.play) if (f.f >= at) { shown = name as typeof shown; from = at; } return [shown, f.f - from]; }
    if (f.act === "held" && f.y < 6) return ["hit", 6];
    return [f.act, f.f];
  }
  /** A shadow or a mirage: the owner's own drawings, faded. */
  private double(s: FightState, id: number, owner: number, act: number, age: number, x: number, y: number, face: number, life: number) {
    const sets = bag(this).sets, f = s.p[owner]; let o = this.bodies.get(id);
    if (!o) { o = this.add.sprite(0, 0, `f${owner}`, 0).setDepth(9.6); this.bodies.set(id, o); }
    const busy = act > 0 && age >= 0, anim = busy ? ACTS[act] : "idle", p = this.vfx.pal(owner);
    o.setFrame(frameAt(sets[owner].layout, anim, busy ? age : this.trail, f.kind)).setFlipX(face < 0).setOrigin((face < 0 ? FRAME_W - ORIGIN_X : ORIGIN_X) / FRAME_W, ORIGIN_Y / FRAME_H).setPosition(Math.round(x), FLOOR - y)
      .setTintFill(busy ? p.main : p.dark).setAlpha((busy ? 0.78 : 0.45 + Math.sin(this.trail * 0.12) * 0.12) * Math.min(1, life / 20));
  }
  /** A mark buried in the floor: easy to miss for a trap, so it has to be remembered. */
  private mark(owner: number, x: number, armed: boolean, trap: boolean) {
    const g = this.vfx.front, p = this.vfx.pal(owner), pulse = Math.sin(this.trail * 0.14);
    g.lineStyle(1, p.light, armed ? (trap ? 0.45 + pulse * 0.25 : 0.8) : 0.9).strokeEllipse(x, FLOOR + 1, armed ? 30 : 40, 7);
    g.fillStyle(p.main, armed ? 0.55 : 0.9).fillTriangle(x - 4, FLOOR + 1, x, FLOOR - 5 - (armed ? 0 : 3), x + 4, FLOOR + 1);
  }
  /** Energy around a fighter while a special or an ultimate charges or runs. */
  private power(f: FighterState, i: number, x: number, y: number) {
    const a = this.aura[i], big = f.act === "ult", m = f.act === "sp" || big ? FIGHTERS[f.kind].moves[f.act as "sp"] : null, on = !!m && f.f < m.startup + Math.max(6, m.active); a.setVisible(on); if (!m || !on) return;
    const c = this.energy(i), t = Math.min(1, f.f / m.startup), style = bag(this).driver.loadouts[i].appearance.energyStyle, extra = energyMix[style], pose = FIGHTERS[f.kind][big ? "ultimate" : "special"].pose, k = big ? 1.6 : 1; a.setTint(c).setPosition(x, y - 46).setScale((1.4 + t * 1.3) * k).setAlpha(0.35 + t * 0.5);
    if (this.trail % 2 === 0) { const r = (40 * (1 - t) + 14) * k, g = Math.random() * 6.283; this.burst(x + Math.cos(g) * r + (pose === "cast" ? -f.face * 6 : 0), y - 46 + Math.sin(g) * r, [c, extra], big ? 5 : 3, 40 * k, 380); }
    if (big && this.trail % 9 === 0) this.pop("ring", x, y - 46, c, 1.5, 0.2, 300);
    if (pose === "cast" && f.f > 5 && f.f < m.startup) this.pop("orb", x - f.face * 13, y - 48, c, (0.15 + t * 0.55) * k, 0.1, 70);
    if (pose === "raise" && f.f > 5 && f.f < m.startup) this.pop("orb", x + f.face * 6, y - 104, c, (0.15 + t * 0.45) * k, 0.1, 70);
    if (pose === "rise" && f.y > 0) this.burst(x + f.face * 10, y - 40, [c, extra, 0xffffff], 5, 90, 420);
    if (pose === "lunge" && f.f >= m.startup) { this.burst(x - f.face * 20, y - 40, [c, 0xffffff], 5, 60, 300); this.pop("slash", x + f.face * 14, y - 44, c, 0.9, 1.1, 90, { flip: f.face < 0 }); }
    if (pose === "guard" && f.f < m.startup) this.pop("ring", x + f.face * 12, y - 50, c, 0.75, 0.6, 60)?.setAlpha(0.5);
    if (style === "volt" && this.trail % 3 === 0) this.pop("spark", x + (Math.random() - 0.5) * 50, y - 46 + (Math.random() - 0.5) * 60, c, 0.5, 0.2, 90, { angle: Math.random() * 360 });
  }
  private react(e: FightEvent, loud: boolean) {
    const x = e.x, y = FLOOR - e.y, c = e.p >= 0 ? this.energy(e.p) : 0xffffff, face = this.sp[Math.max(0, e.p)]?.flipX;
    if (loud) play(e.type as Sound, e.p >= 0 ? this.vfx.fxOf(e.p).voice : undefined, e.n);
    if (this.vfx.event(e, this.sp)) return;
    switch (e.type) {
      case "hit": this.pop("spark", x, y, 0xffe080, 0.5, 1, 130, { angle: Math.random() * 90 }); this.burst(x, y, [0xffffff, 0xffd060], 7, 130); break;
      case "heavy": this.pop("spark", x, y, 0xffb040, 0.8, 1.7, 180, { angle: Math.random() * 90 }); this.pop("ring", x, y, 0xffffff, 0.1, 0.6, 200); this.burst(x, y, [0xffffff, 0xffa030, 0xff5030], 15, 210); this.shake(90, 0.006); break;
      case "counter": this.pop("spark", x, y, 0xff4060, 1, 2.2, 230); this.pop("ring", x, y, 0xff4060, 0.2, 1, 260); this.burst(x, y, [0xffffff, 0xff4060], 20, 240); this.shake(130, 0.009); break;
      case "block": this.pop("ring", x, y, 0x60b0ff, 0.12, 0.42, 150); this.burst(x, y, [0x80c8ff, 0xffffff], 6, 90); break;
      case "just": this.pop("ring", x, y, 0x80ffe0, 0.15, 0.9, 260); this.pop("spark", x, y, 0xffffff, 0.6, 1.3, 180); break;
      case "explode": this.pop("glow", x, y, c, 1, 4.6, 380); this.pop("ring", x, y, 0xffffff, 0.2, 1.7, 340); this.pop("spark", x, y, 0xffffff, 1, 3, 240); this.burst(x, y, [c, 0xff40c0, 0xffffff, 0xffc040], 40, 290, 620); this.shake(230, 0.014); break;
      case "ult": this.pop("trail-" + this.vfx.fxOf(e.p).trail, x, y, c, 1, 4, 500); this.cameras.main.flash(120, 255, 255, 255); this.pop("ring", x, y, c, 0.3, 3.2, 480); this.pop("glow", x, y, c, 2, 6, 460); this.burst(x, y, [c, 0xffffff], 40, 280, 620); break;
      case "dash": this.pop("ring", x, y, c, 0.2, 1.4, 260); this.burst(x, y, [c, 0xffffff], 18, 200); break;
      case "parry": this.pop("ring", x, y, c, 0.2, 1.8, 320); this.pop("spark", x, y, 0xffffff, 0.8, 2.2, 240); this.burst(x, y, [c, 0xffffff], 24, 220); this.shake(120, 0.008); break;
      case "clash": this.pop("ring", x, y, 0xffffff, 0.2, 2.1, 400); this.burst(x, y, [0xffffff, 0xff60a0], 34, 270, 520); this.shake(180, 0.01); break;
      case "shoot": this.pop("ring", x, y, c, 0.1, 0.9, 240); this.burst(x, y, [c, 0xffffff], 16, 190); this.shake(80, 0.005); break;
      case "vanish": case "appear": this.pop("glow", x, y, c, 2.2, 0.4, 260); this.burst(x, y, [c, 0x281848, 0xffffff], 22, 150, 460); if (e.type === "appear") this.time.delayedCall(120, () => { const f = this.sp[e.p]; this.pop("slash", f.x + (f.flipX ? -36 : 36), f.y - 50, c, 1, 1.25, 260, { flip: f.flipX }); }); break;
      case "quake": this.pop("ring", x, FLOOR, 0xffe0a0, 0.2, 1.9, 340)?.setScale(0.2, 0.1); this.burst(x, FLOOR - 4, [c, 0xa08878, 0xffe0a0], 34, 260, 560); this.shake(300, 0.017); break;
      case "rise": this.pop("glow", x, y, c, 1, 3.4, 360); this.burst(x, FLOOR - 6, [c, 0xffe060, 0xffffff], 26, 200, 520); this.shake(110, 0.006); break;
      case "swing": if (e.n > 1 && e.p >= 0) this.pop("slash", x + (face ? -34 : 34), y + 4, 0xffffff, 0.45, 0.7, 110, { flip: face })?.setAlpha(0.35); break;
      case "jump": case "land": case "down": this.vfx.dust(x, FLOOR, e.type === "down" ? 14 : 5); if (e.type === "down") this.shake(80, 0.005); break;
      case "ko": this.cameras.main.flash(170, 255, 255, 255); this.shake(420, 0.018); this.pop("ring", x, y, 0xffffff, 0.3, 3, 520); this.burst(x, y, [0xffffff, 0xff3050, 0xffc040], 54, 330, 820); break;
    }
  }
}

const FONT = '"Press Start 2P"';
export class HudScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics; private clock!: Phaser.GameObjects.Text; private big!: Phaser.GameObjects.Text; private sub!: Phaser.GameObjects.Text; private combo: Phaser.GameObjects.Text[] = []; private spc: Phaser.GameObjects.Text[] = []; private meter: Phaser.GameObjects.Text[] = []; private lag = [1, 1]; private n = 0;
  constructor() { super("hud"); }
  private text(x: number, y: number, size: number, c: string, ox = 0) { return this.add.text(x, y, "", { fontFamily: FONT, fontSize: `${size}px`, color: c, stroke: "#14081c", strokeThickness: size > 10 ? 6 : 3 }).setOrigin(ox, 0); }
  private score: Phaser.GameObjects.Text[] = [];
  create() {
    const { driver: d } = bag(this); this.combo = []; this.spc = []; this.meter = []; this.score = []; this.lag = [1, 1]; this.g = this.add.graphics();
    const edge = (t: Phaser.GameObjects.Text, c: string, w = 3) => t.setStroke(c, w).setDepth(4);
    edge(this.text(VIEW_W / 2 + 1, 10, 16, "#ffffff", 0.5), "#1c2c8c", 4).setText("KO"); this.clock = edge(this.text(VIEW_W / 2, 32, 16, "#ffd020", 0.5), "#c01c18", 4);
    this.big = this.text(VIEW_W / 2, 92, 32, "#ffd838", 0.5).setVisible(false).setDepth(6); this.sub = this.text(VIEW_W / 2, 134, 8, "#ffffff", 0.5).setVisible(false).setDepth(6);
    for (let i = 0; i < 2; i++) {
      const L = i === 0, at = (n: number) => (L ? n : VIEW_W - n), ox = L ? 0 : 1; if (this.textures.exists(`face${i}`)) this.add.image(at(9), 20, `face${i}`).setOrigin(ox, 0).setFlipX(!L).setDepth(2);
      edge(this.text(at(12), 5, 8, "#ff4838", ox), "#ffffff").setText(`${i + 1}P`); this.score.push(edge(this.text(at(52), 5, 8, "#ffffff", ox), "#1c2c8c"));
      edge(this.text(at(52), 35, 8, "#ffffff", ox), "#1c2c8c").setText(d.loadouts[i].name); if (d.names[i] !== d.loadouts[i].name) edge(this.text(at(52), 46, 8, d.me === i ? "#ffd020" : "#c8b8e8", ox), "#30104c").setText(d.names[i]);
      edge(this.text(at(8), 253, 8, "#ffc020", ox), "#a01c18").setText("POWER"); this.combo.push(edge(this.text(at(12), 82, 8, "#ffd020", ox), "#c01c18")); this.meter.push(edge(this.text(at(L ? 164 : 164), 58, 8, "#ffffff", ox), "#1c0c30")); this.spc.push(edge(this.text(at(8), 240, 8, "#ffffff", ox), "#8c1068"));
    }
    const h = (e: FightEvent) => this.onEvent(e); this.game.events.on("fight-event", h); this.events.once("shutdown", () => this.game.events.off("fight-event", h));
  }
  private banner(t: string, sub = "", ms = 900, c = "#fff4d0") { this.tweens.killTweensOf([this.big, this.sub]); this.big.setFontSize(t.length > 13 ? 16 : t.length > 10 ? 24 : 32).setText(t).setColor(c).setVisible(true).setAlpha(1).setScale(2.2); this.sub.setText(sub).setVisible(!!sub).setAlpha(1); this.tweens.add({ targets: this.big, scale: 1, duration: 170, ease: "Back.out" }); this.tweens.add({ targets: [this.big, this.sub], alpha: 0, delay: ms, duration: 220 }); }
  private onEvent(e: FightEvent) {
    const { driver: d } = bag(this);
    if (e.type === "round") this.banner(e.n >= 3 ? "FINAL ROUND" : `ROUND ${e.n}`, "", 900); if (e.type === "fight") this.banner("FIGHT!", "", 560, "#ff4058"); if (e.type === "ko") this.banner("K.O.", "", 1100, "#ff3828"); if (e.type === "timeup") this.banner("TIME UP", "", 1000);
    if (e.type === "roundEnd") { const t = d.truth(); this.banner(e.p < 0 ? "DRAW" : `${d.loadouts[e.p].name}`, e.p < 0 ? "" : t && t.p[e.p].hp >= FIGHTERS[t.p[e.p].kind].hp ? "PERFECT VICTORY" : "WINS THE ROUND", 1500, "#ffe060"); if (e.p >= 0) this.big.setScale(1); }
    if (["hit", "heavy", "counter"].includes(e.type) && (e.n > 1 || e.type === "counter")) this.note(e.p, e.type === "counter" && e.n < 2 ? "COUNTER!" : `${e.n} HIT COMBO`); if (e.type === "just") this.note(1 - e.p, "JUST GUARD!"); if (e.type === "parry") this.note(e.p, "COUNTER!"); if (e.type === "burst") this.note(e.p, FIGHTERS[d.loadouts[e.p].archetype].mechanic.burst!.name); if (e.type === "freeze") this.note(1 - e.p, "FROZEN!"); if (e.type === "escape") this.note(e.p, "BREAK!"); if (e.type === "jam") this.note(1 - e.p, "SYSTEM LOCK"); if (e.type === "grab") this.note(e.p, "GRABBED!"); if (e.type === "ult") this.banner(FIGHTERS[d.loadouts[e.p].archetype].ultimate.name, d.loadouts[e.p].name, 620, d.loadouts[e.p].appearance.energy); if (e.type === "dizzy") this.note(1 - e.p, "STUNNED!");
  }
  /** The fighter's own resource under the health bar: a bar, charges, a stance or marks. */
  private mechanic(g: Phaser.GameObjects.Graphics, f: FighterState, i: number) {
    const L = i === 0, m = FIGHTERS[f.kind].mechanic, W = 104, x = L ? 54 : VIEW_W - 54 - W, y = 60, c = parseInt(FIGHTERS[f.kind].effects.palette[2].slice(1), 16), hot = !!f.st && !!m.burst;
    let label = m.burst && hot ? m.burst.name : m.name;
    g.fillStyle(0x100818).fillRect(x - 2, y - 2, W + 4, 8).fillStyle(0x241834).fillRect(x, y, W, 4);
    if (m.stances) { const s = m.stances[f.st]; label = `${s.name} STANCE`; m.stances.forEach((q, n) => g.fillStyle(parseInt(q.color.slice(1), 16), n === f.st ? 1 : 0.25).fillRect(L ? x + n * 35 : x + W - 34 - n * 35, y, 34, 4)); }
    else if (m.pips && m.show !== "chill") { const have = m.show === "pips" ? Math.floor(f.res / 20 + 0.01) : Math.round((f.res * m.pips) / 100), w = Math.floor(W / m.pips); for (let n = 0; n < m.pips; n++) g.fillStyle(n < have ? c : 0x403058).fillRect(L ? x + n * w : x + W - (n + 1) * w, y, w - 2, 4); }
    else if (m.show === "chill") { for (let n = 0; n < 5; n++) g.fillStyle(n < f.res / 20 ? 0x90e0ff : 0x403058).fillRect(L ? x + n * 21 : x + W - (n + 1) * 21, y, 19, 4); }
    else { const w = Math.round((W * f.res) / 100); g.fillStyle(hot && this.n % 10 < 5 ? 0xffffff : c).fillRect(L ? x : x + W - w, y, w, 4); for (let n = 1; n < 5; n++) g.fillStyle(0x100818).fillRect(x + (W * n) / 5, y, 1, 4); }
    this.meter[i].setPosition(L ? x : x + W, 66).setOrigin(L ? 0 : 1, 0).setText(label).setColor(FIGHTERS[f.kind].effects.palette[2]);
  }
  private note(i: number, t: string) { const o = this.combo[i]; this.tweens.killTweensOf(o); o.setText(t).setAlpha(1).setScale(1.5); this.tweens.add({ targets: o, scale: 1, duration: 110 }); this.tweens.add({ targets: o, alpha: 0, delay: 1000, duration: 250 }); }
  update() {
    const { driver: d } = bag(this), s = d.truth(); if (!s) return; this.n++; const g = this.g.clear(), W = 154, frame = (x: number, y: number, w: number, h: number, c = 0xffffff) => g.fillStyle(0x100818).fillRect(x - 3, y - 2, w + 6, h + 4).fillRect(x - 2, y - 3, w + 4, h + 6).fillStyle(c).fillRect(x - 2, y - 1, w + 4, h + 2).fillRect(x - 1, y - 2, w + 2, h + 4).fillStyle(0x1c1024).fillRect(x, y, w, h);
    this.clock.setText(String(Math.ceil(Math.max(0, s.clock) / TICK_RATE)).padStart(2, "0")).setColor(s.clock < 600 && this.n % 30 < 15 ? "#ffffff" : "#ffd020");
    g.fillStyle(0x100818).fillRect(VIEW_W / 2 - 24, 5, 48, 25).fillStyle(0xf0e8f0).fillRect(VIEW_W / 2 - 23, 6, 46, 23).fillStyle(0xc82028).fillRect(VIEW_W / 2 - 22, 7, 44, 21).fillStyle(0x24246c).fillRect(VIEW_W / 2 - 20, 9, 40, 17);
    s.p.forEach((f, i) => {
      const L = i === 0, max = FIGHTERS[f.kind].hp, r = f.hp / max, o = s.p[1 - i]; this.lag[i] = f.act === "hit" || f.act === "air" || f.act === "chit" ? this.lag[i] : Math.max(r, this.lag[i] - 0.008); if (r > this.lag[i]) this.lag[i] = r;
      const x = L ? 54 : VIEW_W - 54 - W, bar = (k: number, c: number, y: number, h: number) => { const w = Math.round(W * k); if (w > 0) g.fillStyle(c).fillRect(L ? x + W - w : x, y, w, h); };
      frame(L ? 9 : VIEW_W - 45, 20, 36, 36, d.me === i ? 0xffffff : 0xc8c0d8); g.fillStyle(0x6c5868).fillRect(L ? 9 : VIEW_W - 45, 20, 36, 36);
      frame(x, 19, W, 10); g.fillStyle(0x4c1024).fillRect(x, 19, W, 10); bar(this.lag[i], 0xd82420, 19, 10); const hot = r <= 0.25 && this.n % 16 < 8; bar(r, hot ? 0xff7030 : 0xf8c800, 19, 10); bar(r, hot ? 0xffb060 : 0xffe820, 20, 6); bar(r, 0xfff8a0, 20, 1);
      this.score[i].setText(d.me === 0 && !L && !("room" in d) ? (this.n % 60 < 36 ? "INSERT COIN" : "") : String(Math.round(f.wins * 10000 + Math.max(0, FIGHTERS[o.kind].hp - o.hp) * 100)).padStart(8, "0")).setColor(d.me === 0 && !L && !("room" in d) ? "#ffc020" : "#ffffff");
      for (let k = 0; k < ROUNDS_TO_WIN; k++) { const rx = L ? x + W - 8 - k * 12 : x + 1 + k * 12; g.fillStyle(0x100818).fillRect(rx - 1, 34, 9, 9).fillStyle(f.wins > k ? 0xff3828 : 0x3c2c58).fillRect(rx, 35, 7, 7); if (f.wins > k) g.fillStyle(0xffd8a0).fillRect(rx + 1, 36, 3, 2); }
      const EW = 104, ex = L ? 54 : VIEW_W - 54 - EW, full = f.en >= SPECIAL_COST, w = Math.round((EW * f.en) / MAX_ENERGY); frame(ex, 254, EW, 6); g.fillStyle(full && this.n % 20 < 10 ? 0xffffff : full ? 0xf83cb8 : 0xf8b800).fillRect(L ? ex : ex + EW - w, 254, w, 6).fillStyle(0xffffff, 0.5).fillRect(L ? ex : ex + EW - w, 255, w, 1).fillStyle(0x100818).fillRect(ex + EW / 2, 254, 1, 6);
      this.mechanic(g, f, i);
      if (d.me === i || (d.me < 0 && i === 0)) FIGHTERS[f.kind].techniques.forEach((tq, n) => { const rx = L ? 164 + n * 9 : VIEW_W - 171 - n * 9, left = f[`c${(n + 1) as 1}`], ready = left <= 0; g.fillStyle(0x100818).fillRect(rx - 1, 254, 9, 8).fillStyle(ready ? 0x60f0c0 : 0x3c2c58).fillRect(rx, 255, 7, 6); if (!ready) g.fillStyle(0xc0b0e0).fillRect(rx, 261 - Math.round(6 * (1 - left / tq.cd)), 7, Math.round(6 * (1 - left / tq.cd))); });
      this.spc[i].setText(f.en >= ULT_COST ? FIGHTERS[f.kind].ultimate.name : full ? FIGHTERS[f.kind].special.name : "").setColor(this.n % 24 < 12 ? "#ffffff" : "#ff9cdc");
    });
  }
}
export function createGame(parent: HTMLElement, driver: Driver, hud: boolean, onReady?: () => void) {
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: VIEW_W, height: VIEW_H, pixelArt: true, roundPixels: true, backgroundColor: "#0b0714", banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: hud ? Phaser.Scale.FIT : Phaser.Scale.ENVELOP, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [BootScene, FightScene, HudScene], callbacks: { preBoot: (g) => g.registry.set("bag", { driver, sets: [], faces: [], hud, onReady } satisfies Bag) } });
  return game;
}
