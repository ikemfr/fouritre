// Built-in 3D models. No files: every model is a set of smooth parts written as formulas,
//   part = rings of points (u goes around, v along the part), and most of them also depend on the time.
// Space: x to the viewer's right, y up, z towards the viewer. Colours are given per point.
import { TAU } from './fourier.js';
import { BoneRig, motionDur } from './meshio.js';

const { sin, cos, PI, abs, max, min, sqrt, floor, hypot, pow, sign } = Math;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, step = (a, b, x) => ease((x - a) / (b - a));
const C = (h) => [0, 2, 4].map(i => parseInt(h.slice(i + 1, i + 3), 16) / 255);
const hsl = (h, s, l) => [0, 8, 4].map(n => { const k = (n + h * 12) % 12; return l - s * min(l, 1 - l) * max(-1, min(k - 3, 9 - k, 1)); });
const rotX = (p, a) => { const c = cos(a), s = sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const rotY = (p, a) => { const c = cos(a), s = sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotZ = (p, a) => { const c = cos(a), s = sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
/** piecewise curve through [x, y] pairs (smooth) */
const curve = (pts) => (x) => {
  let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
  const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], m = (j) => (j <= 0 || j >= pts.length - 1 ? 0 : (pts[j + 1][1] - pts[j - 1][1]) / (pts[j + 1][0] - pts[j - 1][0]));
  const h = x1 - x0, t = clamp((x - x0) / h), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m(i + 1);
};
/** smooth path through 3D points, x in 0..1 */
const path = (P) => { const k = P.length - 1, c = [0, 1, 2].map(a => curve(P.map((p, i) => [i / k, p[a]]))); return (x) => c.map(f => f(x)); };
const hash = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), a = ease(x - i), b = ease(y - j), c = ease(z - k), h = (p, q, r) => hash(i + p, j + q, k + r); return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), a), mix(h(0, 1, 0), h(1, 1, 0), a), b), mix(mix(h(0, 0, 1), h(1, 0, 1), a), mix(h(0, 1, 1), h(1, 1, 1), a), b), c); };
const rounded = (v, k = .5) => pow(max(0, 1 - pow(abs(2 * v - 1), 2 / k)), k / 2 * 1.0001); // 0 at both ends

/** Collects parts and turns them into an indexed mesh with colours. q: how finely (1 = normal). */
class Kit {
  constructor(q = 1) { this.q = q; this.parts = []; this.nv = 0; this.mo = ''; this.T = null; }
  /** ring(v, t) -> (u) -> [x, y, z]; col: rgb or (u, v) -> rgb; bw(u, v) -> [[bone, weight], ...] */
  part(o) {
    if (this.T) { const T = this.T, f = o.ring; o = { ...o, ring: (v, t) => { const g = f(v, t); return (u) => T(g(u), t); } }; }
    const nu = o.exact ? o.nu : max(6, round2((o.nu || 20) * this.q)), nv = o.exact ? o.nv : max(1, Math.round((o.nv || 12) * (this.q < 1 ? .85 : 1)));
    this.parts.push({ ...o, nu, nv, base: this.nv }); this.nv += nu * (nv + 1); return this;
  }
  /** parts added inside go(): moved together by T(point, t) */
  group(T, go) { const old = this.T; this.T = old ? (p, t) => old(T(p, t), t) : T; go(); this.T = old; return this; }
  /** tube around the path c(v, t); r(v, t) -> radius or [sideways, upwards]; up: which way is "upwards"; sq > 1: squarer */
  tube({ c, r, up = [0, 1, 0], sq = 1, bump, roll = 0, ...o }) {
    const e = 1e-3, sp = sq === 1 ? (x) => x : (x) => sign(x) * pow(abs(x), 1 / sq);
    return this.part({ ...o, ring: (v, t) => {
      const p = c(v, t), T = nrm(sub(c(min(1, v + e), t), c(max(0, v - e), t))), U = typeof up === 'function' ? up(v, t) : up;
      let s = cross(U, T); if (hypot(...s) < 1e-3) s = cross([1, 0, 0], T); s = nrm(s); const n = cross(T, s), rr = r(v, t), a = rr.length ? rr[0] : rr, b = rr.length ? rr[1] : rr;
      return (u) => { const A = u * TAU + roll, k = bump ? bump(u, v, t) : 1, x = sp(cos(A)) * a * k, y = sp(sin(A)) * b * k; return [p[0] + s[0] * x + n[0] * y, p[1] + s[1] * x + n[1] * y, p[2] + s[2] * x + n[2] * y]; };
    } });
  }
  /** ellipsoid; at(t) or fixed centre; turn(p, t): rotation about the centre; bump(dir) -> scale */
  ball({ at, r, turn, bump, ...o }) {
    const R = r.length ? r : [r, r, r];
    return this.part({ nu: 20, nv: 12, ...o, ring: (v, t) => {
      const c = typeof at === 'function' ? at(t) : at, y = cos(PI * v), s = sin(PI * v), k = typeof r === 'function' ? r(t) : 1, RR = typeof r === 'function' ? [k, k, k] : R;
      return (u) => { let p = [s * sin(u * TAU), y, s * cos(u * TAU)]; const b = bump ? bump(p) : 1; p = [p[0] * RR[0] * b, p[1] * RR[1] * b, p[2] * RR[2] * b]; if (turn) p = turn(p, t); return add(c, p); };
    } });
  }
  /** straight-sided block: rings given as rows [half width x, y, half depth z, (dx, dz)] from bottom to top; corners stay sharp */
  block({ rows, at = [0, 0, 0], turn, m = 3, shape, ...o }) {
    const n = 4 * m;
    return this.part({ ...o, exact: true, nu: n, nv: rows.length - 1, ring: (v, t) => {
      const R = rows[Math.round(v * (rows.length - 1))], c = typeof at === 'function' ? at(t) : at;
      return (u) => {
        const k = ((u * n) % n + n) % n, side = floor(k / m), f = (k - side * m) / m * 2 - 1, sx = [f, 1, -f, -1][side], sz = [1, -f, -1, f][side];
        let p = [sx * R[0] + (R[3] || 0), R[1], sz * R[2] + (R[4] || 0)]; if (shape) p = shape(p, sx, sz, v, t); if (turn) p = turn(p, t); return add(c, p);
      };
    } });
  }
  /** flat coloured patch: rings shrinking to the middle; f(x, y, t) places the unit disc in space */
  disc({ f, rings = 3, ...o }) { return this.part({ nu: 20, ...o, nv: rings, ring: (v, t) => (u) => f((1 - v) * cos(u * TAU), (1 - v) * sin(u * TAU), t) }); }

  eval(t, out) {
    for (const p of this.parts) { let k = 3 * p.base; for (let j = 0; j <= p.nv; j++) { const f = p.ring(j / p.nv, t); for (let i = 0; i < p.nu; i++) { const q = f(i / p.nu); out[k++] = q[0]; out[k++] = q[1]; out[k++] = q[2]; } } }
    return out;
  }
  /** motions: { name: seconds } ; every motion runs t from 0 to 1 */
  model(motions, extra = {}) {
    const n = this.nv, V = this.eval(0, new Float32Array(3 * n)), vc = new Float32Array(3 * n), F = [];
    for (const p of this.parts) {
      const { nu, nv, base, col = [1, 1, 1] } = p;
      for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const c = typeof col === 'function' ? col(i / nu, j / nv, 3 * (base + j * nu + i), V) : col, k = 3 * (base + j * nu + i); vc[k] = c[0]; vc[k + 1] = c[1]; vc[k + 2] = c[2]; }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * nu + i, b = base + j * nu + (i + 1) % nu; F.push(a, b, b + nu, a, b + nu, a + nu); }
    }
    const m = { V, F: new Uint32Array(F), flipZ: true, front: 1, col: { vc, ready: true }, parts: this.parts.map(({ base, nu, nv, long, dense }) => ({ base, nu, nv, long, dense })), rig: null, anims: [], names: [], ...extra };
    if (motions) {
      const buf = new Float32Array(3 * n); let last = null;
      m.rig = m.rig || {}; m.motions = m.motions || Object.keys(motions);
      m.own = m.own || { dur: motions, pose: (name, time, ids, out) => {
        if (!motions[name]) return false;
        this.mo = name; if (last !== name + time) { this.eval((time / motions[name]) % 1, buf); last = name + time; }
        for (const v of ids) { out[3 * v] = buf[3 * v]; out[3 * v + 1] = buf[3 * v + 1]; out[3 * v + 2] = buf[3 * v + 2]; }
        return true;
      } };
    }
    return m;
  }
}
const round2 = (x) => 2 * Math.round(x / 2);

