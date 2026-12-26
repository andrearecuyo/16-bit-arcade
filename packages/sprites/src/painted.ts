import type { Appearance } from "@p1/shared";
import type { Layer } from "./body.ts";
import { STEP } from "./player1art.ts";
import type { Pose } from "./poses.ts";
import { rgb, type RGB, type Raster, type V } from "./raster.ts";
import { MAT, NAMES, TONES, colorsFor, lookFor } from "./wardrobe.ts";

/** Moves painted body parts with a pose. The parts come from the reference picture (scripts/cut-player1.py), restyled by wardrobe.ts. */

/** Picture pixels per sprite pixel. */
const SCALE = 7.5;
const LAYER_OF: Record<string, Layer> = { ink: "base", skin: "base", white: "clothing", mouth: "base", eye: "base", hair: "hair", top: "clothing", trim: "clothing", pants: "clothing", gloves: "clothing", boots: "clothing", jacket: "clothing", accent: "accessory", cape: "accessory", weapon: "accessory" };
const lum = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

const D = Math.PI / 180;
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const rot = (v: V, deg: number): V => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
/** Joints in the picture. */
const J = { pelvis: [560, 620], waist: [548, 572], neck: [534, 418], shFront: [596, 436], shBack: [470, 440], elbow: [673, 447], wrist: [788, 449], hipFront: [622, 632], kneeFront: [738, 742], ankleFront: [856, 860], hipBack: [506, 634], kneeBack: [372, 738], ankleBack: [274, 858], hairBack: [500, 350], hairFront: [600, 372], tail: [590, 598] } as const satisfies Record<string, V>;
const unit = (a: readonly number[], b: readonly number[]): V => [(b[0] - a[0]) / SCALE, (a[1] - b[1]) / SCALE];
const len = (v: V) => Math.hypot(v[0], v[1]);
const L = { thighF: len(unit(J.hipFront, J.kneeFront)), shinF: len(unit(J.kneeFront, J.ankleFront)), thighB: len(unit(J.hipBack, J.kneeBack)), shinB: len(unit(J.kneeBack, J.ankleBack)), upper: len(unit(J.shFront, J.elbow)), fore: len(unit(J.elbow, J.wrist)) };
export const ANKLE = 11.6;

/** The picture's own stance, for the idle pose. */
export const PAINTED_STAND = { hy: 35.2, lean: 3, L: [30.1, -2] as V, R: [1, -11] as V, LF: [38.5, 0] as V, RF: [-38, 0] as V, ra: 0, sway: 0 };

/** Two bones from a to b. Reaches the target even when it is a little too far away. `side` is the way the joint points. */
function bend(a: V, b: V, l1: number, l2: number, side: V): V {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)); if (d >= l1 + l2) return [a[0] + (dx * l1) / (l1 + l2), a[1] + (dy * l1) / (l1 + l2)];
  const e = Math.max(d, Math.abs(l1 - l2) + 0.5), q = (l1 * l1 - l2 * l2 + e * e) / (2 * e), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), n: V = [-dy / d, dx / d], s = n[0] * side[0] + n[1] * side[1] >= 0 ? 1 : -1;
  return [a[0] + (dx / d) * q + n[0] * h * s, a[1] + (dy / d) * q + n[1] * h * s];
}

