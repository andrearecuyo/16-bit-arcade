import Phaser from "phaser";
import { FIGHTERS, MAX_ENERGY, ROUNDS_TO_WIN, SPECIAL_COST, STAGE_W, TICK_RATE, VIEW_H, VIEW_W, hitbox, hurtboxes, shotBox, type FightEvent, type FighterState } from "@p1/shared";
import { COLS, FRAME_H, FRAME_W, ORIGIN_X, ORIGIN_Y, FLAME, frameAt } from "@p1/sprites";
import { play, type Sound } from "../lib/audio.ts";
import { useSettings } from "../lib/settings.ts";
import { loadImage, loadoutPortrait, spritesFor, type SpriteSet } from "../lib/sprites.ts";
import type { Driver } from "./driver.ts";
import { input } from "./input.ts";
import { canvas, disc } from "./paint.ts";
import { FLOOR, STAGE_ART } from "./stages.ts";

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
    const art = STAGE_ART[b.driver.stage](); art.layers.forEach((l, i) => t.addCanvas(`bg${i}`, l.canvas)); this.registry.set("art", art);
    t.addCanvas("px", canvas(3, 3, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 3, 3); })); t.addCanvas("drop", canvas(1, 9, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 1, 9); }));
    t.addCanvas("glow", canvas(48, 48, (c) => { for (let r = 23; r > 0; r -= 3) disc(c, `rgba(255,255,255,${0.05 + ((23 - r) / 23) * 0.09})`, 24, 24, r); }));
    t.addCanvas("orb", canvas(33, 33, (c) => { disc(c, "rgba(255,255,255,.35)", 16, 16, 15); disc(c, "rgba(255,255,255,.75)", 16, 16, 12); disc(c, "#fff", 16, 16, 8); }));
    // Cut from the reference picture: a grey body the game tints with the fighter's energy, and the pale core.
    const flame = (core: boolean) => canvas(FLAME[0].length, FLAME.length, (c) => FLAME.forEach((row, y) => [...row].forEach((v, x) => { if (v === "0" || +v > 3 !== core) return; c.fillStyle = core ? (v === "5" ? "#fff" : "#ffd0e4") : ["#a8a8a8", "#e8e8e8", "#ffffff"][+v - 1]; c.fillRect(x, y, 1, 1); })));
    t.addCanvas("comet", flame(false)); t.addCanvas("cometCore", flame(true));
    t.addCanvas("spark", canvas(33, 33, (c) => { c.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2, l = i % 2 ? 9 : 16; for (let r = 0; r < l; r++) { const w = Math.max(1, Math.round((1 - r / l) * 4)); c.fillRect(Math.round(16 + Math.cos(a) * r - w / 2), Math.round(16 + Math.sin(a) * r - w / 2), w, w); } } }));
    t.addCanvas("ring", canvas(65, 65, (c) => { c.fillStyle = "#fff"; for (let i = 0; i < 260; i++) { const a = (i / 260) * 6.283; c.fillRect(Math.round(32 + Math.cos(a) * 30), Math.round(32 + Math.sin(a) * 30), 3, 3); } }));
    t.addCanvas("slash", canvas(80, 50, (c) => { c.fillStyle = "#fff"; for (let x = 0; x < 80; x++) { const k = x / 80, y = 44 - Math.sin(k * 2.2) * 38, w = Math.sin(k * 3.14) * 9; c.fillRect(x, Math.round(y), 1, Math.max(1, Math.round(w))); } }));
    t.addCanvas("shade", canvas(44, 9, (c) => disc(c, "rgba(8,2,20,.5)", 22, 4, 21, 4)));
    this.scene.start("fight");
    if (b.hud) this.scene.launch("hud");
    b.onReady?.();
  }
}