// ---------------------------------------------------------------- girl
let swing = 4; // how often hair and skirt swing within one motion
function girl(q) {
  const K = new Kit(q), bones = [], B = (name, parent, pos) => { bones.push({ name, parent, pos }); return bones.length - 1; };
  const center = B('センター', -1, [0, .6, 0]), upper = B('上半身', center, [0, .64, 0]), neck = B('首', upper, [0, .93, 0]), head = B('頭', neck, [0, .97, .01]);
  const SH = [.125, .865, 0], EL = [.262, .735, 0], WR = [.392, .612, 0];
  const limb = (s, n) => { const m = (p) => [s * p[0], p[1], p[2]]; const a = B(n + '腕', upper, m(SH)), e = B(n + 'ひじ', a, m(EL)), w = B(n + '手首', e, m(WR)); return [a, e, w]; };
  const leg = (s, n) => { const a = B(n + '足', center, [s * .072, .56, 0]), k = B(n + 'ひざ', a, [s * .076, .31, .005]), f = B(n + '足首', k, [s * .078, .075, 0]); return [a, k, f]; };
  const AL = limb(1, '左'), AR = limb(-1, '右'), LL = leg(1, '左'), LR = leg(-1, '右');
  const on = (b) => () => [[b, 1]], SK = C('#ffdcc6'), SK2 = C('#ff9f8f'), HA = C('#ff9d4d'), HB = C('#ffd08a'), HD = C('#e0702c'), NV = C('#3f63c8'), WH = C('#fdfbff'), RD = C('#f0455c'), IR = C('#1c8fb0'), IR2 = C('#7ff0e0'), DK = C('#4a2a2e');
  // ---- head: half ellipsoid below narrows to a small chin
  const HY = 1.165, Ry = .215, half = (y) => { const k = (y - HY) / Ry; return { k: sqrt(max(0, 1 - k * k)), sx: .222 * (k < 0 ? 1 - .3 * pow(-k, 1.7) : 1), sz: .205 * (k < 0 ? 1 - .12 * k * k : 1), zc: .012 + (k < 0 ? .022 * k * k : 0) }; };
  const face = (x, y, off = .004) => { const h = half(y), z = h.sz * sqrt(max(0, h.k * h.k - (x / h.sx) ** 2)) + h.zc; return [x * (1 + off * .5), y, z + off]; };
  K.part({ nu: 36, nv: 22, bw: on(head), col: (u, v, k, V) => { const x = V[k], y = V[k + 1], z = V[k + 2], b = z > 0 ? Math.exp(-(((abs(x) - .118) / .038) ** 2) - (((y - 1.095) / .02) ** 2)) : 0; return mix3(SK, SK2, .75 * b); },
    ring: (v) => { const y = HY + Ry * cos(PI * v), h = half(y); return (u) => { const a = u * TAU, n = Math.exp(-((sin(a) / .1) ** 2) - (((y - 1.108) / .014) ** 2)) * (cos(a) > 0 ? .012 : 0); return [h.sx * h.k * sin(a), y, h.sz * h.k * cos(a) + h.zc + n]; }; } });
  // ---- eyes (they blink twice in a loop)
  const blink = (t) => { const f = (c) => max(0, 1 - abs(((t - c + 1.5) % 1) - .5) / .022); return 1 - .93 * max(f(.3), f(.36) * 0, f(.82)); };
  for (const s of [1, -1]) {
    const ex = .092 * s, ey = 1.142, eye = (w, h, dx, dy, off, sk = 0) => (x, y, t) => { const b = blink(t), yy = ey - .058 + (dy + .058 + y * h) * b; return face(ex + dx * s + (x * w + sk * y) * s, yy, off); };
    K.disc({ f: eye(.049, .058, 0, 0, .003), rings: 2, nu: 22, bw: on(head), col: WH, dense: .6 });
    K.disc({ f: eye(.037, .053, -.004, -.001, .007), rings: 5, nu: 24, bw: on(head), dense: 1.6, col: (u, v) => { const y = (1 - v) * sin(u * TAU); return v > .55 && v < .99 ? mix3(DK, IR, .25) : v < .12 ? mix3(IR, DK, .55) : mix3(IR, IR2, clamp(.45 - y * .75)); } });
    K.disc({ f: eye(.013, .016, -.017, .022, .0105), rings: 2, nu: 12, bw: on(head), col: WH });
    K.disc({ f: eye(.007, .009, .012, -.024, .0105), rings: 1, nu: 10, bw: on(head), col: WH });
    // lashes and brow
    const lash = (v, t) => { const b = blink(t), a = mix(2.95, .12, v), y = ey + (sin(a) * .06 + .002) * mix(-.75, 1, b) - (1 - b) * .012; return face(ex + cos(a) * .054 * s * (v > .8 ? 1 + (v - .8) * .6 : 1), y + (v > .85 ? (v - .85) * .05 : 0), .008); };
    K.tube({ c: lash, r: (v) => .0035 + .0075 * pow(sin(PI * min(1, v * .85 + .1)), .8), up: [0, 0, 1], nu: 8, nv: 12, bw: on(head), col: DK, long: 4 });
    K.tube({ c: (v, t) => face(ex + mix(-.036, .045, v) * s, ey + .096 + .013 * sin(PI * v) - .006 * v, .006), r: (v) => .0018 + .0042 * sin(PI * v), up: [0, 0, 1], nu: 6, nv: 8, bw: on(head), col: HD, long: 3 });
  }
  // mouth: open smile
  K.disc({ f: (x, y) => face(x * .036, 1.068 + (y > 0 ? y * .003 : y * .034 * (1 - .15 * x * x)) + .009 * x * x, .005), rings: 3, nu: 18, bw: on(head), dense: 1.4, col: (u, v) => (sin(u * TAU) * (1 - v) < -.35 ? C('#ff8d94') : C('#c23a48')) });
  // ---- hair: a cap with fringe, back and side locks
  const cap = (y0) => { const k = (y0 - HY) / .25; return sqrt(max(0, 1 - k * k)); };
  K.part({ nu: 48, nv: 16, bw: on(head), dense: 1.15, col: (u, v) => { const a = abs(u < .5 ? u : 1 - u) * 2, g = Math.exp(-(((v - mix(.5, .4, a)) / .055) ** 2)); return mix3(mix3(HA, HD, step(.55, 1, v) * .55 + .18 * (.5 + .5 * cos(u * TAU * 16))), HB, .85 * g); },
    ring: (v) => (u) => {
      const a = (u - .5) * TAU, f = abs(a) / PI; // f = 0 at the back, 1 in front
      const front = step(.52, .74, f), teeth = abs((((1 - f) * 7.5) % 1) - .5) * 2;
      const hem = mix(.955 + .012 * cos(a * 9), 1.205 - .055 * teeth * (1 - step(.93, 1, f) * .4), front), y = mix(HY + .245, hem, pow(v, 1.15)), k = cap(max(y, HY - .02)), g = 1 + .022 * cos(a * 16) * step(.15, .6, v), lift = 1 + .03 * front * v;
      const taper = y < HY ? 1 - .2 * step(HY, .96, y) : 1;
      return [.245 * k * g * taper * lift * sin(a + PI) * (1 - .02 * v), y, -.004 - .232 * k * g * taper * lift * cos(a)];
    } });
  for (const s of [1, -1]) {
    // side lock in front of the ear
    K.tube({ c: (v, t) => [s * (.2 + .012 * sin(PI * v) - .03 * v), 1.2 - .235 * v, .105 - .01 * v + .012 * sin(TAU * (t * swing - v * .4)) * v], r: (v) => [.032 * (1 - pow(v, 3)) + .002, .018 * (1 - pow(v, 3)) + .002], up: [1, 0, 0], nu: 12, nv: 10, bw: on(head), col: (u, v) => mix3(HA, HD, v * .7) });
    // twin tail: starts at a ribbon, swings after the steps
    const tail = (v, t) => { const w = v * v; return [s * (.215 + .15 * sin(PI * min(1, v * .72)) + .02 * v) + .06 * w * sin(TAU * (t * swing - v * .35)), 1.245 + .035 * sin(PI * min(1, v * 2)) - .52 * v + .02 * w * cos(TAU * t * 2 * swing), -.045 - .05 * sin(PI * v) + .035 * w * sin(TAU * (t * swing - .2 - v * .4))]; };
    K.tube({ c: tail, r: (v) => { const k = .022 + .062 * pow(sin(PI * pow(clamp(v * .97 + .03), .62)), .9); return [k * (v > .97 ? .4 : 1), k * .82 * (v > .97 ? .4 : 1)]; }, up: [0, 0, 1], nu: 22, nv: 26, bw: on(head), bump: (u, v) => 1 + .08 * cos(u * TAU * 6 + v * 5) * step(.1, .4, v), col: (u, v) => mix3(mix3(HA, HD, step(.45, 1, v) * .8 + .15 * (.5 + .5 * cos(u * TAU * 6 + v * 5))), HB, .7 * Math.exp(-(((v - .27) / .06) ** 2))) });
    // ribbon
    for (const d of [1, -1]) {
      K.tube({ c: (v, t) => [s * (.236 + (d > 0 ? .075 : .055) * v), 1.264 + d * (.012 + .085 * v) + .006 * v * sin(TAU * t * swing), .012 + .016 * sin(PI * v)], r: (v) => [.01 + .04 * sin(PI * min(1, .12 + v * .8)), .014], up: [0, 0, 1], nu: 14, nv: 9, bw: on(head), dense: 1.3, col: (u, v) => mix3(RD, C('#ff8c9c'), .5 * v) });
      K.tube({ c: (v, t) => [s * (.24 + (d > 0 ? .055 : .015) * v), 1.258 - .1 * v, .012 - .01 * v + .012 * v * sin(TAU * (t * swing + .1 * d))], r: (v) => [.007 + .011 * v, .006], up: [0, 0, 1], nu: 8, nv: 6, bw: on(head), col: RD });
    }
    K.ball({ at: [s * .24, 1.264, .018], r: [.018, .021, .02], nu: 10, nv: 6, bw: on(head), col: C('#c92f47') });
  }
  // cowlick
  K.tube({ c: (v, t) => [.01 + .075 * sin(v * 2.1) + .008 * v * sin(TAU * t * swing), 1.395 + .085 * sin(v * 2.5), -.01 + .05 * v], r: (v) => .013 * (1 - v) + .0015, up: [0, 0, 1], nu: 8, nv: 10, bw: on(head), col: HA });
  // ---- body: sailor top, collar, scarf, pleated skirt
  K.tube({ c: (v) => [0, mix(.9, .975, v), .004], r: () => .042, up: [0, 0, 1], nu: 14, nv: 4, bw: (u, v) => [[neck, v], [upper, 1 - v]], col: SK });
  const bw = curve([[0, .1], [.25, .094], [.6, .112], [.85, .108], [1, .045]]), bd = curve([[0, .078], [.25, .074], [.6, .09], [.85, .078], [1, .045]]);
  K.tube({ c: (v) => [0, mix(.6, .925, v), 0], r: (v) => [bw(v), bd(v)], up: [0, 0, 1], nu: 28, nv: 16, bw: (u, v) => { const w = step(.05, .4, v); return [[upper, w], [center, 1 - w]]; }, col: (u, v) => (v < .1 ? NV : WH) });
  K.part({ nu: 32, nv: 6, bw: on(upper), dense: 1.2, col: (u, v) => (v > .62 && v < .85 ? WH : NV), ring: (v) => (u) => { const a = u * TAU, fr = max(0, cos(a)), bk = max(0, -cos(a)), r = mix(.052, .132, v), y = .925 - .055 * v - .07 * v * fr * fr - .075 * v * step(.35, .9, bk); return [r * sin(a) * (1 - .15 * fr * v), y, r * cos(a) * .8 + .012 * fr]; } });
  K.ball({ at: [0, .82, .098], r: [.018, .018, .014], nu: 10, nv: 6, bw: on(upper), col: C('#c92f47') });
  for (const s of [1, -1]) {
    K.tube({ c: (v) => [s * (.012 + .062 * v), .822 + .016 * sin(PI * v), .1 - .016 * v], r: (v) => [.009 + .02 * sin(PI * min(1, .1 + v * .8)), .009], up: [0, 0, 1], nu: 10, nv: 6, bw: on(upper), col: RD, roll: PI / 2 });
    K.tube({ c: (v, t) => [s * (.008 + .026 * v), .812 - .1 * v, .102 - .006 * v + .012 * v * sin(TAU * (t * swing + .2 * s))], r: (v) => [.008 + .013 * v, .006], up: [0, 0, 1], nu: 8, nv: 6, bw: on(upper), col: RD });
  }
  const skirt = (v, t) => (u) => { const a = u * TAU, r = mix(.098, .205, pow(v, .8)), pl = 1 + .075 * v * cos(a * 14), sw = .016 * v * v * sin(TAU * (t * swing) + a), lift = .02 * v * v * cos(TAU * t * 2 * swing); return [r * pl * sin(a) + sw * 1.5, mix(.655, .435, v) + lift + .01 * v * cos(a * 14), r * pl * cos(a) * .92 + sw]; };
  K.part({ nu: 56, nv: 10, bw: on(center), dense: 1.1, ring: skirt, col: (u, v) => (v > .8 && v < .93 ? WH : mix3(NV, C('#2c478f'), .5 + .5 * cos(u * TAU * 14))) });
  // ---- arms, hands
  for (const [s, [a, e, w]] of [[1, AL], [-1, AR]]) {
    const P = [SH, EL, WR].map(p => [s * p[0], p[1], p[2]]), dir = nrm(sub(P[2], P[1])), sleeve = path([add(P[0], [-s * .045, .012, 0]), mix3(P[0], P[1], .3), mix3(P[0], P[1], .78)]);
    K.tube({ c: path([P[0], P[1], P[2]]), r: (v) => mix(.036, .025, v), up: [0, 0, 1], nu: 14, nv: 16, bw: (u, v) => { const k = step(.38, .62, v); return [[a, 1 - k], [e, k]]; }, col: SK });
    K.tube({ c: sleeve, r: (v) => (.03 + .034 * sin(PI * min(1, .1 + v * .72)) + (v > .9 ? .003 : 0)) * sqrt(min(1, v * 7 + .01)), up: [0, 0, 1], nu: 20, nv: 10, bw: (u, v) => [[a, step(-.2, .22, v)], [upper, 1 - step(-.2, .22, v)]], col: (u, v) => (v > .82 ? NV : WH) });
    const at = (d, f, b) => add(add(add(P[2], mul(dir, d)), [0, 0, f]), mul(nrm(cross([0, 0, 1], dir)), b * s));
    K.tube({ c: (v) => at(-.012 + .062 * v, 0, 0), r: (v) => [.0275 * sqrt(max(.02, 1 - pow(abs(2 * v - 1.05), 3))), .015 * sqrt(max(.02, 1 - pow(abs(2 * v - 1.05), 3)))], up: [0, 1, 0], nu: 12, nv: 7, bw: on(w), col: SK });
    for (let k = 0; k < 4; k++) { const z = (k - 1.5) * .0125; K.tube({ c: (v) => at(.036 + (.036 - .005 * abs(k - 1.4)) * v, z * (1 + .25 * v), 0), r: (v) => .0072 * sqrt(max(.03, 1 - pow(v, 4))), nu: 8, nv: 4, bw: on(w), col: SK }); }
    K.tube({ c: (v) => at(.004 + .026 * v, .022 + .016 * v, -.006 * v), r: (v) => .0082 * sqrt(max(.03, 1 - pow(v, 4))), nu: 8, nv: 4, bw: on(w), col: SK });
  }
  // ---- legs, socks, shoes
  for (const [s, [a, k, f]] of [[1, LL], [-1, LR]]) {
    const L = path([[s * .068, .58, 0], [s * .076, .31, .005], [s * .078, .07, -.004]]), rr = curve([[0, .066], [.25, .058], [.5, .043], [.68, .046], [1, .03]]);
    K.tube({ c: L, r: (v) => rr(v), up: [0, 0, 1], nu: 18, nv: 24, bw: (u, v) => { const q2 = step(.42, .6, v); return [[a, 1 - q2], [k, q2]]; }, col: (u, v) => (v > .47 ? (v < .53 ? NV : WH) : SK) });
    K.tube({ c: (v) => [s * .08, .034 + .012 * (1 - v), -.05 + .145 * v], r: (v) => { const e2 = sqrt(max(.01, 1 - pow(abs(2 * v - 1), 3.2))); return [.041 * e2 * (1 - .12 * (1 - v)), mix(.044, .028, v) * e2]; }, up: [0, 1, 0], sq: 1.25, nu: 16, nv: 12, bw: on(f), col: (u, v) => (sin(u * TAU) < -.75 ? C('#5b2f22') : C('#a2553a')) });
  }
  // ---- skeleton: the parts sway in rest pose, then the bones move them
  const n = K.nv, skI = new Int32Array(4 * n).fill(-1), skW = new Float32Array(4 * n);
  for (const p of K.parts) for (let j = 0; j <= p.nv; j++) for (let i = 0; i < p.nu; i++) p.bw(i / p.nu, j / p.nv).forEach(([b, w], x) => { skI[4 * (p.base + j * p.nu + i) + x] = b; skW[4 * (p.base + j * p.nu + i) + x] = w; });
  const rig = new BoneRig(bones, skI, skW, n), m = K.model(null, { rig, names: bones.map(b => b.name), roles: { center, upper, neck, head, armL: AL[0], armR: AR[0], elbowL: AL[1], elbowR: AR[1], legL: LL[0], legR: LR[0], kneeL: LL[1], kneeR: LR[1] } });
  rig.restV = new Float32Array(m.V); let at = null;
  m.own = { dur: {}, pose: (name, time) => { const d = typeof name === 'string' ? motionDur(m, name) : 4.8, t = (time / d) % 1; if (at !== t + d) { swing = max(1, Math.round(d / 1.2)); K.eval(t, rig.restV); at = t + d; } return false; } };
  return m;
}

