import { FIGHTERS, TECHS, type Act, type Appearance, type Archetype, type MoveId } from "@p1/shared";
import { PAINTED_STAND } from "./painted.ts";
import type { V } from "./raster.ts";

/** Hands are relative to their shoulder, feet to the floor point under the fighter. x is forward, y is up. L = leading limb, R = rear limb. */
export interface Pose {
  hx: number; hy: number; lean: number; head: number;
  L: V; R: V; LF: V; RF: V;
  /** foot pitch in degrees, toes up is positive */
  la: number; ra: number;
  /** rotation of the whole body around the hips */
  rot: number;
  sway: number;
  face: "calm" | "shout" | "hurt" | "closed";
  open: number;
  /** 1 = open palm on that hand */
  palmL: boolean; palmR: boolean;
  front: boolean;
  /** rear fist held up at the shoulder, as in PLAYER 1's picture */
  guard: boolean;
  /** direction of a held weapon in degrees: 0 forward, 90 up */
  wp: number;
}
const P = (o: Partial<Pose>): Pose => ({ hx: 0, hy: 39, lean: 8, head: 0, L: [16, -3], R: [13, -5], LF: [15, 0], RF: [-14, 0], la: 0, ra: 0, rot: 0, sway: 0, face: "calm", open: 0, palmL: false, palmR: false, front: false, guard: false, wp: 120, ...o });
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V, b: V, t: number): V => [mixN(a[0], b[0], t), mixN(a[1], b[1], t)];
export function mixPose(a: Pose, b: Pose, t: number, o: Partial<Pose> = {}): Pose {
  return { hx: mixN(a.hx, b.hx, t), hy: mixN(a.hy, b.hy, t), lean: mixN(a.lean, b.lean, t), head: mixN(a.head, b.head, t), L: mixV(a.L, b.L, t), R: mixV(a.R, b.R, t), LF: mixV(a.LF, b.LF, t), RF: mixV(a.RF, b.RF, t),
    la: mixN(a.la, b.la, t), ra: mixN(a.ra, b.ra, t), rot: mixN(a.rot, b.rot, t), sway: mixN(a.sway, b.sway, t), face: t < 0.5 ? a.face : b.face, open: mixN(a.open, b.open, t), palmL: t < 0.5 ? a.palmL : b.palmL, palmR: t < 0.5 ? a.palmR : b.palmR, front: a.front, guard: t < 0.5 ? a.guard : b.guard, wp: mixN(a.wp, b.wp, t), ...o };
}

export type AnimName = Act | "front";
export interface Anim { name: AnimName; frames: Pose[]; mode: "loop" | "once" | "hold" | "attack"; /** ticks per frame */ every: number; /** attack split: startup, active, recovery frames */ split?: [number, number, number] }

