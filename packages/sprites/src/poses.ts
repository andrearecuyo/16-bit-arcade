import { FIGHTERS, type Act, type Appearance, type Archetype, type MoveId } from "@p1/shared";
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
}
const P = (o: Partial<Pose>): Pose => ({ hx: 0, hy: 39, lean: 8, head: 0, L: [16, -3], R: [13, -5], LF: [15, 0], RF: [-14, 0], la: 0, ra: 0, rot: 0, sway: 0, face: "calm", open: 0, palmL: false, palmR: false, front: false, guard: false, ...o });
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V, b: V, t: number): V => [mixN(a[0], b[0], t), mixN(a[1], b[1], t)];
export function mixPose(a: Pose, b: Pose, t: number, o: Partial<Pose> = {}): Pose {
  return { hx: mixN(a.hx, b.hx, t), hy: mixN(a.hy, b.hy, t), lean: mixN(a.lean, b.lean, t), head: mixN(a.head, b.head, t), L: mixV(a.L, b.L, t), R: mixV(a.R, b.R, t), LF: mixV(a.LF, b.LF, t), RF: mixV(a.RF, b.RF, t),
    la: mixN(a.la, b.la, t), ra: mixN(a.ra, b.ra, t), rot: mixN(a.rot, b.rot, t), sway: mixN(a.sway, b.sway, t), face: t < 0.5 ? a.face : b.face, open: mixN(a.open, b.open, t), palmL: t < 0.5 ? a.palmL : b.palmL, palmR: t < 0.5 ? a.palmR : b.palmR, front: a.front, guard: t < 0.5 ? a.guard : b.guard, ...o };
}

export type AnimName = Act | "front";
export interface Anim { name: AnimName; frames: Pose[]; mode: "loop" | "once" | "hold" | "attack"; /** ticks per frame */ every: number; /** attack split: startup, active, recovery frames */ split?: [number, number, number] }