// ---------------------------------------------------------------- animals
const pill = (v, k = 4) => sqrt(max(.0004, 1 - pow(abs(2 * v - 1), k)));
const taper = (v, k = 3) => sqrt(max(.0004, 1 - pow(v, k))) * sqrt(min(1, v * 6 + .02));
const at3 = (V, k) => [V[k], V[k + 1], V[k + 2]];

function cat(q) {
  const K = new Kit(q), W = C('#fff6ea'), OR = C('#f59a3c'), BK = C('#5a4038'), PK = C('#ff9aa8'), GD = C('#ffc93c'), RD = C('#e8364a');
  const coat = (off = 0) => (u, v, k, V) => { const [x, y, z] = at3(V, k); if (off === 0 && (y < .3 || (z > .02 && y < .47 + .25 * (.24 - z)))) return W; const a = noise(x * 4.2 + 3 + off, y * 4.2 + 1, z * 4.2 + 7), b = noise(x * 4 + 11, y * 4 + 5 + off, z * 4 + 2); return a > .55 ? OR : b > .56 ? BK : W; };
  const walk = () => K.mo !== 'idle', bob = (t) => (walk() ? .014 * cos(TAU * 2 * t) : .006 * sin(TAU * t));
  K.group((p, t) => [p[0] + (walk() ? .012 * sin(TAU * t) * p[2] : 0), p[1] + bob(t), p[2]], () => {
    K.tube({ c: (v) => [0, .4 + .035 * sin(PI * v) + .03 * v, mix(-.4, .24, v)], r: (v) => [.165 * pill(v, 3.4) * (1 + .1 * sin(PI * v)), .165 * pill(v, 3.4)], nu: 38, nv: 34, col: coat() });
    const tail = (v, t) => { const s = sin(TAU * (t - v * .3)) * (walk() ? .1 : .16); return [s * v * v + .02 * sin(v * 5), .47 + .42 * sin(v * 1.75), -.36 - .2 * sin(PI * min(1, v * .85)) + .07 * v * v]; };
    K.tube({ c: tail, r: (v) => .046 * (1 - .25 * v) * taper(v, 9), up: [1, 0, 0], nu: 16, nv: 26, col: (u, v) => (v > .8 ? BK : floor(v * 7) % 2 ? OR : mix3(OR, W, .45)) });
  });
  for (const [x, z, ph] of [[.092, .13, 0], [-.092, .13, .5], [.098, -.29, .55], [-.098, -.29, .05]]) {
    const foot = (t) => { const a = TAU * (t + ph); return walk() ? [x * .9, .045 + .075 * max(0, sin(a)), z + .115 * cos(a) + (z < 0 ? -.02 : .02)] : [x, .045, z]; };
    const knee = (t) => { const f = foot(t), h = [x, .36 + bob(t), z]; return [x * 1.06, mix(h[1], f[1], .52), (h[2] + f[2]) / 2 + (z < 0 ? .045 : -.03) * (1 + 3 * max(0, f[1] - .045) / .075 * .5)]; };
    K.tube({ c: (v, t) => { const h = [x * .78, .43 + bob(t), z], k = knee(t), f = foot(t); f[1] += .012; const a = mix3(h, k, v), b = mix3(k, f, v); return mix3(a, b, v); }, r: (v) => (z < 0 ? mix(.1, .044, pow(v, .55)) : mix(.082, .044, pow(v, .7))) * sqrt(min(1, v * 6 + .03)), up: [1, 0, 0], nu: 16, nv: 14, col: z < 0 ? coat(4 + x * 9) : (u, v) => (v < .3 && x > 0 ? OR : W) });
    K.ball({ at: (t) => { const f = foot(t); return [f[0], f[1], f[2] + .022]; }, r: [.056, .043, .074], nu: 16, nv: 9, col: W });
  }
  // head
  const HR = [.262, .222, .215], face = (x, y, off = .004) => [x, y, HR[2] * sqrt(max(0, 1 - (x / HR[0]) ** 2 - (y / HR[1]) ** 2)) + off];
  const HC = (t) => [0, .7 + bob(t + .08) * 1.3, .345];
  K.group((p, t) => { const a = walk() ? .035 * sin(TAU * t) : .13 * sin(TAU * t), n = walk() ? .03 * sin(TAU * 2 * t) : .04 * sin(TAU * t + 1); return add(HC(t), rotX(rotZ(p, a), n)); }, () => {
    K.ball({ at: [0, 0, 0], r: HR, bump: (d) => 1 + .05 * Math.exp(-(((abs(d[0]) - .72) / .3) ** 2) - (((d[1] + .35) / .3) ** 2)) * (d[2] > 0 ? 1 : 0), nu: 44, nv: 26, dense: 1.1, col: (u, v, k, V) => { const x = V[k], y = V[k + 1] - .71, z = V[k + 2] - .345, e = y - .02 - .5 * abs(x); if (z < -.02) return x > .02 ? OR : x < -.06 ? BK : W; return e > -.045 && abs(x) > .035 + .1 * (.2 - y) ? (x > 0 ? OR : BK) : W; } });
    for (const s of [1, -1]) {
      const ear = (v) => [s * (.135 + .055 * v), .13 + .2 * v, -.01 - .02 * v], tw = (p, t) => add(p, [s * .01 * max(0, sin(TAU * 3 * t + s) - .6) * (p[1] > .2 ? 1 : 0), 0, 0]);
      K.group(tw, () => {
        K.tube({ c: ear, r: (v) => [.088 * (1 - pow(v, 1.3)) + .004, .04 * (1 - v) + .004], up: [0, 0, 1], nu: 16, nv: 9, col: s > 0 ? OR : BK });
        K.tube({ c: (v) => add(ear(v * .8), [0, 0, .026]), r: (v) => [.056 * (1 - pow(v, 1.3)) + .002, .022 * (1 - v) + .002], up: [0, 0, 1], nu: 12, nv: 6, col: PK });
      });
      const ex = .108 * s, ey = .018, bl = (t) => 1 - .94 * max(0, 1 - abs(((t + .3) % 1) - .5) / .035);
      const eye = (w, h, dx, dy, off) => (x, y, t) => face(ex + (dx + x * w) * s, ey + (dy + y * h) * bl(t), off);
      K.disc({ f: eye(.05, .058, 0, 0, .004), rings: 3, nu: 24, dense: 1.2, col: (u, v) => (v < .01 ? BK : mix3(C('#8fd14f'), C('#e6f59a'), .5 - .5 * sin(u * TAU) * (1 - v))) });
      K.disc({ f: eye(.039, .051, -.004, 0, .008), rings: 3, nu: 22, dense: 1.1, col: C('#2b1a1c') });
      K.tube({ c: (v, t) => { const a = mix(2.9, .1, v); return face(ex + cos(a) * .055 * s, ey + sin(a) * .06 * mix(-.7, 1, bl(t)), .008); }, r: (v) => .003 + .005 * sin(PI * v), up: [0, 0, 1], nu: 6, nv: 12, long: 3, col: C('#3a2624') });
      K.tube({ c: (v) => [s * .038 * (1 - cos(PI * v)) / 1.6, -.096 - .02 * sin(PI * v), .226 - .02 * v], r: (v) => .0055 * pill(v, 6), up: [0, 0, 1], nu: 6, nv: 9, long: 3, col: C('#7a4038') });
      K.disc({ f: eye(.015, .018, -.016, .021, .0115), rings: 2, nu: 14, col: [1, 1, 1] });
      K.disc({ f: eye(.008, .009, .016, -.024, .0115), rings: 1, nu: 10, col: [1, 1, 1] });
      K.ball({ at: [s * .036, -.075, .196], r: [.05, .04, .034], nu: 14, nv: 8, col: W });
      K.disc({ f: (x, y) => face(s * .175 + x * .03, -.068 + y * .02, .006), rings: 2, nu: 14, col: mix3(PK, W, .3) });
      for (const j of [-1, 0, 1]) K.tube({ c: (v, t) => [s * (.075 + .2 * v), -.07 + j * (.012 + .045 * v) + .004 * sin(TAU * 2 * t) * v, .2 - .1 * v * v], r: (v) => .0042 * (1 - .7 * v), nu: 6, nv: 5, long: 2, col: C('#fffdf6') });
    }
    K.ball({ at: [0, -.045, .226], r: [.021, .014, .013], nu: 12, nv: 6, col: C('#ff7288') });
  });
  K.group((p, t) => [p[0], p[1] + bob(t), p[2]], () => {
    K.tube({ c: (v) => { const a = v * TAU; return [.135 * sin(a), .53 + .035 * cos(a) * -1, .23 + .115 * cos(a)]; }, r: () => [.012, .021], up: (v) => [0, 1, 0], nu: 10, nv: 34, col: RD, dense: 1 });
    K.ball({ at: [0, .468, .365], r: [.034, .034, .034], nu: 16, nv: 10, col: (u, v) => (v > .5 && v < .62 ? C('#a86a12') : GD) });
  });
  return K.model({ walk: 1.2, idle: 4 });
}