/** The look decides stance and victory pose. The fighting style decides which special is animated. */
export function buildAnims(a: Appearance, kind: Archetype): Anim[] {
  const stand = a.stance === "wide" ? P({ ...PAINTED_STAND, palmL: true, guard: true })
    : a.stance === "low" ? P({ hy: 32, lean: 16, LF: [27, 0], RF: [-29, 0], L: [19, -5], R: [-13, -8], sway: 3 })
    : a.stance === "boxer" ? P({ hy: 35.5, lean: 6, L: [17, 5], R: [8, 3], LF: [27, 0], RF: [-27, 0] }) : P({ hy: 36, lean: 5, L: [18, 2], R: [8, 0], LF: [26, 0], RF: [-25, 0] });
  const crouch = P({ hy: 21, lean: 20, hx: -3, LF: [14, 0], RF: [-13, 0], ra: -28, L: [14, 0], R: [11, 0] });
  const airP = P({ hy: 44, lean: 12, LF: [11, 15], RF: [-7, 9], la: -20, ra: -40, L: [12, 4], R: [-6, 8] });
  const out: Anim[] = [];
  const add = (name: AnimName, mode: Anim["mode"], every: number, frames: Pose[], split?: Anim["split"]) => out.push({ name, mode, every, frames, split });
  const wave = (n: number, f: (s: number, c: number, i: number) => Pose) => Array.from({ length: n }, (_, i) => f(Math.sin((i / n) * Math.PI * 2), Math.cos((i / n) * Math.PI * 2), i));

  add("idle", "loop", 7, wave(6, (s, c) => ({ ...stand, hy: stand.hy - 1 + s * 1.1, L: [stand.L[0] + c * 0.7, stand.L[1] + s * 1.4], R: [stand.R[0] - c * 0.6, stand.R[1] + c * 1.3], sway: stand.sway + s * 2 })));
  const own = a.stance === "wide", pace = own ? 23 : 17;
  const walk = (dir: number) => wave(6, (_s, _c, i) => {
    const step = (ph: number): V => { const t = ((i * dir) / 6 + ph + 2) % 1; return t < 0.55 ? [mixN(pace, -pace, t / 0.55), 0] : [mixN(-pace, pace, (t - 0.55) / 0.45), Math.sin(((t - 0.55) / 0.45) * Math.PI) * 9]; };
    const l = step(0), r = step(0.5);
    return { ...stand, LF: [l[0] + 1, l[1]], RF: [r[0] - 1, r[1]], la: l[1] > 2 ? -14 : 0, ra: r[1] > 2 ? -20 : 0, hy: stand.hy - 0.5 + (own ? 3 : 0) + (i % 3 === 1 ? 1.6 : 0), lean: stand.lean + dir * 3, L: [stand.L[0] - r[0] * 0.08, stand.L[1]], R: [stand.R[0] - l[0] * 0.08, stand.R[1]], sway: -dir * 4 };
  });
  add("fwd", "loop", 5, walk(1)); add("back", "loop", 6, walk(-1));
  add("run", "loop", 4, wave(6, (_s, _c, i) => {
    const step = (ph: number): V => { const t = (i / 6 + ph) % 1; return t < 0.42 ? [mixN(24, -26, t / 0.42), 0] : [mixN(-26, 24, (t - 0.42) / 0.58), Math.sin(((t - 0.42) / 0.58) * Math.PI) * 17]; }, l = step(0), r = step(0.5), k = l[0] / 24;
    return P({ hx: 3, hy: 37 + (i % 3 === 1 ? 2.4 : 0), lean: 24, head: 8, LF: l, RF: r, la: l[1] > 3 ? -30 : 0, ra: r[1] > 3 ? -35 : -8, L: [10 - k * 13, -5 + Math.abs(k) * 4], R: [8 + k * 13, -5 + Math.abs(k) * 4], sway: -11, wp: 150 });
  }));
  add("crouch", "hold", 3, [mixPose(stand, crouch, 0.55), crouch]);
  add("jump", "hold", 9, [mixPose(stand, airP, 0.5, { LF: [8, 3], RF: [-9, 0], ra: -45, hy: 45, sway: -5, L: [10, 10], R: [-4, 12] }), { ...airP, hy: 45, LF: [11, 20], RF: [-4, 14], sway: -3 }, { ...airP, sway: 4, L: [14, 10], R: [-10, 10] }, { ...airP, LF: [10, 7], RF: [-9, 3], hy: 43, sway: 7, L: [13, 13], R: [-11, 12] }]);
  add("land", "hold", 3, [mixPose(stand, crouch, 0.7)]);
  const guard = P({ hy: 37, lean: -4, hx: -3, L: [9, 7], R: [10, 4], LF: [13, 0], RF: [-16, 0], head: -8 });
  add("block", "hold", 3, [mixPose(stand, guard, 0.6), guard]);
  add("cblock", "hold", 3, [crouch, { ...crouch, lean: 8, L: [9, 7], R: [10, 4], head: -8 }]);

  /** startup from `base`, wind-up, strike, follow-through, back to `base` */
  const attack = (name: MoveId, base: Pose, windup: Pose, strike: Pose, o: { follow?: Pose; back?: Pose } = {}) => {
    const back = o.back ?? base, follow = o.follow ?? mixPose(strike, back, 0.12);
    add(name, "attack", 0, [mixPose(base, windup, 0.6), windup, mixPose(windup, strike, 0.55, { sway: -6 }), { ...strike, sway: -8 }, { ...follow, sway: -3 }, mixPose(follow, back, 0.45, { sway: 4 }), mixPose(follow, back, 0.82, { face: "calm" })], [3, 2, 2]);
  };
  const S: Partial<Pose> = { face: "shout" };
  attack("lp", stand, P({ hx: 1, L: [6, -2], lean: 6, R: [11, 0] }), P({ hx: 7, hy: 38, lean: 13, L: [31, 1], R: [7, 0], LF: [20, 0], RF: [-15, 0], ra: -12 }));
  attack("hp", stand, P({ hx: -5, hy: 37, lean: -8, L: [14, 2], R: [-13, -5], LF: [13, 0], RF: [-17, 0], wp: 128 }), P({ hx: 14, hy: 35, lean: 27, R: [32, 0], L: [-5, -9], LF: [28, 0], RF: [-17, 0], ra: -32, open: 1, wp: 6, ...S }));
  attack("lk", stand, P({ hx: 1, hy: 40, lean: 0, LF: [13, 17], la: 10, RF: [-6, 0] }), P({ hx: 5, hy: 40, lean: -8, LF: [46, 32], la: 62, RF: [-5, 0], L: [8, -8], R: [9, 2] }));
  attack("hk", stand, P({ hx: 3, hy: 40, lean: 4, RF: [2, 24], ra: -10, LF: [6, 0], L: [13, 2], R: [-6, -8] }), P({ hx: 11, hy: 41, lean: -27, RF: [54, 66], ra: 75, LF: [6, 0], L: [-4, -12], R: [-13, -7], ...S }));
  attack("clp", crouch, { ...crouch, L: [5, -2] }, { ...crouch, hx: 3, lean: 24, L: [30, -1], LF: [17, 0] });
  attack("chp", crouch, { ...crouch, hy: 19, lean: 30, R: [2, -14], hx: 0, wp: -30 }, P({ hx: 9, hy: 43, lean: -2, R: [11, 29], L: [-8, -10], LF: [15, 0], RF: [-7, 0], ra: -45, head: -18, wp: 20, ...(a.weapon !== "none" ? { R: [15, 22] as V } : {}), ...S }), { back: crouch });
  attack("clk", crouch, { ...crouch, LF: [12, 5] }, { ...crouch, hx: -4, lean: 4, LF: [39, 4], la: 25, R: [-6, -10] });
  attack("chk", crouch, { ...crouch, hy: 19, RF: [-6, 5], lean: 32 }, { ...crouch, hx: 3, hy: 17, lean: -20, RF: [48, 3], ra: 20, LF: [-6, 0], L: [4, -10], R: [-15, -13], ...S });
  attack("jp", airP, { ...airP, R: [-10, 9], lean: 4, wp: 120 }, { ...airP, R: [27, -17], lean: 30, L: [-8, -4], LF: [6, 18], RF: [-10, 13], wp: -30, ...S }, { back: airP });
  attack("jk", airP, { ...airP, RF: [4, 26], ra: 0, lean: 2 }, { ...airP, RF: [41, 17], ra: 38, LF: [4, 25], la: -20, lean: -10, L: [6, -8], R: [-11, 0], ...S }, { back: airP });

  // Techniques, specials and ultimates: eight drawings, each set with its own body language. `big` is the ultimate.
  const ability = (name: AnimName, style: string, big: boolean) => {
    const go = (f: Pose[], split: Anim["split"]) => add(name, "attack", 0, f, split);
    switch (style) {
      case "slam": {
        const up = P({ hy: big ? 44 : 42, lean: big ? -16 : -12, L: [7, 27], R: [4, 28], LF: [13, 0], RF: [-13, 0], head: -12, wp: 100, ...(big ? S : {}) }), slam = P({ hx: 10, hy: big ? 18 : 20, lean: big ? 54 : 48, L: [24, -19], R: [22, -21], LF: [big ? 29 : 26, 0], RF: [-17, 0], ra: -30, wp: -30, ...S });
        return go([mixPose(stand, up, 0.45), mixPose(stand, up, 0.8), up, mixPose(up, slam, 0.6, S), slam, { ...slam, hy: slam.hy - 1 }, mixPose(slam, stand, 0.4), mixPose(slam, stand, 0.8)], [4, 2, 2]);
      }
      case "rise": {
        const dip = { ...crouch, R: [0, -14] as V, lean: 32, wp: -40 }, rise = P({ hx: 4, hy: 48, lean: -4, R: [9, 30], L: big ? [-10, 26] : [-9, -11], LF: [12, 24], la: -10, RF: [-6, 6], ra: -55, head: -22, wp: 80, ...S });
        return go([mixPose(stand, dip, 0.7), dip, rise, { ...rise, RF: [-8, 9], sway: 8 }, { ...rise, LF: [9, 19], sway: 5 }, { ...rise, R: [2, 28], sway: 8 }, mixPose(rise, airP, 0.6), { ...airP, sway: 8 }], [2, 4, 2]);
      }
      case "slash": {
        const draw = P({ hx: -4, hy: 31, lean: 24, L: [4, -12], R: [-11, -9], LF: [17, 0], RF: [-19, 0], wp: 170 }), slash = P({ hx: 15, hy: 33, lean: 30, R: [31, 3], L: [-13, 3], LF: [30, 0], RF: [-19, 0], ra: -35, open: 1, wp: big ? 14 : 4, ...S });
        return go([mixPose(stand, draw, 0.6), draw, { ...draw, hy: 29 }, mixPose(draw, slash, 0.35), slash, { ...slash, R: [29, -14], wp: -24 }, mixPose(slash, stand, 0.45), mixPose(slash, stand, 0.8)], [4, 2, 2]);
      }
      case "lunge": {
        const set = P({ hx: -6, hy: 28, lean: 30, L: [6, -14], R: [-12, -4], LF: [16, 0], RF: [-24, 0], wp: 150, ...(big ? { ...S, L: [2, -16] as V } : {}) }), fly = P({ hx: 12, hy: 32, lean: 46, L: [31, 6], R: big ? [29, -2] : [-14, 4], LF: [22, 6], RF: [-30, 10], ra: -60, la: -10, head: 24, sway: -13, wp: 2, ...S });
        return go([mixPose(stand, set, 0.6), set, { ...set, hy: 26, hx: -8 }, fly, { ...fly, RF: [-32, 14], sway: -16 }, { ...fly, LF: [26, 3], hy: 33 }, mixPose(fly, stand, 0.45), mixPose(fly, stand, 0.82)], [3, 3, 2]);
      }
      case "raise": {
        const gather = P({ hy: 33, lean: 12, L: [8, -16], R: [2, -15], LF: [18, 0], RF: [-18, 0], palmL: true, wp: 20 }), up = P({ hy: big ? 44 : 42, lean: -8, L: [10, 27], R: a.weapon === "none" ? [-3, 28] : [-9, 16], LF: [14, 0], RF: [-14, 0], palmL: true, palmR: !a.weapon || a.weapon === "none", head: -16, wp: 128, sway: 5, ...S });
        const cast = big ? { ...up, L: [22, 16] as V, R: (a.weapon === "none" ? [-14, 24] : [-13, 12]) as V, lean: -12, sway: 9 } : { ...up, L: [27, 10] as V, lean: 4 };
        return go([mixPose(stand, gather, 0.6), gather, mixPose(gather, up, 0.55), up, cast, { ...cast, hy: cast.hy + 1, sway: 2 }, mixPose(cast, stand, 0.45), mixPose(cast, stand, 0.8)], [4, 2, 2]);
      }
      case "guard": {
        const wait = P({ hx: -4, hy: 34, lean: -2, L: [12, 4], R: [9, 2], LF: [18, 0], RF: [-22, 0], wp: 96, head: -4 }), cut = P({ hx: 13, hy: 32, lean: 28, R: [31, 0], L: [-12, 4], LF: [30, 0], RF: [-21, 0], ra: -30, wp: 8, ...S });
        return go([mixPose(stand, wait, 0.7), wait, { ...wait, hy: 33, wp: 104 }, mixPose(wait, cut, 0.4), cut, { ...cut, R: [29, -12], wp: -18 }, mixPose(cut, stand, 0.45), mixPose(cut, stand, 0.8)], [4, 2, 2]);
      }
      case "aim": {
        const load = P({ hx: -3, hy: 34, lean: 2, L: [12, -10], R: [10, -8], LF: [22, 0], RF: [-24, 0] }), fire = P({ hx: 4, hy: 33, lean: 6, L: [31, 2], R: big ? [22, -4] : [4, -12], LF: [30, 0], RF: [-30, 0], ...S });
        return go([mixPose(stand, load, 0.6), load, mixPose(load, fire, 0.6), { ...fire, face: "calm" }, { ...fire, hx: big ? -1 : 1, lean: big ? -6 : 0, sway: 5 }, { ...fire, hx: 2, lean: 3 }, mixPose(fire, stand, 0.4), mixPose(fire, stand, 0.8)], [4, 2, 2]);
      }
      case "jab": {
        const cock = P({ hx: -2, hy: 36, lean: 4, L: [3, -4], R: [14, 4], LF: [20, 0], RF: [-22, 0] }), one = P({ hx: 9, hy: 37, lean: 17, L: [32, 3], R: [4, -6], LF: [27, 0], RF: [-19, 0], ra: -20, ...S }), two = P({ hx: 11, hy: 35, lean: 22, L: [6, -2], R: [32, -2], LF: [28, 0], RF: [-19, 0], ra: -30, ...S });
        return go([mixPose(stand, cock, 0.6), cock, mixPose(cock, one, 0.55, { sway: -5 }), one, two, { ...two, hx: 9, R: [27, 0] }, mixPose(two, stand, 0.45), mixPose(two, stand, 0.8)], [3, 3, 2]);
      }
      case "dash": {
        const low = P({ hx: -7, hy: 29, lean: 34, L: [-6, -12], R: [-12, -8], LF: [14, 0], RF: [-24, 0], wp: 160 }), run = P({ hx: 9, hy: 34, lean: 40, L: [-14, -4], R: [-20, -2], LF: [28, 2], RF: [-30, 12], ra: -60, sway: -14, wp: 185, head: 18 });
        return go([mixPose(stand, low, 0.6), low, mixPose(low, run, 0.6), run, { ...run, LF: [8, 14], RF: [-18, 0], ra: 0, sway: -16 }, { ...run, hy: 32 }, mixPose(run, stand, 0.5), mixPose(run, stand, 0.82)], [2, 4, 2]);
      }
      case "parry": {
        const wait = P({ hx: -6, hy: 33, lean: -8, head: -6, L: [15, 8], R: [9, -4], LF: [15, 0], RF: [-23, 0], palmL: true, wp: 80 }), flash = P({ hx: -8, hy: 32, lean: -14, L: [19, 12], R: [14, 6], LF: [13, 0], RF: [-24, 0], palmL: true, palmR: true, wp: 100, face: "shout" }), hit = P({ hx: 12, hy: 34, lean: 25, R: [31, 2], L: [-8, -8], LF: [30, 0], RF: [-19, 0], ra: -30, wp: 6, ...S });
        return go([mixPose(stand, wait, 0.7), wait, flash, { ...wait, hy: 34, sway: 3 }, hit, { ...hit, R: [28, -8], wp: -20, sway: -6 }, mixPose(hit, stand, 0.45), mixPose(hit, stand, 0.8)], [4, 2, 2]);
      }
      case "heavy": {
        const coil = P({ hx: -10, hy: 33, lean: -12, L: [13, 3], R: [-17, -2], LF: [12, 0], RF: [-20, 0], wp: 135 }), drive = P({ hx: 18, hy: 30, lean: 38, R: [34, -1], L: [-14, -4], LF: [34, 0], RF: [-20, 0], ra: -40, open: 1, wp: 3, ...S });
        return go([mixPose(stand, coil, 0.55), coil, { ...coil, hx: -12, lean: -16, head: -6 }, mixPose(coil, drive, 0.5, { sway: -9 }), drive, { ...drive, hx: 20, hy: 29, sway: -10 }, mixPose(drive, stand, 0.4), mixPose(drive, stand, 0.78)], [4, 2, 2]);
      }
      case "upper": {
        const dip = { ...crouch, hy: 19, lean: 34, R: [-2, -17] as V, L: [12, 2] as V, wp: -55 }, tall = a.weapon === "none" || a.weapon === "blades" ? 0 : 11, up = P({ hx: 8, hy: 50 - tall, lean: -6, R: tall ? [20, 20] : [13, 29], L: [-9, -10], LF: [10, 18], la: -20, RF: [-5, 2], ra: -55, head: -24, wp: tall ? 58 : 84, open: 1, ...S });
        return go([mixPose(stand, dip, 0.65), dip, mixPose(dip, up, 0.5, S), up, { ...up, hy: 52 - tall, R: tall ? [14, 22] : [4, 30], sway: 6, wp: tall ? 70 : 100 }, { ...up, hy: 51 - tall, RF: [-8, 10], R: tall ? [8, 22] : [-3, 28], wp: tall ? 84 : 115 }, mixPose(up, airP, 0.55), mixPose(up, airP, 0.9)], [3, 3, 2]);
      }
      case "spin": {
        const wind = P({ hx: -2, hy: 40, lean: 10, L: [-8, -2], R: [-14, 4], LF: [10, 0], RF: [-12, 6] }), out = P({ hx: 8, hy: 44, lean: -20, LF: [48, 40], la: 60, RF: [-4, 4], L: [-12, 2], R: [-18, -2], ...S }), turn = P({ front: true, hy: 45, lean: 0, L: [20, 2], R: [-20, 2], LF: [8, 10], RF: [-8, 3] }), back = P({ hx: -6, hy: 43, lean: 22, RF: [-42, 36], ra: 40, LF: [6, 4], L: [16, 6], R: [8, -2] });
        return go([mixPose(stand, wind, 0.7), wind, out, turn, back, { ...out, LF: [46, 30], sway: 8 }, mixPose(out, stand, 0.5), mixPose(out, stand, 0.82)], [2, 4, 2]);
      }
      case "vanish": {
        const sink = P({ hx: -3, hy: 24, lean: 30, head: 20, L: [8, -12], R: [3, -14], LF: [14, 0], RF: [-16, 0], wp: 180 }), seal = P({ hy: 36, lean: 4, L: [13, 6], R: [15, 1], LF: [10, 0], RF: [-12, 0], palmL: true, wp: 92, face: "closed" });
        return go([mixPose(stand, seal, 0.6), seal, { ...seal, hy: 34, L: [11, 9], R: [13, 4] }, mixPose(seal, sink, 0.5), sink, { ...sink, hy: 20, lean: 36 }, mixPose(sink, stand, 0.55), mixPose(sink, stand, 0.85)], [3, 3, 2]);
      }
      case "dive": {
        const tuck = P({ hy: 48, lean: -10, LF: [8, 24], RF: [-6, 22], ra: -40, L: [6, 14], R: [-8, 16], wp: 140 }), down = P({ hx: 4, hy: 40, lean: 26, rot: -16, LF: [34, 4], la: 45, RF: [-16, 26], ra: -50, L: [-12, 10], R: [-18, 6], sway: -14, head: 10, wp: 40, ...S });
        return go([mixPose(airP, tuck, 0.55), tuck, mixPose(tuck, down, 0.55), down, { ...down, LF: [36, 2], sway: -17 }, { ...down, LF: [33, 6], rot: -20, sway: -12 }, mixPose(down, crouch, 0.6), mixPose(down, stand, 0.75)], [3, 3, 2]);
      }
      case "flurry": {
        const k = (x: number, y: number, lean: number) => P({ hx: 8, hy: 40, lean, LF: [x, y], la: 55, RF: [-6, 0], L: [-6, -10], R: [-12, -4], ...S }), chamber = P({ hx: 2, hy: 40, lean: 2, LF: [12, 22], la: 15, RF: [-8, 0], L: [8, -4], R: [2, 4] });
        return go([mixPose(stand, chamber, 0.6), chamber, k(44, 16, -6), k(46, 40, -18), k(43, 58, -28), k(46, 30, -14), mixPose(chamber, stand, 0.4), mixPose(chamber, stand, 0.8)], [2, 4, 2]);
      }
      case "charge": {
        const set = P({ hx: -9, hy: 28, lean: 36, L: [4, -10], R: [-12, -10], LF: [16, 0], RF: [-24, 0], head: 14, wp: 170 }), ram = P({ hx: 17, hy: 33, lean: 46, L: [10, -13], R: [-20, -2], LF: [30, 0], RF: [-24, 4], ra: -50, head: 28, sway: -12, wp: 175, ...S });
        return go([mixPose(stand, set, 0.6), set, { ...set, hy: 26, hx: -11 }, ram, { ...ram, LF: [12, 10], RF: [-20, 0], ra: -10 }, { ...ram, hy: 31, sway: -16 }, mixPose(ram, stand, 0.45), mixPose(ram, stand, 0.8)], [3, 3, 2]);
      }
      case "grab": {
        const open = P({ hx: 2, hy: 34, lean: 14, L: [26, 10], R: [22, -6], LF: [20, 0], RF: [-20, 0], palmL: true, palmR: true }), hold = P({ hx: 5, hy: 36, lean: 6, L: [24, 3], R: [20, -4], LF: [22, 0], RF: [-21, 0], ...S }), heave = P({ hx: -2, hy: 43, lean: -18, L: [8, 28], R: [2, 27], LF: [18, 0], RF: [-18, 0], head: -14, ...S }), fling = P({ hx: 11, hy: 30, lean: 34, L: [30, -8], R: [26, -12], LF: [30, 0], RF: [-19, 0], ra: -30, palmL: true, palmR: true, ...S });
        return go([mixPose(stand, open, 0.6), open, hold, mixPose(hold, heave, 0.5, S), heave, fling, mixPose(fling, stand, 0.45), mixPose(fling, stand, 0.8)], [2, 4, 2]);
      }
      case "throw": {
        const hold = P({ hx: 6, hy: 30, lean: 20, L: [27, -2], R: [22, -8], LF: [24, 0], RF: [-22, 0], ...S }), side = P({ front: true, hy: 34, lean: 0, L: [25, 6], R: [-25, 6], LF: [15, 0], RF: [-15, 0], ...S }), away = P({ hx: -8, hy: 33, lean: -16, L: [-16, 10], R: [-24, 4], LF: [20, 0], RF: [-22, 0], palmL: true, palmR: true }), end = P({ hx: 13, hy: 29, lean: 36, L: [29, -12], R: [24, -16], LF: [31, 0], RF: [-20, 0], ra: -35, ...S });
        return go([mixPose(stand, hold, 0.65), hold, side, away, { ...side, hy: 37, L: [22, 14], R: [-22, 14] }, end, mixPose(end, stand, 0.45), mixPose(end, stand, 0.8)], [2, 4, 2]);
      }
      case "shield": {
        const low = P({ hy: 30, lean: 12, L: [10, -18], R: [4, -18], LF: [20, 0], RF: [-20, 0], palmL: true, palmR: true, face: "closed" }), high = P({ hy: 40, lean: -6, L: [22, 14], R: [6, 24], LF: [17, 0], RF: [-18, 0], palmL: true, palmR: true, head: -8, sway: 5, wp: 94 });
        return go([mixPose(stand, low, 0.7), low, mixPose(low, high, 0.5), high, { ...high, L: [24, 8], R: [10, 20], sway: -4 }, { ...high, hy: 39, sway: 3 }, mixPose(high, stand, 0.45), mixPose(high, stand, 0.82)], [3, 3, 2]);
      }
      case "thrust": {
        const draw = P({ hx: -11, hy: 32, lean: 6, L: [10, -4], R: [-20, 1], LF: [16, 0], RF: [-25, 0], wp: 2 }), stab = P({ hx: 17, hy: 31, lean: 30, R: [35, 0], L: [-12, -6], LF: [34, 0], RF: [-21, 0], ra: -35, open: 1, wp: 0, ...S });
        return go([mixPose(stand, draw, 0.6), draw, { ...draw, hx: -13, lean: 2 }, mixPose(draw, stab, 0.55, { sway: -8 }), stab, { ...stab, hx: 19, R: [33, 1] }, mixPose(stab, stand, 0.45), mixPose(stab, stand, 0.8)], [4, 2, 2]);
      }
      case "palm": {
        const gather = P({ hx: -5, hy: 36, lean: 0, L: [-4, -6], R: [6, 8], LF: [20, 0], RF: [-21, 0], palmL: true, palmR: true }), push = P({ hx: 9, hy: 35, lean: 14, L: [33, 4], R: [-16, 6], LF: [28, 0], RF: [-20, 0], ra: -20, palmL: true, palmR: true, open: 1, ...S });
        return go([mixPose(stand, gather, 0.6), gather, { ...gather, R: [2, 16], hy: 37, face: "closed" }, mixPose(gather, push, 0.55), push, { ...push, hx: 11, lean: 17 }, mixPose(push, stand, 0.4), mixPose(push, stand, 0.8)], [4, 2, 2]);
      }
      case "float": {
        const rise = P({ hy: 50, lean: -10, L: [18, 8], R: [-16, 10], LF: [6, 14], RF: [-4, 9], la: -30, ra: -40, palmL: true, palmR: true, head: -8 });
        return go([mixPose(stand, rise, 0.5), mixPose(stand, rise, 0.8), rise, { ...rise, hy: 53, L: [22, 12], sway: -6 }, { ...rise, hy: 54, L: [20, 18], R: [-20, 16], sway: 6 }, { ...rise, hy: 52, sway: 9 }, mixPose(rise, airP, 0.6), { ...airP, sway: 6 }], [2, 4, 2]);
      }
      case "plant": {
        const kneel = P({ hx: 3, hy: 18, lean: 40, head: 16, R: [20, -23], L: [6, -14], LF: [18, 0], RF: [-18, 2], ra: -65, palmR: true, wp: -80 });
        return go([mixPose(stand, kneel, 0.45), mixPose(stand, kneel, 0.8), kneel, { ...kneel, R: [23, -22], lean: 46, ...S }, { ...kneel, R: [22, -23], lean: 44 }, { ...kneel, hy: 21, L: [10, -20] }, mixPose(kneel, stand, 0.5), mixPose(kneel, stand, 0.82)], [3, 3, 2]);
      }
      case "hook": {
        const back = P({ hx: -9, hy: 36, lean: -16, R: [-14, 24], L: [12, 0], LF: [16, 0], RF: [-22, 0], head: -10, wp: 150 }), over = P({ hx: 2, hy: 40, lean: 4, R: [14, 28], L: [-2, -8], LF: [22, 0], RF: [-20, 0], wp: 70, ...S }), reap = P({ hx: 14, hy: 27, lean: 42, R: [29, -15], L: [-13, 2], LF: [32, 0], RF: [-20, 0], ra: -35, open: 1, wp: -52, ...S });
        return go([mixPose(stand, back, 0.6), back, { ...back, R: [-18, 20], lean: -20, wp: 165 }, over, reap, { ...reap, R: [18, -21], hx: 9, wp: -95 }, mixPose(reap, stand, 0.45), mixPose(reap, stand, 0.8)], [4, 2, 2]);
      }
      case "pull": {
        const cast = P({ hx: 8, hy: 35, lean: 18, L: [32, 2], R: [-12, -6], LF: [28, 0], RF: [-20, 0], palmL: true, open: 1, ...S }), yank = P({ hx: -6, hy: 33, lean: -20, L: [6, -2], R: [-18, 0], LF: [22, 0], RF: [-24, 0], head: -6, ...S });
        return go([mixPose(stand, cast, 0.35), mixPose(stand, cast, 0.65, { hx: -4 }), cast, { ...cast, hx: 10, lean: 22 }, mixPose(cast, yank, 0.5), yank, mixPose(yank, stand, 0.45), mixPose(yank, stand, 0.8)], [2, 4, 2]);
      }
      case "whirl": {
        const a1 = P({ hy: 42, lean: 6, L: [28, 4], R: [-22, 4], LF: [14, 8], RF: [-14, 6], wp: 0, open: 1, ...S }), b1 = P({ front: true, hy: 43, lean: 0, L: [26, 10], R: [-26, -6], LF: [10, 6], RF: [-10, 6], wp: 45 }), a2 = P({ hy: 42, lean: -8, L: [-20, -2], R: [28, -4], LF: [-14, 8], RF: [14, 6], wp: -20, ...S }), b2 = P({ front: true, hy: 43, lean: 0, L: [24, -8], R: [-24, 12], LF: [9, 5], RF: [-9, 8], wp: 135 });
        return go([mixPose(stand, a1, 0.6), a1, b1, a2, b2, { ...a1, sway: 9, wp: 30 }, mixPose(a1, airP, 0.6), mixPose(a1, stand, 0.82)], [2, 4, 2]);
      }
      case "slide": {
        const drop = P({ hx: -2, hy: 22, lean: -6, LF: [20, 0], RF: [-14, 0], L: [-8, -10], R: [-14, -6] }), slide = P({ hx: 4, hy: 13, lean: -34, LF: [48, 2], la: 30, RF: [6, 0], ra: -20, L: [-12, -12], R: [-18, -10], sway: -13, head: 14, wp: 10, ...S });
        return go([mixPose(stand, drop, 0.55), drop, mixPose(drop, slide, 0.6), slide, { ...slide, sway: -16, hy: 12 }, { ...slide, LF: [46, 3], RF: [10, 0] }, mixPose(slide, crouch, 0.65), mixPose(slide, stand, 0.75)], [3, 3, 2]);
      }
      case "sweep": {
        const load = { ...crouch, hy: 22, lean: 26, R: [-18, -4] as V, L: [10, -6] as V, wp: 180 }, low = P({ hx: 8, hy: 20, lean: 34, R: [30, -16], L: [-10, 0], LF: [30, 0], RF: [-22, 0], ra: -25, wp: -12, open: 1, ...S });
        return go([mixPose(stand, load, 0.65), load, { ...load, hx: -6, R: [-21, -1] }, mixPose(load, low, 0.5, S), low, { ...low, R: [32, -11], lean: 28, wp: 8 }, mixPose(low, stand, 0.45), mixPose(low, stand, 0.82)], [3, 3, 2]);
      }
      case "cross": {
        const open = P({ hx: -6, hy: 34, lean: -6, L: [-14, 14], R: [-18, -10], LF: [18, 0], RF: [-22, 0], wp: 140 }), cut = P({ hx: 12, hy: 33, lean: 28, L: [28, -10], R: [31, 9], LF: [31, 0], RF: [-19, 0], ra: -30, wp: -20, open: 1, ...S }), back = P({ hx: 10, hy: 33, lean: 22, L: [30, 11], R: [27, -11], LF: [29, 0], RF: [-19, 0], ra: -25, wp: 30, ...S });
        return go([mixPose(stand, open, 0.6), open, mixPose(open, cut, 0.55, { sway: -7 }), cut, back, { ...back, R: [-6, -12], L: [22, 16] }, mixPose(back, stand, 0.45), mixPose(back, stand, 0.8)], [3, 3, 2]);
      }
      case "overhead": {
        const high = P({ hy: 50, lean: -18, L: [2, 24], R: [-4, 29], LF: [10, 16], RF: [-10, 20], ra: -45, head: -10, wp: 115, ...S }), fall = P({ hx: 8, hy: 32, lean: 40, R: [27, -16], L: [20, -14], LF: [22, 6], RF: [-16, 14], ra: -50, head: 16, wp: -55, open: 1, ...S });
        return go([mixPose(airP, high, 0.55), high, { ...high, R: [-10, 28], lean: -24, wp: 135 }, mixPose(high, fall, 0.5, S), fall, { ...fall, hy: 30, R: [24, -20], wp: -75 }, mixPose(fall, crouch, 0.65), mixPose(fall, stand, 0.75)], [3, 3, 2]);
      }
      case "cast": {
        const gather = P({ hx: -5, hy: 33, lean: 4, L: [1, -15], R: [-9, -12], LF: [20, 0], RF: [-21, 0], open: 1, palmL: true, palmR: true, wp: 120 }), launch = P({ hx: 9, hy: 34, lean: 20, L: [31, 1], R: big ? [29, -8] : [-3, -12], LF: [27, 0], RF: [-21, 0], ra: -20, open: 1, palmL: true, palmR: big, wp: big ? 10 : 130, ...S, ...(own ? { lean: 9, L: [33, 0] as V, RF: [-33, 0] as V, LF: [42, 0] as V, ra: 0, guard: !big } : {}) });
        return go([mixPose(stand, gather, 0.55), gather, { ...gather, hy: 31, lean: 0 }, { ...gather, hy: 32, R: [-11, -10], L: [-1, -13], face: "shout" }, launch, { ...launch, hx: 7, lean: 15 }, mixPose(launch, stand, 0.4), mixPose(launch, stand, 0.8)], [4, 2, 2]);
      }
    }
  };
  const me = FIGHTERS[kind];
  me.techniques.forEach((x, n) => ability(TECHS[n], x.pose, false));
  ability("mech", me.mechanic.action?.pose ?? "shield", false);
  ability("sp", me.special.pose, false); ability("ult", me.ultimate.pose, true);
  // The finish of an ultimate borrows other animations; this one only fills the slot between them.
  add("fin", "hold", 6, [stand, mixPose(stand, crouch, 0.3)]);
  add("held", "hold", 6, [P({ hx: -3, hy: 40, lean: -14, head: -20, L: [9, -16], R: [-6, -17], LF: [8, 4], RF: [-8, 2], la: -30, ra: -40, face: "hurt" }), P({ hx: -4, hy: 41, lean: -18, head: -26, L: [12, -12], R: [-9, -14], LF: [11, 6], RF: [-10, 4], la: -35, ra: -45, face: "hurt", sway: 6 })]);

  const H: Partial<Pose> = { face: "hurt" };
  add("hit", "hold", 5, [P({ hx: -5, hy: 38, lean: -20, head: -24, L: [12, -9], R: [-5, -11], sway: 6, ...H }), P({ hx: -7, hy: 36, lean: -14, head: -10, L: [10, -12], R: [2, -13], ...H }), mixPose(P({ hx: -4, lean: 0, ...H }), stand, 0.5, H)]);
  add("chit", "hold", 6, [{ ...crouch, lean: -6, head: -22, hx: -7, L: [10, -8], R: [-5, -9], ...H }, { ...crouch, lean: 6, hx: -4, ...H }]);
  const fly = P({ hx: 0, hy: 30, lean: 6, rot: 52, head: -14, L: [8, 14], R: [-6, 15], LF: [22, 8], RF: [12, 0], sway: -7, ...H });
  const lie = P({ hx: 6, hy: 8, lean: 0, rot: 88, head: 4, L: [-9, 15], R: [11, 12], LF: [48, 4], RF: [47, 0], la: 70, ra: 70, face: "closed", wp: 0 });
  add("air", "hold", 8, [mixPose(P({ hx: -6, lean: -18, ...H }), fly, 0.5, H), fly, { ...fly, rot: 74, hy: 24, LF: [30, 20], RF: [20, 9] }]);
  add("down", "hold", 6, [{ ...lie, hy: 12, LF: [46, 12], face: "hurt" }, lie]);
  add("getup", "hold", 7, [{ ...lie, rot: 40, hy: 15, LF: [30, 0], RF: [20, 0], la: 0, ra: 0, R: [-12, -14], ...H }, { ...crouch, hy: 19, lean: 38, L: [11, -18] }, mixPose(crouch, stand, 0.5)]);
  add("ko", "hold", 8, [fly, { ...fly, rot: 80, hy: 18, LF: [32, 18], RF: [24, 8] }, { ...lie, hy: 11, LF: [46, 11] }, lie]);
  add("dizzy", "loop", 9, wave(4, (s, c) => P({ hx: s * 4, hy: 35, lean: s * 9, head: 16 + c * 8, L: [6, -22], R: [-1, -23], LF: [13, 0], RF: [-12, 0], face: "closed", sway: -s * 5 })));

  const winBase = P({ hy: 42, lean: 0, LF: [9, 0], RF: [-9, 0] });
  // Three fighters would otherwise share another's victory, so they get their own.
  if (kind === "zahara") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, front: true, L: [24, 8], R: [-24, 8], wp: 40 }, { ...winBase, hy: 33, lean: 12, LF: [20, 0], RF: [-22, 0], L: [28, 12], R: [-22, -10], wp: 20, ...S }, { ...winBase, hy: 34, lean: 8, LF: [20, 0], RF: [-22, 0], L: [-6, 14], R: [18, -6], wp: 118, head: -10, sway: 6 }]);
  else if (kind === "marina") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, R: [27, 4], L: [-22, 2], wp: 0 }, { ...winBase, hy: 48, LF: [7, 9], RF: [-5, 4], ra: -35, R: [4, 26], L: [-18, 8], wp: 8, palmL: true, head: -10 }, { ...winBase, hy: 41, lean: -6, R: [15, 0], L: [-6, -15], wp: 90, head: -8, sway: 6 }]);
  else if (kind === "zero") add("win", "hold", 9, [mixPose(stand, winBase, 0.7), { ...winBase, L: [2, -22], R: [-2, -22], face: "closed", head: 24, lean: 8 }, { ...winBase, R: [31, 0], L: [2, -21], head: 0, lean: 0 }, { ...winBase, hy: 43, R: [2, 29], L: [2, -22], head: -8, ...S }]);
  else if (a.victory === "arms") add("win", "hold", 7, [mixPose(stand, winBase, 0.6), { ...winBase, L: [9, 14], R: [-5, 14] }, { ...winBase, L: [10, 26], R: [-10, 26], ...S }, { ...winBase, hy: 43, L: [9, 28], R: [-11, 28], ...S }]);
  else if (a.victory === "crossed") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, L: [3, -20], R: [12, -8] }, { ...winBase, L: [3, -21], R: [14, 6], ...S }, { ...winBase, hy: 42.6, L: [3, -21], R: [14, 7], head: -7, sway: 4 }]);
  else if (a.victory === "raise") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, R: [10, 6], L: [4, -20], wp: 40 }, { ...winBase, R: [13, 11], L: [3, -21], wp: 66, head: -14, ...S }, { ...winBase, hy: 42.6, R: [13, 12], L: [3, -21], wp: 68, head: -14, sway: 4 }]);
  else if (a.victory === "bow") add("win", "hold", 9, [mixPose(stand, winBase, 0.7), { ...winBase, L: [4, -21], R: [1, -21], wp: -100 }, { ...winBase, lean: 34, head: 14, L: [6, -20], R: [2, -20], wp: -118, face: "closed" }, { ...winBase, hy: 42.5, L: [3, -21], R: [2, -20], wp: -98 }]);
  else if (a.victory === "kneel") add("win", "hold", 9, [mixPose(stand, crouch, 0.5), P({ hy: 24, lean: 8, LF: [16, 0], RF: [-17, 2], ra: -60, L: [10, -12], R: [14, -2], wp: 88 }), P({ hy: 21, lean: 12, LF: [17, 0], RF: [-19, 2], ra: -70, L: [10, -14], R: [15, -2], wp: 90, head: 10, face: "closed" }), P({ hy: 21, lean: 4, LF: [17, 0], RF: [-19, 2], ra: -70, L: [10, -14], R: [15, -1], wp: 90, head: -10, sway: 5 })]);
  else if (a.victory === "point") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, L: [6, -14], R: [-6, -14] }, { ...winBase, L: [29, 9], R: [-7, -13], lean: 6, ...S }, { ...winBase, hy: 42.6, L: [30, 12], R: [-7, -13], lean: 3, sway: 4 }]);
  else if (a.victory === "flex") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, hy: 38, lean: 12, L: [8, -20], R: [-8, -18] }, { ...winBase, L: [15, 9], R: [-13, 9], lean: -6, ...S }, { ...winBase, hy: 43, L: [14, 12], R: [-12, 12], lean: -8, ...S }]);
  else if (a.victory === "float") add("win", "hold", 9, [mixPose(stand, winBase, 0.6), { ...winBase, hy: 46, LF: [6, 5], RF: [-5, 3], ra: -30, L: [14, -8], R: [-10, -8], palmL: true, palmR: true }, { ...winBase, hy: 52, LF: [5, 12], RF: [-5, 9], la: -30, ra: -40, L: [21, 2], R: [-17, 2], palmL: true, palmR: true, head: -8, sway: 5 }, { ...winBase, hy: 54, LF: [5, 14], RF: [-5, 11], la: -30, ra: -40, L: [23, 6], R: [-19, 6], palmL: true, palmR: true, head: -10, face: "closed", sway: -3 }]);
  else add("win", "hold", 7, [mixPose(stand, winBase, 0.5), { ...winBase, hy: 38, lean: 8, R: [6, -14], L: [2, -18] }, { ...winBase, R: [7, 28], L: [3, -21], head: -10, ...S }, { ...winBase, hy: 43, R: [6, 29], L: [3, -21], head: -10, ...S }]);
  add("lose", "hold", 10, [mixPose(stand, crouch, 0.5), P({ hx: -3, hy: 24, lean: 26, head: 22, L: [6, -21], R: [2, -21], LF: [15, 0], RF: [-16, 2], ra: -60, face: "closed" }), P({ hx: -3, hy: 21, lean: 34, head: 30, L: [7, -20], R: [3, -20], LF: [15, 0], RF: [-18, 2], ra: -70, face: "closed" })]);
  const front = P({ front: true, hy: 41, lean: 0, L: [4, -22], R: [-4, -22], LF: [10, 0], RF: [-10, 0] });
  add("front", "loop", 9, wave(4, (s) => ({ ...front, hy: 40.6 + s * 0.8, L: [4 + s * 0.5, -22 + s], R: [-4 - s * 0.5, -22 + s], sway: s })));
  return out;
}