export class FightScene extends Phaser.Scene {
  private sp: Phaser.GameObjects.Sprite[] = []; private sh: Phaser.GameObjects.Image[] = []; private shots = new Map<number, Phaser.GameObjects.Container>();
  private fx!: Phaser.GameObjects.Particles.ParticleEmitter; private box!: Phaser.GameObjects.Graphics; private aura: Phaser.GameObjects.Image[] = []; private camX = (STAGE_W - VIEW_W) / 2; private trail = 0;
  constructor() { super("fight"); }
  create() {
    this.sp = []; this.sh = []; this.aura = []; this.shots.clear();
    const art = this.registry.get("art") as ReturnType<(typeof STAGE_ART)["neon"]>;
    art.layers.forEach((l, i) => this.add.image(0, 0, `bg${i}`).setOrigin(0).setScrollFactor(l.f, 1).setDepth(-50 + i * 10 - (i === art.layers.length - 1 ? 0 : 0)));
    art.animate(this);
    for (let i = 0; i < 2; i++) { this.sh.push(this.add.image(0, FLOOR, "shade").setDepth(1)); this.aura.push(this.add.image(0, 0, "glow").setDepth(8).setBlendMode("ADD").setVisible(false)); this.sp.push(this.add.sprite(0, 0, `f${i}`, 0).setDepth(10).setTint(art.light)); }
    this.fx = this.add.particles(0, 0, "px", { emitting: false, lifespan: { min: 180, max: 460 }, speed: { min: 50, max: 190 }, scale: { start: 1.5, end: 0 }, blendMode: "ADD" }).setDepth(30);
    this.box = this.add.graphics().setDepth(60); this.cameras.main.setBounds(0, 0, STAGE_W, VIEW_H);
  }
  private energy(i: number) { return col(bag(this).driver.loadouts[i].appearance.energy); }
  private burst(x: number, y: number, tint: number[], n: number, speed = 150, life = 380) { this.fx.setParticleTint?.(tint[0]); this.fx.ops.tint.loadConfig({ tint }); this.fx.updateConfig({ tint, speed: { min: speed * 0.25, max: speed }, lifespan: { min: life * 0.4, max: life }, scale: { start: 1.5, end: 0 }, blendMode: "ADD" }); this.fx.emitParticleAt(x, y, n); }
  private pop(key: string, x: number, y: number, tint: number, from: number, to: number, ms: number, o: { flip?: boolean; angle?: number } = {}) { const im = this.add.image(x, y, key).setTint(tint).setScale(from).setDepth(31).setBlendMode("ADD").setFlipX(!!o.flip).setAngle(o.angle ?? 0); this.tweens.add({ targets: im, scale: to, alpha: 0, duration: ms, ease: "Quad.out", onComplete: () => im.destroy() }); return im; }
  private shake(ms: number, k: number) { if (useSettings.getState().shake) this.cameras.main.shake(ms, k); }