function shark(q) {
  const K = new Kit(q), DK = C('#2f6f9e'), LT = C('#eaf7fb'), SP = C('#e8fbff'), Z0 = .86;
  const bend = (p, t) => { const s = clamp((Z0 - p[2]) / 2.15), A = .018 + .2 * s * s, f = TAU * (t - s * .72), d = A * sin(f); return [p[0] + d, p[1] + .03 * sin(TAU * t + 1), p[2]]; };
  const w = curve([[0, .03], [.14, .055], [.35, .16], [.6, .285], [.82, .345], [.95, .34], [1, .3]]), h = curve([[0, .06], [.14, .075], [.35, .185], [.6, .27], [.82, .245], [.95, .175], [1, .12]]);
  K.group(bend, () => {
    K.tube({ c: (v) => [0, .03 * sin(PI * v) - .02 * v, mix(-1.02, Z0, v)], r: (v) => [w(v), h(v)], nu: 72, nv: 78, dense: 1.05, bump: (u, v) => { const a = sin(u * TAU); return 1 + .025 * max(0, a) * pow(abs(cos(u * TAU * 5)), 12) * step(.1, .3, v) * (1 - step(.8, .95, v)); },
      col: (u, v) => {
        const up = sin(u * TAU), side = step(-.42, -.12, up); if (side < .02) return LT;
        const gx = u * 26, gy = v * 30 + (floor(gx) % 2) * .5, dx = gx - floor(gx) - .5, dy = gy - floor(gy) - .5, spot = hypot(dx * 1.1, dy) < (v > .82 ? .3 : .34) ? 1 : abs(dx) > .44 && v > .2 && v < .8 ? .28 : 0;
        return mix3(LT, mix3(mix3(DK, C('#1f4f80'), clamp(up)), SP, spot), side);
      } });
    // wide open mouth
    K.part({ nu: 44, nv: 6, col: (u, v) => (v < .18 ? LT : mix3(C('#d8848c'), C('#5b2436'), v)), ring: (v) => (u) => { const a = u * TAU, k = 1 - .97 * pow(v, 2.4); return [.3 * k * cos(a), -.02 + .12 * k * sin(a), Z0 + .014 * sin(PI * min(1, v * 4)) - .3 * v * v]; } });
    K.tube({ c: (v) => { const a = v * TAU; return [.302 * cos(a), -.02 + .122 * sin(a), Z0 + .004]; }, r: () => .017, up: [0, 0, 1], nu: 10, nv: 44, col: (u, v) => (v > .02 && v < .48 ? DK : LT) });
    for (const s of [1, -1]) {
      K.ball({ at: [s * .336, .0, .73], r: [.022, .03, .03], nu: 14, nv: 8, col: (u, v) => (abs(u - (s > 0 ? .25 : .75)) < .17 && v > .25 && v < .75 ? C('#0d1420') : SP) });
      for (let j = 0; j < 5; j++) K.tube({ c: (v) => { const z = .46 - j * .062, r = (z + 1.02) / 1.88, a = mix(.55, -.5, v); return [s * (w(r) * cos(a) + .003), h(r) * sin(a) + .03 * sin(PI * r) - .02 * r, z - .025 * sin(PI * v)]; }, r: (v) => .007 * pill(v), up: [0, 0, 1], nu: 6, nv: 12, long: 3, col: C('#173a5e') });
      // pectoral fin
      K.tube({ c: (v, t) => [s * (.25 + .56 * v), -.1 - .1 * v - .06 * v * v + .1 * v * v * sin(TAU * t + .6), .3 - .3 * pow(v, 1.4)], r: (v) => [.165 * pow(1 - v, .7) + .012, .024 * (1 - v) + .005], nu: 24, nv: 20, col: (u, v) => { const g = hypot((v * 11) % 1 - .5, (u * 9) % 1 - .5) < .3; return sin(u * TAU) < 0 ? LT : g ? SP : DK; } });
      K.tube({ c: (v) => [s * (.12 + .13 * v), -.13 - .08 * v, -.42 - .1 * v], r: (v) => [.06 * pow(1 - v, .7) + .006, .012 * (1 - v) + .003], nu: 14, nv: 8, col: DK });
    }
    for (const [z, y, L, c0] of [[-.12, .2, .28, .15], [-.62, .1, .12, .06]]) K.tube({ c: (v) => [0, y + L * v, z - L * .75 * pow(v, 1.3)], r: (v) => [c0 * pow(1 - v, .65) + .008, .024 * (1 - v) + .005], up: [1, 0, 0], nu: 20, nv: 14, col: (u, v) => (hypot((v * 5) % 1 - .5, (u * 6) % 1 - .5) < .28 ? SP : DK) });
    for (const [dy, dz, c0] of [[.5, -.34, .1], [-.27, -.2, .085]]) K.tube({ c: (v) => [0, dy * v, -.98 + dz * pow(v, .8)], r: (v) => [c0 * pow(1 - v, .6) + .01, .02 * (1 - v) + .005], up: [1, 0, 0], nu: 20, nv: 18, col: (u, v) => (hypot((v * 8) % 1 - .5, (u * 6) % 1 - .5) < .25 ? SP : DK) });
  });
  // little golden companions
  [[.55, .34, .62, 1], [.72, .12, .42, .8], [-.5, .42, .5, .9], [-.62, -.3, .72, .85], [.42, -.42, .5, .95], [-.36, .5, .1, .75]].forEach(([x, y, z, k], i) => {
    const ph = i * .17, T = (p, t) => { const L = clamp((.09 - p[2]) / .24); return [x + .05 * sin(TAU * (t + ph)) + (p[0] + .035 * L * L * sin(TAU * (6 * t + ph - L * .5))) * k, y + .03 * sin(TAU * (t * 2 + ph)) + p[1] * k, z + .06 * cos(TAU * (t + ph)) + p[2] * k]; };
    const Y = C(i % 2 ? '#ffb52e' : '#ffd84a');
    K.group(T, () => {
      K.tube({ c: (v) => [0, 0, mix(-.08, .1, v)], r: (v) => { const r = pow(sin(PI * mix(.08, .97, v)), .7); return [.022 * r, .046 * r]; }, nu: 14, nv: 14, col: (u, v) => (v > .38 && v < .46 || v > .62 && v < .68 ? C('#33405e') : Y) });
      K.tube({ c: (v) => [0, 0, -.07 - .06 * v], r: (v) => [.004, .012 + .045 * v], nu: 10, nv: 4, col: Y });
      K.tube({ c: (v) => [0, .035 + .035 * v, .02 - .05 * v], r: (v) => [.045 * (1 - v) + .003, .004], up: [1, 0, 0], nu: 10, nv: 4, col: C('#ff8a3c') });
      for (const s of [1, -1]) K.ball({ at: [s * .017, .01, .07], r: .009, nu: 8, nv: 5, col: C('#16202e') });
    });
  });
  return K.model({ move: 4 });
}

/** closed curve walked at an even speed: x in turns */
const evenly = (f, n = 720) => {
  const L = [0]; let p = f(0); for (let i = 1; i <= n; i++) { const r = f(i / n); L.push(L[i - 1] + hypot(...sub(r, p))); p = r; }
  return (x) => { x = (x % 1 + 1) % 1 * L[n]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= x) a = m; else b = m; } return f((a + (x - L[a]) / (L[b] - L[a])) / n); };
};
function dragon(q) {
  const K = new Kit(q), JD = C('#1fa67a'), JL = C('#7fe3a8'), GD = C('#ffd35c'), RD = C('#f2503b'), CR = C('#fff1cf');
  const way = evenly((x) => { const a = x * TAU; return [1.02 * cos(a), .3 * sin(2 * a + .4) + .1 * sin(3 * a), .56 * sin(a)]; });
  const LEN = .8, pos = (s, t) => way(t - s * LEN);
  const frame = (s, t) => { const p = pos(s, t), F = nrm(sub(pos(s - .006, t), pos(s + .006, t))), S = nrm(cross([0, 1, 0], F)), U = cross(F, S); return [p, S, U, F]; };
  const rad = curve([[0, .062], [.08, .066], [.3, .092], [.55, .085], [.85, .035], [1, .006]]);
  const on = (s) => { let lt = null, fr; return (p, t) => { if (lt !== t) { fr = frame(s, t); lt = t; } const [o, S, U, F] = fr; return [0, 1, 2].map(i => o[i] + S[i] * p[0] + U[i] * p[1] + F[i] * p[2]); }; };
  K.tube({ c: pos, r: rad, nu: 26, nv: 190, dense: .9, bump: (u, v) => 1 + .035 * cos(v * TAU * 62 + (floor(u * 13) % 2) * PI) * (sin(u * TAU) > -.45 ? 1 : 0), col: (u, v) => { const up = sin(u * TAU); if (up < -.5) return floor(v * 90) % 2 ? GD : mix3(GD, C('#e8973a'), .6); const c = .5 + .5 * cos(v * TAU * 62 + (floor(u * 13) % 2) * PI); return mix3(mix3(JD, C('#0f6f63'), clamp(up)), JL, c * .55); } });
  // crest along the back
  K.tube({ c: (v, t) => { const s = .02 + .94 * v, [p, , U, F] = frame(s, t), r = rad(s), k = (v * 46) % 1; return add(add(p, mul(U, r * .9 + .022 * (1 - v))), mul(F, -.012 * k)); }, r: (v) => [.007, (.018 + .036 * (1 - (v * 46) % 1)) * (1 - v * .75)], nu: 8, nv: 184, long: 4, col: (u, v) => mix3(RD, GD, .55 * ((v * 46) % 1)) });
  // head
  K.group(on(0), () => {
    K.tube({ c: (v) => [0, .035 + .02 * sin(PI * v) - .012 * v, mix(-.07, .27, v)], r: (v) => { const k = curve([[0, .06], [.25, .1], [.5, .078], [.78, .066], [.92, .06], [1, .006]])(v); return [k * 1.05, k * (.82 - .18 * v)]; }, nu: 28, nv: 26, col: (u, v) => (sin(u * TAU) < -.72 ? C('#c4475a') : mix3(JD, JL, .35 + .35 * sin(v * 26) * sin(u * TAU * 4))) });
    const jaw = (p, t) => { const a = .26 + .1 * sin(TAU * 3 * t); return add([0, -.02, .02], rotX(p, a)); };
    K.group(jaw, () => {
      K.tube({ c: (v) => [0, -.012, mix(-.03, .21, v)], r: (v) => { const k = .062 * (1 - .28 * v) * pill(v, 6); return [k, k * .42]; }, nu: 18, nv: 14, col: (u) => (sin(u * TAU) > .3 ? C('#c4475a') : GD) });
      K.tube({ c: (v, t) => [.012 * sin(TAU * 3 * t) * v, .018 + .02 * v, .02 + .2 * v], r: (v) => [.026 * (1 - v * .6), .008], nu: 10, nv: 8, col: C('#ff7d8d') });
      for (const s of [1, -1]) for (let j = 0; j < 4; j++) K.tube({ c: (v) => [s * (.038 - j * .003), .008 + .036 * v, .09 + j * .032], r: (v) => .0085 * (1 - v) + .001, up: [0, 0, 1], nu: 8, nv: 3, col: CR });
      for (const x of [-.03, 0, .03]) K.tube({ c: (v, t) => [x * (1 + v), -.03 - .15 * v, .12 - .1 * v * v + .02 * v * sin(TAU * (3 * t - v * .5) + x * 20)], r: (v) => .015 * (1 - v) + .002, up: [0, 0, 1], nu: 8, nv: 9, col: CR });
    });
    for (const s of [1, -1]) {
      K.ball({ at: [s * .068, .082, .085], r: [.026, .03, .03], nu: 16, nv: 10, col: C('#fffbe8') });
      K.ball({ at: [s * .082, .084, .1], r: [.014, .018, .018], nu: 12, nv: 7, col: C('#1c1020') });
      K.tube({ c: (v) => [s * mix(.03, .1, v), .112 + .03 * v, .125 - .1 * v], r: (v) => .017 * pill(v, 3), nu: 10, nv: 8, col: GD });
      K.ball({ at: [s * .034, .058, .245], r: [.026, .022, .026], nu: 12, nv: 7, col: JL });
      for (let j = 0; j < 4; j++) K.tube({ c: (v) => [s * (.05 - j * .004), .006 - .036 * v, .12 + j * .034], r: (v) => .009 * (1 - v) + .001, up: [0, 0, 1], nu: 8, nv: 3, col: CR });
      // antlers
      K.tube({ c: path([[s * .045, .1, .02], [s * .085, .19, -.07], [s * .1, .24, -.2], [s * .15, .33, -.27]]), r: (v) => .019 * (1 - .75 * v), up: [1, 0, 0], nu: 10, nv: 14, col: (u, v) => mix3(C('#f6c45a'), CR, v) });
      K.tube({ c: path([[s * .09, .2, -.09], [s * .1, .3, -.08], [s * .12, .35, -.12]]), r: (v) => .013 * (1 - .8 * v), up: [1, 0, 0], nu: 8, nv: 8, col: CR });
      // whiskers
      K.tube({ c: (v, t) => [s * (.045 + .2 * sin(v * 1.9)), .04 + .1 * v + .05 * v * sin(TAU * (2 * t - v * .9)), .25 + .1 * sin(PI * v) - .42 * v * v], r: (v) => .009 * (1 - .8 * v), nu: 8, nv: 22, long: 3, col: GD });
      K.tube({ c: (v) => [s * (.075 + .06 * v), .06 + .05 * v, -.0 - .07 * v], r: (v) => [.03 * (1 - v) + .003, .012 * (1 - v) + .002], up: [0, 0, 1], nu: 10, nv: 6, col: JL });
    }
    for (let j = 0; j < 11; j++) { const a = mix(-.35, PI + .35, j / 10), l = .2 + .05 * (j % 3); K.tube({ c: (v, t) => [cos(a) * (.07 + .075 * sin(v * 2)), .025 + sin(a) * (.07 + .06 * sin(v * 2)) + .02 * v * sin(TAU * (3 * t - v * .5) + j), -.03 - l * v], r: (v) => .03 * pow(sin(PI * mix(.22, 1, v)), .8) + .0015, up: [0, 1, 0], nu: 10, nv: 11, col: (u, v) => mix3(RD, C('#ffb14a'), v) }); }
  });
  // legs with claws
  for (const [s0, ph] of [[.2, 0], [.52, .5]]) K.group(on(s0), () => {
    for (const s of [1, -1]) {
      const kick = (t) => .05 * sin(TAU * (2 * t + ph) + s), P = (t) => [[s * .06, -.01, 0], [s * .17, -.05, -.06 + kick(t) * .5], [s * .19, -.17, .04 + kick(t)]];
      K.tube({ c: (v, t) => { const [a, b, c] = P(t); return mix3(mix3(a, b, v), mix3(b, c, v), v); }, r: (v) => mix(.046, .02, v), up: [0, 0, 1], nu: 12, nv: 12, col: (u, v) => mix3(JD, JL, .3 + .3 * cos(v * 40)) });
      K.tube({ c: (v, t) => add(P(t)[1], [s * .05 * v, .06 * v, -.1 * v]), r: (v) => .02 * (1 - v) + .002, up: [0, 1, 0], nu: 8, nv: 7, col: RD });
      for (let j = 0; j < 4; j++) { const a = j < 3 ? (j - 1) * .7 : PI; K.tube({ c: (v, t) => { const e = P(t)[2]; return [e[0] + sin(a) * .06 * v, e[1] - .012 - .03 * v * v, e[2] + cos(a) * .075 * v]; }, r: (v) => .013 * (1 - v * .85), nu: 8, nv: 6, col: (u, v) => (v > .5 ? CR : JD) }); }
    }
  });
  // the pearl it chases
  K.group((p, t) => add(add(pos(-.13, t), [0, .03 * sin(TAU * 2 * t), 0]), p), () => {
    K.ball({ at: [0, 0, 0], r: .062, nu: 26, nv: 16, dense: 1.4, col: (u, v) => mix3(C('#8fe9ff'), C('#ffffff'), pow(.5 + .5 * sin(u * TAU + v * 5), 2)) });
    for (let j = 0; j < 3; j++) { const a = j * TAU / 3 + .5; K.tube({ c: (v, t) => { const b = a + v * 1.1 + TAU * t * 2, r = .075 + .06 * v; return [r * cos(b), r * sin(b) + .02 * v, 0]; }, r: (v) => .015 * sin(PI * mix(.25, 1, v)) + .001, up: [0, 0, 1], nu: 8, nv: 10, col: (u, v) => mix3(RD, GD, v) }); }
  });
  return K.model({ move: 8 });
}