/** The look decides stance and victory pose. The fighting style decides which special is animated. */
export function buildAnims(a: Appearance, kind: Archetype): Anim[] {
  const special = FIGHTERS[kind].special.kind;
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
  attack("hp", stand, P({ hx: -5, hy: 37, lean: -8, L: [14, 2], R: [-13, -5], LF: [13, 0], RF: [-17, 0] }), P({ hx: 14, hy: 35, lean: 27, R: [32, 0], L: [-5, -9], LF: [28, 0], RF: [-17, 0], ra: -32, open: 1, ...S }));
  attack("lk", stand, P({ hx: 1, hy: 40, lean: 0, LF: [13, 17], la: 10, RF: [-6, 0] }), P({ hx: 5, hy: 40, lean: -8, LF: [46, 32], la: 62, RF: [-5, 0], L: [8, -8], R: [9, 2] }));
  attack("hk", stand, P({ hx: 3, hy: 40, lean: 4, RF: [2, 24], ra: -10, LF: [6, 0], L: [13, 2], R: [-6, -8] }), P({ hx: 11, hy: 41, lean: -27, RF: [54, 66], ra: 75, LF: [6, 0], L: [-4, -12], R: [-13, -7], ...S }));
  attack("clp", crouch, { ...crouch, L: [5, -2] }, { ...crouch, hx: 3, lean: 24, L: [30, -1], LF: [17, 0] });
  attack("chp", crouch, { ...crouch, hy: 19, lean: 30, R: [2, -14], hx: 0 }, P({ hx: 9, hy: 43, lean: -2, R: [11, 29], L: [-8, -10], LF: [15, 0], RF: [-7, 0], ra: -45, head: -18, ...S }), { back: crouch });
  attack("clk", crouch, { ...crouch, LF: [12, 5] }, { ...crouch, hx: -4, lean: 4, LF: [39, 4], la: 25, R: [-6, -10] });
  attack("chk", crouch, { ...crouch, hy: 19, RF: [-6, 5], lean: 32 }, { ...crouch, hx: 3, hy: 17, lean: -20, RF: [48, 3], ra: 20, LF: [-6, 0], L: [4, -10], R: [-15, -13], ...S });
  attack("jp", airP, { ...airP, R: [-10, 9], lean: 4 }, { ...airP, R: [27, -17], lean: 30, L: [-8, -4], LF: [6, 18], RF: [-10, 13], ...S }, { back: airP });
  attack("jk", airP, { ...airP, RF: [4, 26], ra: 0, lean: 2 }, { ...airP, RF: [41, 17], ra: 38, LF: [4, 25], la: -20, lean: -10, L: [6, -8], R: [-11, 0], ...S }, { back: airP });

  // Specials: eight frames, each with its own body language.
  if (special === "quake") {
    const up = P({ hy: 42, lean: -12, L: [7, 27], R: [4, 28], LF: [13, 0], RF: [-13, 0], head: -12 }), slam = P({ hx: 10, hy: 20, lean: 48, L: [24, -19], R: [22, -21], LF: [26, 0], RF: [-17, 0], ra: -30, ...S });
    add("sp", "attack", 0, [mixPose(stand, up, 0.45), mixPose(stand, up, 0.8), up, mixPose(up, slam, 0.6, S), slam, { ...slam, hy: 19 }, mixPose(slam, stand, 0.4), mixPose(slam, stand, 0.8)], [4, 2, 2]);
  } else if (special === "inferno") {
    const dip = { ...crouch, R: [0, -14] as V, lean: 32 }, rise = P({ hx: 4, hy: 48, lean: -4, R: [9, 30], L: [-9, -11], LF: [12, 24], la: -10, RF: [-6, 6], ra: -55, head: -22, ...S });
    add("sp", "attack", 0, [mixPose(stand, dip, 0.7), dip, rise, { ...rise, RF: [-8, 9], sway: 8 }, { ...rise, LF: [9, 19], sway: 5 }, { ...rise, R: [2, 28], sway: 8 }, mixPose(rise, airP, 0.6), { ...airP, sway: 8 }], [2, 4, 2]);
  } else if (special === "void") {
    const draw = P({ hx: -4, hy: 31, lean: 24, L: [4, -12], R: [-11, -9], LF: [17, 0], RF: [-19, 0] }), slash = P({ hx: 15, hy: 33, lean: 30, R: [31, 3], L: [-13, 3], LF: [30, 0], RF: [-19, 0], ra: -35, open: 1, ...S });
    add("sp", "attack", 0, [mixPose(stand, draw, 0.6), draw, { ...draw, hy: 29 }, mixPose(draw, slash, 0.35), slash, { ...slash, R: [29, -14] }, mixPose(slash, stand, 0.45), mixPose(slash, stand, 0.8)], [4, 2, 2]);
  } else {
    const gather = P({ hx: -5, hy: 33, lean: 4, L: [1, -15], R: [-9, -12], LF: [20, 0], RF: [-21, 0], open: 1, palmL: true, palmR: true }), launch = P({ hx: 9, hy: 34, lean: 20, L: [31, 1], R: [-3, -12], LF: [27, 0], RF: [-21, 0], ra: -20, open: 1, palmL: true, ...S, ...(own ? { lean: 9, L: [33, 0] as V, RF: [-33, 0] as V, LF: [42, 0] as V, ra: 0, guard: true } : {}) });
    add("sp", "attack", 0, [mixPose(stand, gather, 0.55), gather, { ...gather, hy: 31, lean: 0 }, { ...gather, hy: 32, R: [-11, -10], L: [-1, -13], face: "shout" }, launch, { ...launch, hx: 7, lean: 15 }, mixPose(launch, stand, 0.4), mixPose(launch, stand, 0.8)], [4, 2, 2]);
  }

  const H: Partial<Pose> = { face: "hurt" };
  add("hit", "hold", 5, [P({ hx: -5, hy: 38, lean: -20, head: -24, L: [12, -9], R: [-5, -11], sway: 6, ...H }), P({ hx: -7, hy: 36, lean: -14, head: -10, L: [10, -12], R: [2, -13], ...H }), mixPose(P({ hx: -4, lean: 0, ...H }), stand, 0.5, H)]);
  add("chit", "hold", 6, [{ ...crouch, lean: -6, head: -22, hx: -7, L: [10, -8], R: [-5, -9], ...H }, { ...crouch, lean: 6, hx: -4, ...H }]);
  const fly = P({ hx: 0, hy: 30, lean: 6, rot: 52, head: -14, L: [8, 14], R: [-6, 15], LF: [22, 8], RF: [12, 0], sway: -7, ...H });
  const lie = P({ hx: 6, hy: 8, lean: 0, rot: 88, head: 4, L: [-9, 15], R: [11, 12], LF: [48, 4], RF: [47, 0], la: 70, ra: 70, face: "closed" });
  add("air", "hold", 8, [mixPose(P({ hx: -6, lean: -18, ...H }), fly, 0.5, H), fly, { ...fly, rot: 74, hy: 24, LF: [30, 20], RF: [20, 9] }]);
  add("down", "hold", 6, [{ ...lie, hy: 12, LF: [46, 12], face: "hurt" }, lie]);
  add("getup", "hold", 7, [{ ...lie, rot: 40, hy: 15, LF: [30, 0], RF: [20, 0], la: 0, ra: 0, R: [-12, -14], ...H }, { ...crouch, hy: 19, lean: 38, L: [11, -18] }, mixPose(crouch, stand, 0.5)]);
  add("ko", "hold", 8, [fly, { ...fly, rot: 80, hy: 18, LF: [32, 18], RF: [24, 8] }, { ...lie, hy: 11, LF: [46, 11] }, lie]);
  add("dizzy", "loop", 9, wave(4, (s, c) => P({ hx: s * 4, hy: 35, lean: s * 9, head: 16 + c * 8, L: [6, -22], R: [-1, -23], LF: [13, 0], RF: [-12, 0], face: "closed", sway: -s * 5 })));

  const winBase = P({ hy: 42, lean: 0, LF: [9, 0], RF: [-9, 0] });
  if (a.victory === "arms") add("win", "hold", 7, [mixPose(stand, winBase, 0.6), { ...winBase, L: [9, 14], R: [-5, 14] }, { ...winBase, L: [10, 26], R: [-10, 26], ...S }, { ...winBase, hy: 43, L: [9, 28], R: [-11, 28], ...S }]);
  else if (a.victory === "crossed") add("win", "hold", 8, [mixPose(stand, winBase, 0.6), { ...winBase, L: [6, -12], R: [8, -13] }, { ...winBase, L: [-3, -9], R: [12, -10] }, { ...winBase, hy: 42.6, L: [-3, -9], R: [12, -10], head: -7, sway: 4 }]);
  else add("win", "hold", 7, [mixPose(stand, winBase, 0.5), { ...winBase, hy: 38, lean: 8, R: [6, -14], L: [2, -18] }, { ...winBase, R: [7, 28], L: [3, -21], head: -10, ...S }, { ...winBase, hy: 43, R: [6, 29], L: [3, -21], head: -10, ...S }]);
  add("lose", "hold", 10, [mixPose(stand, crouch, 0.5), P({ hx: -3, hy: 24, lean: 26, head: 22, L: [6, -21], R: [2, -21], LF: [15, 0], RF: [-16, 2], ra: -60, face: "closed" }), P({ hx: -3, hy: 21, lean: 34, head: 30, L: [7, -20], R: [3, -20], LF: [15, 0], RF: [-18, 2], ra: -70, face: "closed" })]);
  const front = P({ front: true, hy: 41, lean: 0, L: [4, -22], R: [-4, -22], LF: [10, 0], RF: [-10, 0] });
  add("front", "loop", 9, wave(4, (s) => ({ ...front, hy: 40.6 + s * 0.8, L: [4 + s * 0.5, -22 + s], R: [-4 - s * 0.5, -22 + s], sway: s })));
  return out;
}