  update(_t: number, dt: number) {
    const { driver: d, sets, hud } = bag(this); d.advance(dt, () => input.read());
    const s = d.view(), truth = d.truth(); if (!s || !truth) return;
    for (const e of d.drain()) { if (hud) this.game.events.emit("fight-event", e); this.react(e, hud); }
    const want = Phaser.Math.Clamp((s.p[0].x + s.p[1].x) / 2 - VIEW_W / 2, 0, STAGE_W - VIEW_W); this.camX += (want - this.camX) * Math.min(1, dt / 90); this.cameras.main.setScroll(Math.round(this.camX), 0);
    this.trail++;
    s.p.forEach((f, i) => {
      const sp = this.sp[i], x = Math.round(f.x + d.drift[i] + (s.stop > 0 && (f.act === "hit" || f.act === "chit" || f.act === "air") ? (this.trail % 4 < 2 ? 1 : -1) : 0)), y = Math.round(FLOOR - f.y);
      sp.setFrame(frameAt(sets[i].layout, f.act, f.f, f.kind)).setFlipX(f.face < 0).setOrigin((f.face < 0 ? FRAME_W - ORIGIN_X : ORIGIN_X) / FRAME_W, ORIGIN_Y / FRAME_H).setPosition(x, y).setDepth(f.act in FIGHTERS[f.kind].moves ? 12 : f.act === "down" || f.act === "ko" ? 9 : 10);
      const gone = f.kind === "shadow" && f.act === "sp" && f.f >= 5 && f.f < 15; sp.setAlpha(gone ? 0 : f.inv > 0 && f.act !== "sp" && this.trail % 6 < 3 ? 0.55 : 1);
      this.sh[i].setPosition(x, FLOOR + 1).setScale(Math.max(0.45, 1 - f.y / 160), 1).setAlpha(gone ? 0 : 1);
      this.power(f, i, x, y);
    });
    const live = new Set<number>();
    for (const q of s.shots) {
      live.add(q.id); let o = this.shots.get(q.id); const c = this.energy(q.owner);
      if (!o) { o = q.kind === 0 ? this.add.container(0, 0, [this.add.image(0, 0, "glow").setTint(c).setBlendMode("ADD").setScale(1.5), this.add.image(0, 0, "comet").setTint(c).setFlipX(q.vx < 0).setOrigin(q.vx < 0 ? 0.36 : 0.64, 0.5), this.add.image(0, 0, "cometCore").setTint(0xfff0f0).setFlipX(q.vx < 0).setOrigin(q.vx < 0 ? 0.36 : 0.64, 0.5)]) : this.add.container(0, 0, [this.add.image(0, -14, "glow").setTint(c).setBlendMode("ADD").setScale(1, 1.2)]); o.setDepth(20); this.shots.set(q.id, o); }
      o.setPosition(Math.round(q.x), Math.round(FLOOR - (q.kind === 0 ? q.y : 0)));
      if (q.kind === 0) { const flip = this.trail % 8 < 4 ? 1 : -1, pulse = 1 + Math.sin(this.trail * 0.7) * 0.05; for (const k of [1, 2]) (o.list[k] as Phaser.GameObjects.Image).setScale(pulse, flip * pulse); o.setDepth(Math.abs(q.x - s.p[q.owner].x) < 70 ? 11 : 20); if (this.trail % 2 === 0) this.burst(q.x - Math.sign(q.vx) * 12, FLOOR - q.y, [c, 0xff40c0, 0xffffff], 2, 46, 340); }
      else if (this.trail % 2 === 0) { this.burst(q.x, FLOOR - 2, [c, 0xffe0a0, 0x9c8070], 5, 130, 320); }
    }
    for (const [id, o] of this.shots) if (!live.has(id)) { o.destroy(); this.shots.delete(id); }
    this.box.clear();
    if (hud && d.me === 0 && useSettings.getState().hitboxes && !("room" in d)) { const r = (b: { x: number; y: number; w: number; h: number }, c: number) => { this.box.lineStyle(1, c).fillStyle(c, 0.22).fillRect(b.x, FLOOR - b.y - b.h, b.w, b.h).strokeRect(b.x, FLOOR - b.y - b.h, b.w, b.h); }; for (const f of s.p) { hurtboxes(f).forEach((b) => r(b, 0x40ff80)); const h = hitbox(f); if (h) r(h, 0xff3040); } s.shots.forEach((q) => r(shotBox(q), 0xffb030)); }
  }
  /** Energy around a fighter while a special charges or runs. */
  private power(f: FighterState, i: number, x: number, y: number) {
    const a = this.aura[i], on = f.act === "sp" && f.f < FIGHTERS[f.kind].moves.sp.startup + 6; a.setVisible(on); if (!on) return;
    const c = this.energy(i), t = Math.min(1, f.f / 18), style = bag(this).driver.loadouts[i].appearance.energyStyle; a.setTint(c).setPosition(x, y - 46).setScale(1.4 + t * 1.3).setAlpha(0.35 + t * 0.5);
    const extra = { nova: 0xff40c0, void: 0x4020a0, quake: 0xffe0a0, flame: 0xffd040, volt: 0xffffff }[style];
    if (this.trail % 2 === 0) { const r = 40 * (1 - t) + 14, g = Math.random() * 6.283; this.fx.updateConfig({ tint: [c, extra], speed: { min: 8, max: 40 }, lifespan: { min: 160, max: 380 }, scale: { start: 1.3, end: 0 }, blendMode: "ADD" }); this.fx.emitParticleAt(x + Math.cos(g) * r + (f.kind === "player1" ? -f.face * 6 : 0), y - 46 + Math.sin(g) * r, 3); }
    if (f.kind === "player1" && f.f > 5 && f.f < FIGHTERS.player1.moves.sp.startup) this.pop("orb", x - f.face * 13, y - 48, c, 0.15 + t * 0.55, 0.1, 70);
    if (f.kind === "phoenix" && f.f >= 6) this.burst(x + f.face * 10, y - 40, [c, extra, 0xffffff], 4, 90, 420);
    if (style === "volt" && this.trail % 3 === 0) this.pop("spark", x + (Math.random() - 0.5) * 50, y - 46 + (Math.random() - 0.5) * 60, c, 0.5, 0.2, 90, { angle: Math.random() * 360 });
  }
  private react(e: FightEvent, loud: boolean) {
    const x = e.x, y = FLOOR - e.y, c = e.p >= 0 ? this.energy(e.p) : 0xffffff, face = this.sp[Math.max(0, e.p)]?.flipX;
    if (loud) play(e.type as Sound);
    switch (e.type) {
      case "hit": this.pop("spark", x, y, 0xffe080, 0.5, 1, 130, { angle: Math.random() * 90 }); this.burst(x, y, [0xffffff, 0xffd060], 7, 130); break;
      case "heavy": this.pop("spark", x, y, 0xffb040, 0.8, 1.7, 180, { angle: Math.random() * 90 }); this.pop("ring", x, y, 0xffffff, 0.1, 0.6, 200); this.burst(x, y, [0xffffff, 0xffa030, 0xff5030], 15, 210); this.shake(90, 0.006); break;
      case "counter": this.pop("spark", x, y, 0xff4060, 1, 2.2, 230); this.pop("ring", x, y, 0xff4060, 0.2, 1, 260); this.burst(x, y, [0xffffff, 0xff4060], 20, 240); this.shake(130, 0.009); break;
      case "block": this.pop("ring", x, y, 0x60b0ff, 0.12, 0.42, 150); this.burst(x, y, [0x80c8ff, 0xffffff], 6, 90); break;
      case "just": this.pop("ring", x, y, 0x80ffe0, 0.15, 0.9, 260); this.pop("spark", x, y, 0xffffff, 0.6, 1.3, 180); break;
      case "explode": this.pop("glow", x, y, c, 1, 4.6, 380); this.pop("ring", x, y, 0xffffff, 0.2, 1.7, 340); this.pop("spark", x, y, 0xffffff, 1, 3, 240); this.burst(x, y, [c, 0xff40c0, 0xffffff, 0xffc040], 40, 290, 620); this.shake(230, 0.014); break;
      case "clash": this.pop("ring", x, y, 0xffffff, 0.2, 2.1, 400); this.burst(x, y, [0xffffff, 0xff60a0], 34, 270, 520); this.shake(180, 0.01); break;
      case "shoot": this.pop("ring", x, y, c, 0.1, 0.9, 240); this.burst(x, y, [c, 0xffffff], 16, 190); this.shake(80, 0.005); break;
      case "vanish": case "appear": this.pop("glow", x, y, c, 2.2, 0.4, 260); this.burst(x, y, [c, 0x281848, 0xffffff], 22, 150, 460); if (e.type === "appear") this.time.delayedCall(120, () => { const f = this.sp[e.p]; this.pop("slash", f.x + (f.flipX ? -36 : 36), f.y - 50, c, 1, 1.25, 260, { flip: f.flipX }); }); break;
      case "quake": this.pop("ring", x, FLOOR, 0xffe0a0, 0.2, 1.9, 340).setScale(0.2, 0.1); this.burst(x, FLOOR - 4, [c, 0xa08878, 0xffe0a0], 34, 260, 560); this.shake(300, 0.017); break;
      case "rise": this.pop("glow", x, y, c, 1, 3.4, 360); this.burst(x, FLOOR - 6, [c, 0xffe060, 0xffffff], 26, 200, 520); this.shake(110, 0.006); break;
      case "swing": if (e.n > 1) this.pop("slash", x + (face ? -34 : 34), y + 4, 0xffffff, 0.45, 0.7, 110, { flip: face }).setAlpha(0.35); break;
      case "jump": case "land": case "down": this.fx.updateConfig({ tint: [0xc8b8a8], speed: { min: 10, max: 52 }, lifespan: { min: 140, max: 320 }, scale: { start: 1.2, end: 0 }, blendMode: "NORMAL" }); this.fx.emitParticleAt(x, FLOOR, e.type === "down" ? 14 : 5); if (e.type === "down") this.shake(80, 0.005); break;
      case "ko": this.cameras.main.flash(170, 255, 255, 255); this.shake(420, 0.018); this.pop("ring", x, y, 0xffffff, 0.3, 3, 520); this.burst(x, y, [0xffffff, 0xff3050, 0xffc040], 54, 330, 820); break;
    }
  }
}