// ---------------------------------------------------------------- things
function flower(q) {
  const K = new Kit(q), GR = C('#4fa845'), GL = C('#8fd06a'), WH = C('#fdfdff'), BL = C('#2f62c9');
  // vase: white porcelain with a blue pattern
  const vr = curve([[0, .13], [.06, .15], [.32, .235], [.6, .19], [.82, .085], [.93, .092], [1, .125]]);
  K.tube({ c: (v) => [0, mix(0, .62, v), 0], r: vr, nu: 48, nv: 44, dense: 1.1, col: (u, v) => {
    if (v < .05 || (v > .68 && v < .71) || v > .965) return BL;
    const x = (u * 6) % 1 - .5, y = (v - .37) * 3.4, r = hypot(x * 1.5, y), a = Math.atan2(y, x * 1.5);
    if (r < .13) return C('#ffc94a'); if (r < .3 + .2 * abs(cos(a * 2.5))) return r > .24 + .2 * abs(cos(a * 2.5)) ? C('#1d3f94') : mix3(BL, WH, .25);
    return abs(v - .12 - .02 * sin(u * TAU * 12)) < .013 || abs(v - .64 - .012 * sin(u * TAU * 12)) < .012 ? BL : WH;
  } });
  K.tube({ c: (v) => [0, mix(.62, .52, v), 0], r: (v) => mix(.118, .07, v), nu: 24, nv: 3, col: C('#8296c4') });
  const sway = (k) => (p, t) => { const h = max(0, p[1] - .6), a = .035 * sin(TAU * (t + k)) * h * 2, b = .025 * cos(TAU * (t * 2 + k)) * h * 2; return [p[0] + a, p[1], p[2] + b]; };
  const open = (t, k) => ease(.5 - .56 * cos(TAU * (t - k))); // bud -> full bloom -> bud
  // head frame: origin at the end of the stem, facing along d
  const stem = (e, k) => { const c = path([[e[0] * .05, .45, e[2] * .05], [e[0] * .3, .66, e[2] * .3], [e[0] * .8, .62 + (e[1] - .62) * .62, e[2] * .75], e]); K.tube({ c, r: (v) => mix(.014, .011, v), nu: 10, nv: 18, up: [0, 0, 1], col: (u, v) => mix3(GR, GL, v * .6) }); return nrm(sub(c(1), c(.93))); };
  const face = (o, d) => { const S = nrm(cross(abs(d[1]) > .95 ? [0, 0, 1] : [0, 1, 0], d)), U = cross(d, S); return (p) => [0, 1, 2].map(i => o[i] + S[i] * p[0] + U[i] * p[1] + d[i] * p[2]); };
  /** petal: middle line rises from the centre and bends outwards while opening */
  const petal = ({ a, L, w, k, z = 0, r0 = .02, tip = .75, open0 = .15, open1 = 1.35, curl = .5, col, nu = 14, nv = 12, cup = .3, notch = 0 }) => {
    const c = (v, t) => { const o = open(t, k); let r = r0, y = z, n = 8, A = mix(open0, open1, o); for (let i = 0; i < n; i++) { const f = min(1, max(0, v * n - i)), b = A + curl * o * (i / n - .3); r += sin(b) * L / n * f; y += cos(b) * L / n * f; } return [r * cos(a), r * sin(a), y]; };
    K.tube({ c, r: (v, t) => { const W = w * pow(sin(PI * pow(mix(.06, .97, v), tip)), .75) * (.72 + .28 * open(t, k)) * (1 - notch * step(.92, 1, v)); return [W, .006]; }, up: [cos(a) * .3, sin(a) * .3, 1], nu, nv, long: 0, col, bump: null });
  };
  const daisy = (e, k, { n, L, w, c1, c2, hub, hubR, rows = 1, tip }) => {
    const d = stem(e, k); d[2] += .55; const F = face(e, nrm(d));
    K.group(F, () => {
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) petal({ a: (i + r * .5) / n * TAU, L: L * (1 - r * .12), w, k, z: .004 + r * .012, r0: hubR * .75, tip, open1: 1.42 - r * .16, col: (u, v) => mix3(c1, c2, pow(v, 1.1)) });
      K.ball({ at: [0, 0, .008], r: [hubR, hubR, hubR * .55], turn: null, nu: 26, nv: 14, dense: 1.5, bump: (p) => 1 + .05 * sin(Math.atan2(p[1], p[0]) * 13 + p[2] * 14), col: (u, v) => (floor(u * 13 + v * 8) % 2 ? hub : mix3(hub, [1, 1, .8], .35)) });
      K.tube({ c: (v) => [0, 0, -.045 * v], r: (v) => mix(hubR * .9, .012, v), up: [0, 1, 0], nu: 14, nv: 4, col: GR });
    });
  };
  K.group(sway(0), () => daisy([.02, 1.42, .1], .02, { n: 16, L: .17, w: .036, c1: C('#ff9d1e'), c2: C('#ffd92e'), hub: C('#7a4a22'), hubR: .088, rows: 2 }));
  K.group(sway(.2), () => daisy([-.36, 1.2, .16], .08, { n: 8, L: .17, w: .062, c1: C('#ff4f93'), c2: C('#ffb6d6'), hub: C('#ffcf3a'), hubR: .036, tip: 1.25 }));
  K.group(sway(.55), () => daisy([.4, 1.13, .14], .12, { n: 8, L: .155, w: .056, c1: C('#a45be0'), c2: C('#e3c4ff'), hub: C('#ffcf3a'), hubR: .034, tip: 1.25 }));
  K.group(sway(.8), () => daisy([-.2, .92, .34], .05, { n: 12, L: .1, w: .024, c1: C('#fffdf0'), c2: C('#ffffff'), hub: C('#ffc421'), hubR: .034 }));
  K.group(sway(.35), () => daisy([.24, .88, .36], .1, { n: 12, L: .1, w: .024, c1: C('#bfe6ff'), c2: C('#5fb8ff'), hub: C('#ffe27a'), hubR: .032 }));
  // rose: petals wound in a spiral
  K.group(sway(.45), () => {
    const e = [.03, 1.06, .3], d = stem(e, 0); d[2] += .8; const F = face(e, nrm(d));
    K.group(F, () => {
      for (let i = 0; i < 13; i++) { const f = i / 12; petal({ a: i * 2.4, L: mix(.085, .15, f), w: mix(.045, .1, f), k: .06, r0: mix(.004, .03, f), z: -.012 - .03 * f, open0: mix(.02, .1, f), open1: mix(.1, .95, f), curl: mix(-.1, .9, f), tip: 1.15, col: (u, v) => mix3(C('#b3122e'), C('#ff5468'), pow(v, 1.6)) }); }
      for (let i = 0; i < 5; i++) petal({ a: i / 5 * TAU + .3, L: .09, w: .018, k: .06, r0: .02, z: -.05, open1: 1.9, col: GR });
    });
  });
  // tulips
  for (const [e, c1, c2, k] of [[[-.17, 1.5, -.18], '#ff7a2e', '#ffd27a', .3], [[.3, 1.42, -.2], '#ff5f7c', '#ffe0e4', .7]]) K.group(sway(k), () => {
    const d = stem(e, 0); d[1] += 2; const F = face(e, nrm(d)); K.group(F, () => { for (let i = 0; i < 6; i++) petal({ a: i / 6 * TAU, L: .19 - .012 * (i % 2), w: .062, k: .1, r0: .012, z: -.01, open0: .22, open1: .62, curl: -1.1, tip: .95, col: (u, v) => mix3(C(c1), C(c2), v * v) }); });
  });
  // leaves
  [[-.42, .82, .05], [.45, .8, -.02], [-.3, .98, -.28], [.34, 1.0, -.26], [.1, .76, .42], [-.12, 1.12, -.36]].forEach((e, i) => K.group(sway(i * .17), () => K.tube({ c: path([[e[0] * .1, .56, e[2] * .1], [e[0] * .6, .56 + (e[1] - .56) * .85, e[2] * .6], e]), r: (v) => [.062 * pow(sin(PI * mix(.05, 1, pow(v, .85))), .8) + .002, .006], up: [0, 1, 0], nu: 14, nv: 16, col: (u, v) => mix3(GR, GL, .5 + .5 * cos(v * 30)) })));
  return K.model({ move: 6 });
}