export function drawPainted(r: Raster, a: Appearance, p: Pose, ox: number, oy: number, only?: ReadonlySet<Layer>) {
  const colors = colorsFor(a), look = lookFor(a), painted = new Uint8Array(r.w * r.h);
  /** Places a part: picture point `from` lands on `to`, turned by `deg`, scaled by `stretch` along direction `axis` (degrees, in the picture) and `fat` across it. */
  const place = (n: string, from: readonly number[], to: V, deg: number, stretch = 1, axis = 0, fat = 1) => {
    const t = look.parts[n]; if (!t) return;
    const plain = stretch === 1 && fat === 1, cx: number[] = [], cy: number[] = [];
    const fwd = (X: number, Y: number): V => { let v: V = [(X - from[0]) / SCALE, (from[1] - Y) / SCALE]; if (!plain) { v = rot(v, -axis); v = rot([v[0] * stretch, v[1] * fat], axis); } return add(to, rot(v, deg)); };
    for (const X of [t.x, t.x + t.w * STEP]) for (const Y of [t.y, t.y + t.h * STEP]) { const v = fwd(X, Y); cx.push(v[0]); cy.push(v[1]); }
    const x0 = Math.floor(ox + Math.min(...cx)) - 1, x1 = Math.ceil(ox + Math.max(...cx)) + 1, y0 = Math.floor(oy - Math.max(...cy)) - 1, y1 = Math.ceil(oy - Math.min(...cy)) + 1;
    // Screen to picture is linear: find the cell under the screen origin and the step per pixel each way.
    const cell = (x: number, y: number): V => { let v = rot([x - ox - to[0], oy - y - to[1]], -deg); if (!plain) { v = rot(v, -axis); v = rot([v[0] / stretch, v[1] / fat], axis); } return [(from[0] + v[0] * SCALE - t.x) / STEP, (from[1] - v[1] * SCALE - t.y) / STEP]; };
    const o = cell(0, 0), dx = cell(1, 0), dy = cell(0, 1), ax = dx[0] - o[0], ay = dx[1] - o[1], bx = dy[0] - o[0], by = dy[1] - o[1], smp = new Uint8Array(9), vote = new Float32Array(NAMES.length);
    for (let y = Math.max(0, y0); y <= Math.min(r.h - 1, oy + 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(r.w - 1, x1); x++) {
      let solid = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const X = x + i / 3, Y = y + j / 3, cX = Math.floor(o[0] + X * ax + Y * bx), cY = Math.floor(o[1] + X * ay + Y * by);
        if (cX >= 0 && cY >= 0 && cX < t.w && cY < t.h) { const k = t.cells[cY * t.w + cX]; if (k) smp[solid++] = k - 1; }
      }
      if (solid < 5) continue;
      // The commonest material wins, then the shade nearest to the average of its samples: crisp pixels, no blur.
      vote.fill(0); let m = 0; for (let n = 0; n < solid; n++) { const q = MAT[smp[n]]; vote[q] += NAMES[q] === "white" || NAMES[q] === "trim" ? 1.3 : 1; if (vote[q] > vote[m]) m = q; }
      let R = 0, G = 0, B = 0, c = 0; for (let n = 0; n < solid; n++) if (MAT[smp[n]] === m) { const q = colors[smp[n]]; R += q[0]; G += q[1]; B += q[2]; c++; }
      R /= c; G /= c; B /= c; let pick = 0, near = 1e9; if (c > 0) for (const k of TONES[m]) { const q = colors[k], e = (q[0] - R) ** 2 + (q[1] - G) ** 2 + (q[2] - B) ** 2; if (e < near) { near = e; pick = k; } }
      const mat = NAMES[m];
      const at = y * r.w + x;
      if (only && !only.has(LAYER_OF[mat])) { if (painted[at]) { painted[at] = 0; r.data[at * 4 + 3] = 0; } continue; }
      r.set(x, y, colors[pick]); painted[at] = 1;
    }
  };
  const angle = (v: V) => Math.atan2(v[1], v[0]) / D;
  /** A limb segment: picture joints j0-j1 onto a-b. */
  const bone = (n: string, j0: readonly number[], j1: readonly number[], s: V, e: V, fat = 1) => { const rest = unit(j0, j1), now: V = [e[0] - s[0], e[1] - s[1]]; place(n, j0, s, angle(now) - angle(rest), Math.max(0.72, Math.min(1.25, len(now) / len(rest))), angle(rest), fat); };

  const lift = Math.abs(p.rot) > 30 ? 7 : 8.1 + Math.max(0, Math.min(6, (p.hy - PAINTED_STAND.hy) * 0.9)), hip: V = [p.hx, p.hy + lift], tilt = p.rot - (p.lean - PAINTED_STAND.lean), pelvisTilt = p.rot - (p.lean - PAINTED_STAND.lean) * 0.35;
  const on = (j: readonly number[], deg: number, from: V = hip, o: readonly number[] = J.pelvis): V => add(from, rot(unit(o, j), deg));
  const waist = on(J.waist, pelvisTilt), body = (j: readonly number[]) => on([J.waist[0] + (j[0] - J.waist[0]) * look.torso, j[1]], tilt, waist, J.waist);
  const neck = on(J.neck, tilt, waist, J.waist), shF = body(J.shFront), shB = body(J.shBack), headTilt = p.rot + (tilt - p.rot) * 0.45 - p.head;

  // ---- legs ----
  const leg = (h: V, f: V, pitch: number, back: boolean) => {
    if (back) pitch = 0;
    const tall = rot([0, ANKLE], pitch), sole = Math.min(rot([12, -ANKLE], pitch)[1], rot([-4, -ANKLE], pitch)[1]), foot: V = Math.abs(p.rot) > 30 ? [f[0], f[1] + 5] : [f[0] - tall[0] * 0.2, f[1] + (pitch > 25 ? ANKLE * 0.7 : -sole)];
    const [l1, l2] = back ? [L.thighB, L.shinB] : [L.thighF, L.shinF], d = Math.hypot(foot[0] - h[0], foot[1] - h[1]), k = Math.min(1.2, d / (l1 + l2)), end: V = k < 1.2 ? foot : [h[0] + ((foot[0] - h[0]) / d) * (l1 + l2) * 1.2, h[1] + ((foot[1] - h[1]) / d) * (l1 + l2) * 1.2];
    const kn = bend(h, end, l1, l2, rot(back ? [-1, 0.3] : [1, 0.3], p.rot));
    if (back) { place("shoeBack", J.ankleBack, end, 0); bone("shinBack", J.kneeBack, J.ankleBack, kn, end, look.shin); bone("thighBack", J.hipBack, J.kneeBack, h, kn, look.leg); }
    else { place("shoeFront", J.ankleFront, end, pitch); bone("shinFront", J.kneeFront, J.ankleFront, kn, end, look.shin); bone("thighFront", J.hipFront, J.kneeFront, h, kn, look.leg); }
  };
  // Her rear foot points away from the opponent when planted wide, and forward in every other move.
  const planted = p.RF[1] < 2 && p.RF[0] - p.hx < -15 && p.ra > -25 && Math.abs(p.rot) < 30;
  const hF = on(J.hipFront, pelvisTilt), hB = on(J.hipBack, pelvisTilt), narrow = Math.min(1, Math.abs(p.LF[0] - p.RF[0]) / 50), mid = (hF[0] + hB[0]) / 2, squeeze = (h: V): V => [mid + (h[0] - mid) * (0.45 + 0.55 * narrow), h[1]];

  // ---- arms ----
  const gun = a.weapon === "cannon", both = a.weapon === "blades";
  /** A held weapon turns with the pose, a cannon is part of the arm. */
  const wield = (hand: V, dir: number, front = false) => { if (look.parts.weapon) place("weapon", [0, 0], hand, gun ? dir : (front && both && p.wp > 90 ? 62 : p.wp) + p.rot); };
  const arm = (s: V, h: V, palm: boolean, front: boolean, armed = false) => {
    // Hands raised overhead go either side of the head, elbows out, so the arms never cross the face.
    const high = h[1] > 12 && h[0] < 20 && Math.abs(p.rot) < 30; if (high) h = front ? [Math.max(h[0], 17), h[1]] : [Math.min(h[0], -17), h[1]];
    const t = add(s, rot([h[0] * 0.85, h[1] * 0.85], p.rot)), d = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1, max = L.upper + L.fore,
    // A hand too close to its own shoulder folds the arm into a lump, so it is held a little way out.
    min = max * 0.42, reach = Math.min(max, Math.max(min, d)), end: V = [s[0] + ((t[0] - s[0]) / d) * reach, s[1] + ((t[1] - s[1]) / d) * reach],
    // Elbows point down, and the rear one back, so they never stick up behind the head.
    el = bend(s, end, L.upper, L.fore, rot(high ? [front ? 1 : -1, -0.15] : front ? [0.15, -1] : [-0.6, -1], p.rot)), dir = angle([end[0] - el[0], end[1] - el[1]]);
    bone("armUpper", J.shFront, J.elbow, s, el, look.arm);
    if (armed && gun) { bone("armLower", J.elbow, J.wrist, el, end, look.arm); wield(end, dir); place("pad", J.shFront, add(s, rot([front ? 1.5 : -1, -0.5], tilt)), tilt, look.torso * 0.78, 0, look.torso * 0.78); return; }
    if (armed) { wield(add(end, rot([4.5, 0], dir)), dir, front); palm = false; }
    if (palm) place("palm", J.wrist, end, dir, look.hand, 0, look.hand); else place("fist", [398, 512], add(end, rot([-1, 0], dir)), dir - 90, look.hand, 0, look.hand);
    bone("armLower", J.elbow, J.wrist, el, end, look.arm);
    place("pad", J.shFront, add(s, rot([front ? 1.5 : -1, -0.5], tilt)), tilt - (front ? 10 : 0), look.torso * 0.78, 0, look.torso * 0.78);
  };

  const hang = (p.rot ? p.rot * 0.75 : headTilt * 0.35), crown = (j: readonly number[]) => on(j, headTilt, neck, J.neck);
  if (look.parts.wing) { const beat = p.sway * 1.4 + (p.hy > 43 ? 10 : 0); place("wing", [500, 440], add(shB, rot([5, 1], tilt)), tilt - 16 - beat, 0.86, 0, 0.86); place("wing", [500, 440], add(shB, rot([-2, 0], tilt)), tilt + 6 + beat); }
  place("cape", [540, 420], neck, p.rot * 0.75 + tilt * 0.3 - p.sway * 1.7, look.torso, 0, 1);
  if (a.jacket === "longcoat") place("coat", J.waist, waist, p.rot * 0.8 + tilt * 0.2 - p.sway * 1.2, look.torso);
  const cut = Math.max(0.55, Math.min(1.12, 0.5 + a.hair.length * 0.59)), at = (n: string, j: readonly number[], deg: number) => place(n, j, on(j, headTilt, neck, J.neck), deg);
  place("hairFront", J.hairFront, crown(J.hairFront), hang - p.sway * 1.1, cut, 90); place("hairBack", J.hairBack, crown(J.hairBack), hang - p.sway * 1.6, cut, 90);
  place("pony", [472, 314], crown([472, 314]), hang - p.sway * 3, cut, 70); at("bandTail", [480, 332], hang - p.sway * 3); place("scarfTail", [506, 420], neck, tilt * 0.4 + p.rot * 0.4 - p.sway * 2.4); place("hood", J.neck, neck, tilt, look.torso);
  // A rear-hand punch turns the shoulders: that arm then reaches from the front one.
  const turned = !p.guard && !p.front && p.R[0] > p.L[0] + 2 && Math.abs(p.rot) < 30, [fL, fP, bR, bP] = turned ? [p.R, p.palmR, p.L, p.palmL] : [p.L, p.palmL, p.R, p.palmR];
  // The weapon is in the rear hand, the cannon on the leading arm.
  const armed = !!look.parts.weapon, frontArmed = armed && (both || gun !== turned), rearArmed = armed && (both || gun === turned);
  // A rear hand held close to the body is the picture's raised fist.
  const guard = p.guard || (!p.front && !turned && !bP && Math.abs(p.rot) < 30 && bR[0] >= -1 && bR[0] < 14 && bR[1] > -9 && bR[1] < 9);
  const near = () => (guard && !(rearArmed && gun) ? (rearArmed ? wield(add(shB, rot(unit(J.shBack, [402, 478]), tilt)), 0) : 0, place("guardArm", J.shBack, shB, tilt + (p.guard ? (p.R[1] + 11) * 1.2 : 0), look.hand, 0, look.hand), place("pad", J.shFront, add(shB, rot([-1, 0], tilt)), tilt, look.torso * 0.78, 0, look.torso * 0.78)) : arm(shB, turned && bR[0] < 4 && bR[1] < 4 && bR[1] > -14 ? [-11, -10] : bR, bP, false, rearArmed)), behind = !guard && bR[0] < 0;
  if (behind) near();
  leg(squeeze(hF), p.LF, p.la, false); leg(squeeze(hB), p.RF, p.ra, planted);
  place("pelvis", J.pelvis, hip, pelvisTilt, look.torso);
  place("torso", J.waist, waist, tilt, look.torso);
  place("tasset", J.pelvis, hip, pelvisTilt - p.sway * 0.5, look.torso);
  place("tail", J.tail, on(J.tail, pelvisTilt), p.rot * 0.7 - p.sway * 2.2);
  place("capeTop", J.neck, neck, tilt, look.torso); place("scarf", J.neck, neck, tilt, look.torso);
  place(p.face === "hurt" || p.face === "closed" ? "headHurt" : p.face === "shout" ? "headShout" : "head", J.neck, neck, headTilt, look.head, 0, look.head);
  arm(shF, fL, fP, true, frontArmed);
  if (!behind) near();

  // Close the outline where a cut edge has none.
  if (!only) { const o = rgb("#0c070c"), rim: number[] = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = y * r.w + x; if (painted[i]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, n = Y * r.w + X; if (X >= 0 && Y >= 0 && X < r.w && Y < r.h && painted[n] && lum([r.data[n * 4], r.data[n * 4 + 1], r.data[n * 4 + 2]]) > 34) { rim.push(i); break; } } } for (const i of rim) r.set(i % r.w, Math.floor(i / r.w), o); }
}