const FONT = '"Press Start 2P"';
export class HudScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics; private clock!: Phaser.GameObjects.Text; private big!: Phaser.GameObjects.Text; private sub!: Phaser.GameObjects.Text; private combo: Phaser.GameObjects.Text[] = []; private spc: Phaser.GameObjects.Text[] = []; private lag = [1, 1]; private n = 0;
  constructor() { super("hud"); }
  private text(x: number, y: number, size: number, c: string, ox = 0) { return this.add.text(x, y, "", { fontFamily: FONT, fontSize: `${size}px`, color: c, stroke: "#14081c", strokeThickness: size > 10 ? 6 : 3 }).setOrigin(ox, 0); }
  private score: Phaser.GameObjects.Text[] = [];
  create() {
    const { driver: d } = bag(this); this.combo = []; this.spc = []; this.score = []; this.lag = [1, 1]; this.g = this.add.graphics();
    const edge = (t: Phaser.GameObjects.Text, c: string, w = 3) => t.setStroke(c, w).setDepth(4);
    edge(this.text(VIEW_W / 2 + 1, 10, 16, "#ffffff", 0.5), "#1c2c8c", 4).setText("KO"); this.clock = edge(this.text(VIEW_W / 2, 32, 16, "#ffd020", 0.5), "#c01c18", 4);
    this.big = this.text(VIEW_W / 2, 92, 32, "#ffd838", 0.5).setVisible(false).setDepth(6); this.sub = this.text(VIEW_W / 2, 134, 8, "#ffffff", 0.5).setVisible(false).setDepth(6);
    for (let i = 0; i < 2; i++) {
      const L = i === 0, at = (n: number) => (L ? n : VIEW_W - n), ox = L ? 0 : 1; if (this.textures.exists(`face${i}`)) this.add.image(at(9), 20, `face${i}`).setOrigin(ox, 0).setFlipX(!L).setDepth(2);
      edge(this.text(at(12), 5, 8, "#ff4838", ox), "#ffffff").setText(`${i + 1}P`); this.score.push(edge(this.text(at(52), 5, 8, "#ffffff", ox), "#1c2c8c"));
      edge(this.text(at(52), 35, 8, "#ffffff", ox), "#1c2c8c").setText(d.loadouts[i].name); if (d.names[i] !== d.loadouts[i].name) edge(this.text(at(52), 46, 8, d.me === i ? "#ffd020" : "#c8b8e8", ox), "#30104c").setText(d.names[i]);
      edge(this.text(at(8), 253, 8, "#ffc020", ox), "#a01c18").setText("POWER"); this.combo.push(edge(this.text(at(12), 74, 8, "#ffd020", ox), "#c01c18")); this.spc.push(edge(this.text(at(8), 240, 8, "#ffffff", ox), "#8c1068"));
    }
    const h = (e: FightEvent) => this.onEvent(e); this.game.events.on("fight-event", h); this.events.once("shutdown", () => this.game.events.off("fight-event", h));
  }
  private banner(t: string, sub = "", ms = 900, c = "#fff4d0") { this.tweens.killTweensOf(this.big); this.big.setText(t).setColor(c).setVisible(true).setAlpha(1).setScale(2.2); this.sub.setText(sub).setVisible(!!sub).setAlpha(1); this.tweens.add({ targets: this.big, scale: 1, duration: 170, ease: "Back.out" }); this.tweens.add({ targets: [this.big, this.sub], alpha: 0, delay: ms, duration: 220 }); }
  private onEvent(e: FightEvent) {
    const { driver: d } = bag(this);
    if (e.type === "round") this.banner(e.n >= 3 ? "FINAL ROUND" : `ROUND ${e.n}`, "", 900); if (e.type === "fight") this.banner("FIGHT!", "", 560, "#ff4058"); if (e.type === "ko") this.banner("K.O.", "", 1100, "#ff3828"); if (e.type === "timeup") this.banner("TIME UP", "", 1000);
    if (e.type === "roundEnd") { const t = d.truth(); this.banner(e.p < 0 ? "DRAW" : `${d.loadouts[e.p].name}`, e.p < 0 ? "" : t && t.p[e.p].hp >= FIGHTERS[t.p[e.p].kind].hp ? "PERFECT VICTORY" : "WINS THE ROUND", 1500, "#ffe060"); if (e.p >= 0) this.big.setScale(1); }
    if (["hit", "heavy", "counter"].includes(e.type) && (e.n > 1 || e.type === "counter")) this.note(e.p, e.type === "counter" && e.n < 2 ? "COUNTER!" : `${e.n} HIT COMBO`); if (e.type === "just") this.note(1 - e.p, "JUST GUARD!"); if (e.type === "dizzy") this.note(1 - e.p, "STUNNED!");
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
      this.spc[i].setText(full ? FIGHTERS[f.kind].special.name : "").setColor(this.n % 24 < 12 ? "#ffffff" : "#ff9cdc");
    });
  }
}
export function createGame(parent: HTMLElement, driver: Driver, hud: boolean, onReady?: () => void) {
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: VIEW_W, height: VIEW_H, pixelArt: true, roundPixels: true, backgroundColor: "#0b0714", banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: hud ? Phaser.Scale.FIT : Phaser.Scale.ENVELOP, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [BootScene, FightScene, HudScene], callbacks: { preBoot: (g) => g.registry.set("bag", { driver, sets: [], faces: [], hud, onReady } satisfies Bag) } });
  return game;
}