function wheel(q) {
  const K = new Kit(q), WH = C('#f4f7ff'), BL = C('#3f8fe0'), N = 12, R = .82, Y = 1.02, rot = (p, t) => add([0, Y, 0], rotZ(p, -TAU * t));
  const ring = (r, z, w, col, nv = 72) => K.tube({ c: (v) => [r * cos(v * TAU), r * sin(v * TAU), z], r: () => w, up: [0, 0, 1], nu: 10, nv, col });
  K.group(rot, () => {
    for (const z of [-.085, .085]) {
      ring(R, z, .015, (u, v) => hsl(v, .85, .62), 96); ring(R * .86, z, .009, WH); ring(R * .36, z, .009, WH, 48);
      for (let i = 0; i < N; i++) { const a = i / N * TAU, d = [cos(a), sin(a)]; K.tube({ c: (v) => [d[0] * mix(.05, R, v), d[1] * mix(.05, R, v), z], r: () => .0085, up: [0, 0, 1], nu: 8, nv: 8, col: WH }); const b = (i + .5) / N * TAU; for (const s of [-.5, .5]) K.tube({ c: (v) => { const c = b + s * TAU / N * v; return [mix(R * .86, R, v) * cos(c), mix(R * .86, R, v) * sin(c), z]; }, r: () => .006, up: [0, 0, 1], nu: 6, nv: 3, col: BL }); }
    }
    for (let i = 0; i < N; i++) { const a = i / N * TAU; K.tube({ c: (v) => [R * cos(a), R * sin(a), mix(-.1, .1, v)], r: () => .012, nu: 8, nv: 3, col: C('#ffd34d') }); }
    // star in the middle
    K.part({ nu: 40, nv: 6, exact: true, dense: 1.3, col: (u, v) => mix3(C('#ff5d8f'), C('#ffd34d'), v), ring: (v) => (u) => { const a = u * TAU, r = (.2 + .085 * cos(a * 5)) * (1 - v); return [r * sin(a), r * cos(a), .1 + .06 * v]; } });
    K.tube({ c: (v) => [0, 0, mix(-.13, .13, v)], r: () => .05, nu: 20, nv: 5, col: BL });
  });
  // cabins hang down and swing a little
  for (let i = 0; i < N; i++) {
    const col = hsl(i / N, .78, .6), lt = mix3(col, [1, 1, 1], .72), dk = mix3(col, [0, 0, 0], .25), a0 = i / N * TAU;
    K.group((p, t) => { const a = a0 - TAU * t, sw = .09 * sin(TAU * 3 * t + i); return add([R * cos(a), Y + R * sin(a), 0], rotZ(p, sw)); }, () => {
      const yb = -.225, H = .175;
      K.tube({ c: (v) => [0, yb + H * v, 0], r: (v) => { const k = pow(pill(mix(.04, .96, v), 3), .8); return [.092 * k, .078 * k]; }, up: [0, 0, 1], sq: 1.7, nu: 28, nv: 14, dense: 1.1, col: (u, v) => (v > .46 && v < .8 && ((u * 4 + .5) % 1 > .16 && (u * 4 + .5) % 1 < .84) ? lt : v > .8 ? dk : col) });
      K.tube({ c: (v) => [0, yb + H - .008 + .035 * v, 0], r: (v) => .07 * (1 - v) + .006, up: [0, 0, 1], nu: 18, nv: 4, col: WH });
      for (const z of [-.05, .05]) K.tube({ c: (v) => [0, mix(-.05, 0, v), z * (1 - v * .1)], r: () => .006, up: [0, 0, 1], nu: 6, nv: 2, col: WH });
    });
  }
  // supports and platform
  for (const z of [-.2, .2]) { for (const s of [1, -1]) K.tube({ c: (v) => [s * mix(.5, .02, v), mix(.06, Y, v), z * mix(1.25, .8, v)], r: (v) => mix(.03, .02, v), nu: 12, nv: 16, up: [0, 0, 1], col: (u, v) => (floor(v * 10) % 2 ? WH : BL) }); for (const h of [.28, .56]) K.tube({ c: (v) => { const x = mix(.5, .02, (h - .06) / (Y - .06)); return [mix(-x, x, v), h, z * 1.15]; }, r: () => .011, up: [0, 0, 1], nu: 8, nv: 8, col: WH }); K.ball({ at: [0, Y, z * .8], r: .045, nu: 16, nv: 10, col: C('#ffd34d') }); }
  K.block({ rows: [[.74, 0, .42], [.74, .035, .42], [.7, .04, .38], [.7, .075, .38], [.05, .076, .03]], m: 8, dense: 1, col: (u, v) => (v < .3 ? C('#c9576a') : v < .8 ? C('#ff8b9c') : C('#ffe3d2')) });
  for (let i = 0; i < 14; i++) { const x = mix(-.66, .66, i / 13); K.tube({ c: (v) => [x, .07 + .075 * v, .35], r: () => .007, up: [0, 0, 1], nu: 6, nv: 2, col: WH }); }
  K.tube({ c: (v) => [mix(-.68, .68, v), .15, .35], r: () => .009, up: [0, 1, 0], nu: 8, nv: 20, col: C('#ffd34d') });
  // ticket booth
  K.block({ at: [.47, .076, .16], rows: [[.085, 0, .07], [.085, .14, .07]], m: 6, col: (u, v) => (v > .5 ? C('#bfe9ff') : C('#ffd34d')) });
  K.tube({ c: (v) => [.47, .21 + .1 * v, .16], r: (v) => .13 * (1 - v) + .004, up: [0, 0, 1], nu: 24, nv: 6, col: (u) => (floor(u * 12) % 2 ? C('#ff5d6f') : WH) });
  return K.model({ move: 14 });
}

function train(q) {
  const K = new Kit(q), BK = C('#2e3b4a'), GR = C('#2c7a5b'), RD = C('#e0403c'), GD = C('#ffcf4f'), ST = C('#c7d2dc'), DK = C('#1f2833'), WD = C('#a9744a');
  const TW = 5, spin = -TAU * TW; // wheel turns per loop
  const rock = (p, t) => [p[0] + .006 * sin(TAU * TW * t) * p[1], p[1] + .004 * sin(TAU * 2 * TW * t), p[2]];
  const box = (at, w, h, d, col, o = {}) => K.block({ at, rows: [0, .1, .13, .5, .87, .9, 1].map(k => [w, h * k, d]), m: 4, col, ...o }), trim = (u, v) => (v < .2 || v > .8 ? GD : GR); // gold borders
  K.group(rock, () => {
    // boiler with bands, smoke box, front door
    K.tube({ c: (v) => [0, .5, mix(-.2, .74, v)], r: (v) => .185 + (([.18, .42, .66].some(b => abs(v - b) < .014)) ? .007 : 0), nu: 36, nv: 46, col: (u, v) => ([.18, .42, .66].some(b => abs(v - b) < .02) ? GD : v > .78 ? BK : GR) });
    K.part({ nu: 36, nv: 9, dense: 1.2, col: (u, v) => (v < .15 ? BK : v > .42 && v < .55 ? GD : v > .9 ? GD : C('#3a4a5c')), ring: (v) => (u) => { const r = .185 * cos(v * PI / 2), a = u * TAU; return [r * cos(a), .5 + r * sin(a), .74 + .055 * sin(v * PI / 2)]; } });
    K.ball({ at: [0, .5, .8], r: [.026, .026, .02], nu: 12, nv: 7, col: GD });
    // chimney, domes, lamp
    K.tube({ c: (v) => [0, .655 + .24 * v, .6], r: curve([[0, .085], [.12, .06], [.7, .062], [.86, .1], [1, .082]]), up: [0, 0, 1], nu: 26, nv: 18, col: (u, v) => (v > .78 && v < .93 ? GD : BK) });
    K.tube({ c: (v) => [0, .89 - .1 * v, .6], r: (v) => .078 - .02 * v, up: [0, 0, 1], nu: 16, nv: 3, col: DK });
    K.ball({ at: [0, .68, .3], r: [.085, .1, .085], nu: 22, nv: 14, col: (u, v) => (v < .5 ? GD : C('#d99a2c')) });
    K.ball({ at: [0, .68, .03], r: [.075, .075, .09], nu: 20, nv: 12, col: GR });
    K.tube({ c: (v) => [0, .74, mix(.7, .82, v)], r: (v) => mix(.05, .062, v), nu: 20, nv: 6, col: GD });
    K.disc({ f: (x, y) => [x * .056, .74 + y * .056, .824], rings: 4, nu: 22, col: C('#fffbd6') });
    for (const s of [1, -1]) K.tube({ c: (v) => [s * .2, .56, mix(-.2, .72, v)], r: () => .009, nu: 8, nv: 16, col: GD });
    // cab
    box([0, .33, -.37], .22, .44, .17, trim, { m: 6 });
    for (const s of [1, -1]) { box([s * .222, .54, -.37], .004, .17, .1, C('#ffe9a8'), { m: 3 }); box([s * .1, .56, -.198], .06, .15, .004, C('#ffe9a8'), { m: 3 }); }
    K.block({ at: [0, .77, -.37], rows: [[.265, 0, .22], [.265, .03, .22], [.18, .08, .22], [.02, .1, .22]], m: 6, col: (u, v) => (v < .4 ? GD : BK) });
    // frame, buffer beam, cow catcher
    box([0, .245, .14], .125, .07, .66, BK, { m: 8 }); box([0, .22, .79], .24, .1, .025, RD, { m: 8 });
    for (const s of [1, -1]) { K.tube({ c: (v) => [s * .15, .27, .81 + .07 * v], r: (v) => (v > .7 ? .04 : .022), nu: 14, nv: 6, col: ST }); K.tube({ c: (v) => [s * .19, .275, mix(.44, .68, v)], r: (v) => .068 * pill(v, 9), nu: 18, nv: 10, col: (u, v) => (v < .12 || v > .88 ? GD : BK) }); box([s * .2, .385, .2], .05, .018, .52, C('#3a4a5c'), { m: 6 }); }
    for (let j = 0; j < 7; j++) { const x = mix(-.19, .19, j / 6); K.tube({ c: (v) => [x * (1 + .15 * v), mix(.22, .07, v), .81 + (.13 - abs(x) * .45) * v], r: () => .011, up: [0, 0, 1], nu: 8, nv: 5, long: 3, col: RD }); }
    // tender with coal
    box([0, .27, -.86], .2, .27, .27, trim, { m: 8 }); box([0, .22, -.86], .15, .05, .3, BK, { m: 6 });
    for (let j = 0; j < 11; j++) K.ball({ at: [(hash(j, 1, 2) - .5) * .26, .55 + .035 * hash(j, 3, 4), -.86 + (hash(j, 5, 6) - .5) * .38], r: .055 + .025 * hash(j, 7, 8), nu: 9, nv: 6, col: C('#4d5562') });
  });
  // wheels
  const wh = (x, y, z, r, nS, col) => {
    const k = .18 / r, T = (p, t) => { const a = spin * -1 * round(k) * t; return [x + p[0], y + p[1] * cos(a) - p[2] * sin(a), z + p[1] * sin(a) + p[2] * cos(a)]; };
    K.group(T, () => {
      K.tube({ c: (v) => { const a = v * TAU; return [0, r * .9 * cos(a), r * .9 * sin(a)]; }, r: () => [.018, r * .1], up: (v) => { const a = v * TAU; return [0, cos(a), sin(a)]; }, nu: 10, nv: 34, col: (u) => (abs(cos(u * TAU)) > .8 ? ST : col) });
      for (let i = 0; i < nS; i++) { const a = i / nS * TAU; K.tube({ c: (v) => [0, r * .85 * v * cos(a), r * .85 * v * sin(a)], r: () => r * .045, up: [1, 0, 0], nu: 6, nv: 4, col }); }
      K.ball({ at: [0, 0, 0], r: [.03, r * .22, r * .22], nu: 14, nv: 8, col: GD });
    });
  };
  const round = Math.round, big = [-.12, .16, .44].map(z => z - .06);
  for (const s of [1, -1]) {
    for (const z of big) wh(s * .155, .2, z, .17, 10, RD);
    wh(s * .15, .13, .66, .095, 6, RD); for (const z of [-1.02, -.72]) wh(s * .15, .135, z, .1, 6, RD);
    const crank = (t) => { const a = TAU * TW * t + (s > 0 ? 0 : PI / 2); return [.2 + .085 * cos(a), .085 * sin(a)]; };
    K.tube({ c: (v, t) => { const [y, z] = crank(t); return [s * .195, y, z + mix(big[0] - .03, big[2] + .03, v)]; }, r: (v) => [.009, .018 + .012 * (pow(abs(cos(PI * 2 * v)), 20))], up: [0, 1, 0], nu: 10, nv: 28, col: ST });
    K.tube({ c: (v, t) => { const [y, z] = crank(t); return mix3([s * .212, y, z + big[1]], [s * .212, .275, .46 + z * .9], v); }, r: () => [.008, .015], up: [0, 1, 0], nu: 8, nv: 10, col: GD });
  }
  // rails and sleepers rushing by
  for (const s of [1, -1]) K.block({ at: [s * .15, .0, 0], rows: [[.022, 0, 1.28], [.01, .012, 1.28], [.014, .032, 1.28]], m: 8, col: ST });
  for (let j = 0; j < 14; j++) { const d = 2.56 / 14; K.block({ at: (t) => [0, -.03, -1.28 + ((j * d - t * d * 28 + d * .5) % 2.56 + 2.56) % 2.56], rows: [[.27, 0, .03], [.27, .03, .03]], m: 4, col: WD }); }
  // smoke: puffs are born at the chimney, grow, drift back and thin out
  const NP = 11;
  for (let j = 0; j < NP; j++) {
    const age = (t) => ((j + .35) / NP + t * 2) % 1, at = (t) => { const a = age(t); return [.05 * sin(j * 2.1) * a * 2, .9 + .42 * pow(a, .7) + .03 * sin(j * 4), .6 - 1.45 * a * a - .1 * a]; };
    K.ball({ at, r: (t) => { const a = age(t); return .012 + (.05 + .13 * a) * sin(PI * pow(a, .5)) * 1.05; }, bump: (d) => 1 + .09 * sin(d[0] * 5 + j) * sin(d[1] * 5 + 2 * j) * sin(d[2] * 5), nu: 18, nv: 11, dense: .9, col: mix3([1, 1, 1], C('#c9d8ea'), .2 + .3 * hash(j, 0, 0)) });
  }
  return K.model({ move: 4 });
}

function castle(q) {
  const K = new Kit(q), ST = C('#b9b2a4'), WH = C('#fffdf4'), TL = C('#4d86a8'), TD = C('#2f5a78'), GD = C('#ffd24a'), WD = C('#6b4632'), PK = C('#ffb3cf'), G = C('#7fc05e');
  // stone base: a curved, steep wall
  K.block({ rows: Array.from({ length: 19 }, (_, i) => { if (i === 18) return [.05, .33, .04]; const v = i / 17, k = .47 + .17 * pow(1 - v, 2.1); return [k, .33 * v, k * .84]; }), m: 22, dense: 1, col: (u, v) => { const r = Math.round(v * 18), x = Math.round(u * 88); if (r > 16) return C('#cfc6b2'); const n = hash(x >> 1, r, 1); return r % 3 === 0 || (x + (floor(r / 3) % 2) * 2) % 4 === 0 ? mix3(ST, C('#7d766b'), .75) : mix3(C('#d8cfba'), ST, n); } });
  K.block({ rows: [[.95, -.03, .8], [.95, 0, .8], [.6, .012, .5], [.1, .013, .1]], m: 10, dense: .8, col: (u, v) => (v < .3 ? C('#5a8f45') : G) });
  const story = (y, w, d, h, eave, o = {}) => {
    // wall with windows
    K.block({ at: [0, y, 0], rows: Array.from({ length: 9 }, (_, i) => [w, h * i / 8, d]), m: 12, col: (u, v) => { const k = (u * 4) % 1, x = k * (o.win || 5) % 1; return v < .16 ? WD : v > .4 && v < .8 && x > .3 && x < .7 && k > .06 && k < .94 ? C('#3b3340') : WH; } });
    // roof: concave slope, corners turned up, tile ribs
    const n = 9, W = w + eave, D = d + eave, in1 = o.top ? .02 : .82, H = o.rh || .13;
    K.block({ at: [0, y + h, 0], rows: Array.from({ length: n + 1 }, (_, i) => { const v = i / n; return [mix(W, o.top ? w * .72 : w * in1, v), 0, mix(D, o.top ? .012 : d * in1, v)]; }), m: 16, dense: 1.15,
      shape: (p, sx, sz, v) => { const c = pow(max(0, abs(sx) * abs(sz)), 6), rib = .006 * (1 - v) * (floor((abs(sx) === 1 ? sz : sx) * 16 + 100) % 2), y1 = -.03 + H * pow(v, 1.45) + .055 * c * pow(1 - v, 2) + rib; return [p[0], y1, p[2]]; },
      col: (u, v) => (v < .08 ? C('#e9f2f5') : floor(u * 64 + .5) % 2 ? TL : TD) });
    K.block({ at: [0, y + h - .034, 0], rows: [[w * .98, .012, d * .98], [W * .985, .002, D * .985]], m: 8, col: WD });
  };
  // gable facing z (or x when turned)
  const gable = (y, z, w, h, turn = 0, d = .12) => K.group((p) => (turn ? rotY(p, turn) : p), () => {
    K.part({ nu: 24, nv: 5, exact: true, dense: 1.1, col: (u, v) => (v > .55 ? (v > .8 ? GD : WH) : floor(v * 20) % 2 ? TL : TD), ring: (v) => (u) => { // ring: along the two slopes and back underneath
      const k = u * 24 / 12, up = k < 1, f = up ? k * 2 - 1 : 1 - (k - 1) * 2, s = v < .56 ? 1 : 1 - (v - .55) * 1.9, y0 = (1 - pow(abs(f), .78)) * h * s + (up ? .02 * s : 0); return [f * w * s, y + y0 - (up ? 0 : .004), v < .56 ? z - d + d * v / .55 : z - .006]; } });
  });
  story(.33, .4, .33, .21, .095, { win: 6 }); gable(.53, .395, .2, .14); gable(.53, .395, .2, .14, PI);
  story(.61, .315, .255, .19, .085, { win: 5 }); gable(.79, .365, .13, .1, PI / 2, .1); gable(.79, .365, .13, .1, -PI / 2, .1);
  story(.87, .24, .19, .175, .078, { win: 4 }); gable(1.03, .24, .12, .1); gable(1.03, .24, .12, .1, PI);
  story(1.11, .175, .135, .175, .08, { win: 3, top: true, rh: .15 });
  // railing of the top floor
  for (const [x0, z0, x1, z1] of [[-.2, .16, .2, .16], [.2, .16, .2, -.16], [.2, -.16, -.2, -.16], [-.2, -.16, -.2, .16]]) for (const h of [1.145, 1.175]) K.tube({ c: (v) => [mix(x0, x1, v), h, mix(z0, z1, v)], r: () => .005, up: [0, 1, 0], nu: 6, nv: 6, col: C('#d2463c') });
  // ridge and golden shachihoko
  K.tube({ c: (v) => [mix(-.135, .135, v), 1.408 + .012 * pow(abs(2 * v - 1), 2), 0], r: () => [.016, .02], up: [0, 1, 0], nu: 10, nv: 10, col: TD });
  for (const s of [1, -1]) {
    // head down on the ridge, tail up in the air
    const c = (v) => [s * (.098 + .034 * sin(v * 3.4) - .03 * v), 1.418 + .075 * v, 0];
    K.tube({ c, r: (v) => [.02 * pow(1 - v, .7) + .005, .017 * (1 - v) + .004], up: [0, 0, 1], nu: 12, nv: 12, dense: 1.4, col: (u, v) => (floor(v * 12) % 2 ? GD : C('#e8a02a')) });
    for (const d of [-1, 0, 1]) K.tube({ c: (v) => add(c(1), [s * d * .026 * v, .036 * v * (1 - .3 * abs(d)), 0]), r: (v) => [.009 * pow(sin(PI * mix(.25, .97, v)), .8), .003], up: [0, 0, 1], nu: 8, nv: 5, col: GD });
  }
  // gate and stairs
  K.block({ at: [0, 0, .58], rows: [[.14, 0, .05], [.14, .17, .05]], m: 6, col: (u, v) => (v > .8 ? WH : WD) });
  K.block({ at: [0, .17, .58], rows: Array.from({ length: 6 }, (_, i) => [mix(.21, .13, i / 5), 0, mix(.12, .008, i / 5)]), m: 10, shape: (p, sx, sz, v) => [p[0], .07 * pow(v, 1.3) + .02 * pow(abs(sx * sz), 6) * (1 - v), p[2]], col: (u) => (floor(u * 40 + .5) % 2 ? TL : TD) });
  // cherry trees
  const trees = [[-.72, .5, 1], [.74, .42, .92], [-.76, -.42, .85], [.72, -.5, .95], [-.5, .68, .62]];
  trees.forEach(([x, z, k], i) => {
    K.tube({ c: path([[x, 0, z], [x + .02 * k, .12 * k, z], [x - .015 * k, .24 * k, z + .01]]), r: (v) => .03 * k * (1 - .5 * v), up: [0, 0, 1], nu: 10, nv: 8, col: WD });
    [[0, .34, 0, .15], [.11, .27, .03, .105], [-.11, .28, -.03, .11], [.02, .27, .1, .1], [.0, .28, -.11, .1]].forEach(([a, b, c, r], j) => K.ball({ at: (t) => [x + a * k + .008 * sin(TAU * (t * 2 + i * .2)), b * k, z + c * k], r: [r * k, r * k * .8, r * k], bump: (d) => 1 + .08 * sin(d[0] * 9 + j) * sin(d[1] * 8 + i) * cos(d[2] * 9), nu: 18, nv: 11, col: (u, v) => mix3(PK, hash(floor(u * 18), floor(v * 11), i) > .6 ? C('#ff86b3') : [1, .95, .97], .55) }));
  });
  // falling petals
  for (let j = 0; j < 34; j++) {
    const h = (k) => hash(j, k, 9), x = (h(1) - .5) * 1.8, z = h(2) < .5 ? .55 + .3 * h(3) : (h(3) - .5) * 1.5, sp = 1 + floor(h(4) * 2), R = .016 + .008 * h(5);
    K.disc({ f: (a, b, t) => { const f = (t * sp + h(6)) % 1, y = 1.25 * (1 - f) + .02, w = TAU * (t * (1 + floor(h(7) * 2)) + h(8)), p = rotX(rotY([a * R * .8, b * R, 0], w), .7 * sin(w)); const s = min(1, f * 12, (1 - f) * 12) * .96 + .04; return [x + .07 * sin(w) + .25 * (f - .5) + p[0] * s, y + p[1] * s, z + .05 * cos(w) + p[2] * s]; }, rings: 1, nu: 8, col: h(9) > .5 ? PK : C('#ffd9e6') });
  }
  return K.model({ move: 8 });
}

function planet(q) {
  const K = new Kit(q), tilt = (p) => rotX(p, .0);
  const orb = (r, w, col = C('#8fa6d8')) => K.tube({ c: (v) => [r * cos(v * TAU), 0, r * sin(v * TAU)], r: () => w, up: [0, 1, 0], nu: 6, nv: 110, long: 2, col });
  const body = (R, n, r, ax, sp, col, extra, o = {}) => {
    const at = (t) => { const a = TAU * (n * t + ax); return [R * cos(a), 0, -R * sin(a)]; };
    K.group((p, t) => add(at(t), rotZ(rotY(p, TAU * sp * t), o.tilt || 0)), () => { K.ball({ at: [0, 0, 0], r, nu: o.nu || 30, nv: o.nv || 18, dense: o.dense || 1.25, col }); if (extra) extra(); });
    return at;
  };
  // sun with flames
  K.group((p, t) => rotY(p, TAU * t), () => {
    K.ball({ at: [0, 0, 0], r: .2, nu: 40, nv: 26, dense: 1.1, col: (u, v) => mix3(C('#ff8a1f'), C('#ffe566'), clamp(noise(cos(u * TAU) * 3 + 5, v * 7, sin(u * TAU) * 3 + 5) * 1.5 - .2)) });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, e = (i % 2 ? .35 : -.35), d = [cos(a) * cos(e), sin(e), sin(a) * cos(e)]; K.tube({ c: (v, t) => { const b = a + .5 * v * v + .1 * sin(TAU * 3 * t + i), r = .19 + (.085 + .02 * sin(TAU * 4 * t + i * 2)) * v; return [cos(b) * cos(e) * r, d[1] * r, sin(b) * cos(e) * r]; }, r: (v) => .03 * (1 - v) + .002, nu: 8, nv: 8, col: (u, v) => mix3(C('#ffb02e'), C('#ff5a2a'), v) }); }
  });
  [.32, .43, .57, .7, .9, 1.16].forEach((r, i) => orb(r, .0028));
  const nz = (u, v, f, s) => noise(cos(u * TAU) * sin(PI * v) * f + s, cos(PI * v) * f + s, sin(u * TAU) * sin(PI * v) * f + s);
  body(.32, 8, .026, .1, 8, (u, v) => mix3(C('#b8a08c'), C('#8a7768'), nz(u, v, 6, 3)), null, { nu: 16, nv: 10 });
  body(.43, 5, .044, .55, 5, (u, v) => mix3(C('#ffdca0'), C('#e8a24e'), .5 + .5 * sin(v * 18 + 2 * sin(u * TAU))), null, { nu: 20, nv: 13 });
  const earth = (t) => { const a = TAU * (4 * t + .82); return [.57 * cos(a), 0, -.57 * sin(a)]; };
  body(.57, 4, .056, .82, 12, (u, v) => { const n = nz(u, v, 3.2, 9), c = nz(u, v, 5, 21); return v < .1 || v > .92 ? [1, 1, 1] : c > .66 ? [1, 1, 1] : n > .52 ? C('#58b858') : C('#2f7fe0'); }, null, { tilt: .4, nu: 32, nv: 20 });
  K.group((p, t) => { const a = TAU * 16 * t; return add(earth(t), add([.098 * cos(a), .02 * sin(a), -.098 * sin(a)], p)); }, () => K.ball({ at: [0, 0, 0], r: .017, nu: 12, nv: 8, col: C('#dfe3ea') }));
  body(.7, 2, .04, .3, 10, (u, v) => (v < .1 ? [1, 1, 1] : mix3(C('#e8643c'), C('#a83a24'), nz(u, v, 4, 2))), null, { tilt: .3, nu: 22, nv: 14 });
  body(.9, 1, .118, .06, 9, (u, v) => { const s = hypot((u - .3) * 5, (v - .64) * 11); if (s < .5) return C('#d9512c'); return mix3(mix3(C('#f6dfbf'), C('#c98a5a'), .5 + .5 * sin(v * 34 + 1.2 * sin(u * TAU * 3 + v * 9) * .5)), C('#fff6e6'), .25 * nz(u, v, 6, 8)); }, null, { tilt: .06, nu: 44, nv: 30 });
  body(1.16, 1, .094, .58, 8, (u, v) => mix3(C('#f7e3a8'), C('#d8b26a'), .5 + .5 * sin(v * 26)), () => {
    for (const [a, b, c] of [[.125, .152, '#e9d29a'], [.158, .196, '#c9ab74'], [.203, .216, '#f2e4bd']]) K.part({ nu: 64, nv: 5, dense: 1, col: (u, v) => mix3(C(c), [1, .97, .88], .4 * sin(v * 9) ** 2), ring: (v) => (u) => { const r = v < .5 ? mix(a, b, v * 2) : mix(b, a, v * 2 - 1); return [r * cos(u * TAU), v < .5 ? .0015 : -.0015, r * sin(u * TAU)]; } });
  }, { tilt: .42, nu: 36, nv: 24 });
  // a comet on a long ellipse
  K.group((p, t) => { const a = TAU * (t * 2 + .2); return [p[0] + .95 * cos(a) - .15, p[1] + .32 * sin(a), p[2] - .5 * sin(a)]; }, () => { K.ball({ at: [0, 0, 0], r: .02, nu: 12, nv: 8, col: [1, 1, 1] }); });
  for (let j = 0; j < 3; j++) K.tube({ c: (v, t) => { const a = TAU * (t * 2 + .2 - v * .05), o = (j - 1) * .03 * v; return [.95 * cos(a) - .15, .32 * sin(a) + o, -.5 * sin(a)]; }, r: (v) => .015 * (1 - v) + .001, nu: 8, nv: 14, long: 3, col: (u, v) => mix3([1, 1, 1], C('#5fc3ff'), v) });
  // stars all around
  for (let j = 0; j < 40; j++) { const h = (k) => hash(j, k, 3), a = h(1) * TAU, y = (h(2) - .5) * 1.1, r = 1.0 + .3 * h(3); K.ball({ at: [r * cos(a), y + sign(y) * .18, r * sin(a)], r: (t) => .009 * (.75 + .25 * sin(TAU * (t * 6 + h(4)))), bump: (d) => .35 + .95 * pow(max(abs(d[0]), abs(d[1]), abs(d[2])), 9), nu: 8, nv: 6, col: h(5) > .6 ? C('#ffe9a3') : C('#cfe3ff') }); }
  return K.model({ move: 16 });
}

function donut(q) {
  const K = new Kit(q), R = .62, r = .3, wob = (p, t) => { const y = .035 * sin(TAU * 2 * t), a = .2 * sin(TAU * t), b = .2 * cos(TAU * t); return add([0, y, 0], rotZ(rotX(p, .55 + b), a)); };
  const tor = (u, a, k = 0) => { const rr = r + k, s = .88; return [(R + rr * cos(a)) * sin(u * TAU), rr * sin(a) * s, (R + rr * cos(a)) * cos(u * TAU)]; };
  // edge of the icing: drips outside and inside
  const out = (u) => -.12 - .22 * pow(.5 + .5 * sin(u * TAU * 7 + .6), 3) - .1 * sin(u * TAU * 3 + 1) - .06 * sin(u * TAU * 11), inn = (u) => PI + .1 + .2 * pow(.5 + .5 * sin(u * TAU * 5), 3) + .05 * sin(u * TAU * 8);
  K.group(wob, () => {
    K.tube({ c: (v) => [R * sin(v * TAU), 0, R * cos(v * TAU)], r: () => [r, r * .88], up: [0, 1, 0], nu: 36, nv: 80, dense: .55, col: (u) => { const y = sin(u * TAU), n = 1 - pow(abs(y + .12), .6); return mix3(C('#d98a3e'), C('#ffe0a8'), clamp(n * 1.3 - .15)); } });
    // icing: rows run around the ring, between the inner and the outer edge
    K.part({ nu: 120, nv: 18, exact: false, dense: 1, col: (u, v) => { const a = v; return mix3(mix3(C('#ff6fa5'), C('#ffa9c9'), .5 + .5 * sin(u * TAU * 2 + v * 3)), [1, 1, 1], .5 * Math.exp(-(((v - .36) / .05) ** 2))); }, ring: (v) => (u) => { const a = mix(out(u), inn(u), v), e = pow(max(0, 1 - pow(abs(2 * v - 1), 7)), .5); return tor(u, a, -.01 + .034 * e + .004 * sin(u * TAU * 9) * e); } });
    // chocolate stripes
    K.tube({ c: (v) => { const n = 26, x = v * n, a = PI / 2 + .95 * Math.asin(sin(x * PI)) / (PI / 2) * .98; return tor(v, a, .036); }, r: () => .0105, up: (v) => tor(v, PI / 2, 1), nu: 8, nv: 520, long: 3, col: C('#6b3524') });
    // sprinkles
    const cs = ['#ffe14d', '#5fd0ff', '#ffffff', '#7be07b', '#c79bff', '#ff8a3c'].map(C), pts = [];
    for (let j = 0; pts.length < 78 && j < 4000; j++) { const u = hash(j, 1, 7), a = mix(.12, PI - .1, hash(j, 2, 7)), p = tor(u, a, .042); if (pts.every(o => hypot(...sub(o.p, p)) > .092)) pts.push({ p, u, a, w: hash(j, 3, 7) * PI }); }
    pts.forEach((o, j) => { const n = nrm(sub(tor(o.u, o.a, .2), tor(o.u, o.a, 0))), t1 = nrm(cross(n, [cos(o.w), .3, sin(o.w)])), L = .032; K.tube({ c: (v) => add(o.p, mul(t1, mix(-L, L, v))), r: (v) => .0125 * pill(v, 5), up: n, nu: 8, nv: 7, long: 0, col: cs[j % 6] }); });
  });
  return K.model({ move: 5 });
}

function knot(q) {
  const K = new Kit(q), c = (v) => { const a = v * TAU, r = .56 + .24 * cos(3 * a); return [r * cos(2 * a), r * sin(2 * a), .27 * sin(3 * a)]; };
  // rainbow rope of three strands, with bulges running through it
  for (let j = 0; j < 3; j++) K.tube({ c: (v, t) => { const e = 1e-3, p = c(v), T = nrm(sub(c(v + e), c(v - e))), s = nrm(cross([0, 0, 1], T)), n = cross(T, s), a = TAU * (v * 9 + j / 3 + t), R = .072 * (1 + .28 * pow(.5 + .5 * sin(TAU * (v * 6 - t * 2)), 3)); return add(p, add(mul(s, R * cos(a)), mul(n, R * sin(a)))); }, r: (v, t) => .068 * (1 + .28 * pow(.5 + .5 * sin(TAU * (v * 6 - t * 2)), 3)), up: [0, 0, 1], nu: 16, nv: 240, dense: .75, col: (u, v) => hsl((v + j * .04) % 1, .82, .56 + .13 * sin(u * TAU)) });
  for (let j = 0; j < 9; j++) K.ball({ at: (t) => { const a = TAU * (j / 9 + t), b = TAU * (j * 2 / 9 + t * 2); return [1.02 * cos(a), 1.02 * sin(a), .2 * sin(b)]; }, r: .035, nu: 14, nv: 9, dense: 1.6, col: hsl(j / 9, .8, .66) });
  return K.model({ move: 6 });
}

/** the five regular solids, every face in its own colour; they turn around each other and breathe */
function gem(q) {
  const K = new Kit(q), g = (1 + sqrt(5)) / 2, sg = [1, -1];
  const tetra = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], cube = sg.flatMap(a => sg.flatMap(b => sg.map(c => [a, b, c]))), octa = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const ico = sg.flatMap(a => sg.flatMap(b => [[0, a, b * g], [a, b * g, 0], [b * g, 0, a]])), dod = [...cube, ...sg.flatMap(a => sg.flatMap(b => [[0, a / g, b * g], [a / g, b * g, 0], [b * g, 0, a / g]]))];
  /** faces of a convex solid: every plane through 3 points with all others on one side */
  const faces = (P) => { const seen = new Map(); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) { let n = cross(sub(P[j], P[i]), sub(P[k], P[i])); if (hypot(...n) < 1e-6) continue; n = nrm(n); let d = dot(n, P[i]); if (d < 0) { n = mul(n, -1); d = -d; } if (P.some(p => dot(n, p) > d + 1e-6)) continue; const key = n.map(x => Math.round(x * 1e4) + 0).join(); if (seen.has(key)) continue; const on = P.filter(p => dot(n, p) > d - 1e-6), c = mul(on.reduce(add), 1 / on.length), a = nrm(sub(on[0], c)), b = cross(n, a); on.sort((p, r) => Math.atan2(dot(sub(p, c), b), dot(sub(p, c), a)) - Math.atan2(dot(sub(r, c), b), dot(sub(r, c), a))); seen.set(key, { on, c, n }); } return [...seen.values()]; };
  [[dod, .47, null, .02], [ico, .28, 0, .5], [octa, .28, .25, .1], [cube, .255, .5, .32], [tetra, .29, .75, .8]].forEach(([P0, R, ph, hue], s) => {
    const T = (p, t) => { const q2 = rotY(rotX(p, TAU * (s % 2 ? 1 : 2) * t + s), TAU * (s ? 2 : 1) * t + s * .7); if (!s) return q2; const a = TAU * (t + ph); return [q2[0] + .86 * cos(a), q2[1] + .2 * sin(a * 2 + 1), q2[2] - .86 * sin(a)]; };
    K.group(T, () => faces(P0.map(p => mul(nrm(p), R))).forEach(({ on, c, n }, i, A) => {
      const k = on.length, col = hsl((hue + (s ? .2 : .92) * i / A.length) % 1, .8, .62);
      K.part({ exact: true, nu: k * 4, nv: 5, dense: s ? 1.6 : 1.3, col: (u, v) => mix3(col, [1, 1, 1], .5 * v * v), ring: (v, t) => { const o = mul(n, .012 + (s ? .02 : .07) * (.5 - .5 * cos(TAU * (2 * t + s * .2)))); return (u) => { const x = u * k, j = floor(x + 1e-9) % k, p = mix3(on[j], on[(j + 1) % k], x - floor(x + 1e-9)); return add(o, mix3(p, c, v * .97)); }; } });
    }));
  });
  return K.model({ move: 12 });
}

export const SAMPLES = {
  girl: { make: girl, set: { method: 'wrap', slices: 76, groups: 30, pts: 8192, motion: 'idol', yaw: 0, pitch: .06, zoom: 1.14, rot: false } },
  cat: { make: cat, set: { method: 'wrap', slices: 64, groups: 24, pts: 8192, motion: 'walk', yaw: -.6, pitch: -.14, zoom: 1.08, rot: false } },
  shark: { make: shark, set: { method: 'wrap', slices: 70, groups: 16, pts: 8192, motion: 'move', yaw: -.85, pitch: -.3, zoom: 1.15, rot: false } },
  dragon: { make: dragon, set: { method: 'wrap', slices: 84, groups: 20, pts: 8192, motion: 'move', yaw: .25, pitch: -.3, zoom: 1.15, rot: false } },
  flower: { make: flower, set: { method: 'wrap', slices: 64, groups: 24, pts: 8192, motion: 'move', yaw: 0, pitch: -.18, zoom: 1.12, rot: true } },
  wheel: { make: wheel, set: { method: 'wrap', slices: 64, groups: 24, pts: 8192, motion: 'move', yaw: -.55, pitch: -.12, zoom: 1.1, rot: false } },
  train: { make: train, set: { method: 'wrap', slices: 72, groups: 24, pts: 8192, motion: 'move', yaw: -.85, pitch: -.22, zoom: 1.3, rot: false } },
  castle: { make: castle, set: { method: 'wrap', slices: 76, groups: 20, pts: 8192, motion: 'move', yaw: -.5, pitch: -.13, zoom: 1.2, rot: true } },
  planet: { make: planet, set: { method: 'wrap', slices: 90, groups: 24, pts: 8192, motion: 'move', yaw: 0, pitch: -.42, zoom: 1.2, rot: false } },
  donut: { make: donut, set: { method: 'wrap', slices: 40, groups: 10, pts: 8192, motion: 'move', yaw: 0, pitch: -.3, zoom: 1.05, rot: true } },
  knot: { make: knot, set: { method: 'wrap', slices: 50, groups: 6, pts: 8192, motion: 'move', yaw: 0, pitch: -.1, zoom: 1.05, rot: true } },
  gem: { make: gem, set: { method: 'wrap', slices: 50, groups: 16, pts: 8192, motion: 'move', yaw: 0, pitch: -.25, zoom: 1.15, rot: false } },
};
