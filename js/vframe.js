// One video frame -> groups of outlines, each with its own Fourier series. Plain numbers in, plain numbers out,
// so the same code runs in the background workers and, where there are none, on the page itself.
import { spectrum, smooth, fft, TAU } from './fourier.js';
import { canny, trace, chain, joinResample } from './edges.js';

/** Split chained paths into k groups at the widest gaps (keeps the paths, so jumps stay hidden). */
function split(paths, k) {
  const { order, gaps } = chain(paths);
  if (!order.length || k <= 1) return [order];
  const cut = new Set(gaps.map((g, i) => [g, i]).sort((a, b) => b[0] - a[0]).slice(0, k - 1).map(x => x[1]));
  const out = [[order[0]]];
  for (let i = 1; i < order.length; i++) { if (cut.has(i - 1)) out.push([]); out[out.length - 1].push(order[i]); }
  // fewer outlines than groups: cut the longest runs in two until there are enough
  const size = (g) => g.reduce((s, p) => s + p.length, 0);
  while (out.length < k) {
    let bi = 0; out.forEach((g, i) => { if (size(g) > size(out[bi])) bi = i; });
    const g = out[bi], tot = size(g);
    if (tot < 48) break;
    let a, b;
    if (g.length > 1) {
      let acc = 0, j = 0; while (j < g.length - 1 && acc + g[j].length < tot / 2) acc += g[j++].length;
      a = g.slice(0, Math.max(1, j)); b = g.slice(Math.max(1, j));
    } else { const p = g[0], h = p.length >> 1; a = [p.slice(0, h + 1)]; b = [p.slice(h)]; }
    out.splice(bi, 1, a, b);
  }
  return out;
}
/** average colour of the outline -> bright enough to read on a dark background */
function vivid(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0; if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const s0 = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `hsl(${Math.round(h * 60)},${Math.round(Math.max(.55, s0) * 100)}%,${Math.round(Math.min(.75, Math.max(.6, l)) * 100)}%)`;
}
/** colour of every point: sample the frame, smooth along the line, lift to read on dark, pack into a 6x6x6 bin id (0..215) */
export const NQ = 6;
function pointBins(d, aw, ah, xs, ys, M) {
  const C = [0, 1, 2].map(() => new Float32Array(M)), out = new Uint8Array(M), W = 4;
  for (let m = 0; m < M; m++) {
    const cx = Math.round(xs[m]), cy = Math.round(ys[m]); let r = 0, g = 0, b = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = (Math.min(ah - 1, Math.max(0, cy + dy)) * aw + Math.min(aw - 1, Math.max(0, cx + dx))) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; }
    C[0][m] = r / 9; C[1][m] = g / 9; C[2][m] = b / 9;
  }
  for (let m = 0; m < M; m++) {
    let r = 0, g = 0, b = 0;
    for (let k = -W; k <= W; k++) { const j = (m + k + M) % M; r += C[0][j]; g += C[1][j]; b += C[2][j]; }
    r /= 2 * W + 1; g /= 2 * W + 1; b /= 2 * W + 1;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, dd = (mx - mn) / 255;
    const s = dd ? dd / (1 - Math.abs(2 * l - 1) + 1e-6) : 0, s2 = Math.min(1, s * 1.35), l2 = Math.min(.8, Math.max(.55, l));
    const c = (1 - Math.abs(2 * l2 - 1)) * s2, h = dd ? (mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4) : 0, x2 = c * (1 - Math.abs(h % 2 - 1)), mm = l2 - c / 2;
    const q = [[c, x2, 0], [x2, c, 0], [0, c, x2], [0, x2, c], [x2, 0, c], [c, 0, x2]][Math.min(5, Math.floor(h))];
    const f = v => Math.min(NQ - 1, Math.max(0, Math.round((v + mm) * (NQ - 1))));
    out[m] = f(q[0]) * NQ * NQ + f(q[1]) * NQ + f(q[2]);
  }
  return out;
}
/** d: RGBA pixels. Returns the groups of this frame: { sp, jump, mx, my, col, bins }. */
export function analyseFrame(d, aw, ah, { thr, pts, groups: k }) {
  const sub = new Float32Array(2 * aw * ah);
  let paths = trace(canny(d, aw, ah, thr, sub), aw, ah, 6, sub);
  if (paths.length > 700) paths = paths.slice(0, 700);
  paths = paths.map(q => smooth(q, 1));
  const out = []; if (!paths.length) return out;
  const parts = split(paths, k), lens = parts.map(g => g.reduce((s, p) => s + p.length, 0)), tot = lens.reduce((a, b) => a + b, 0);
  parts.forEach((g, gi) => {
    // points for this group: its share of the budget, rounded down to a power of two
    let M = 64; while (M * 2 <= pts * 1.5 * lens[gi] / tot && M * 2 <= pts) M *= 2;
    const jr = joinResample(g, M); if (!jr) return;
    let mx = 0, my = 0, r = 0, gg = 0, b = 0;
    for (let m = 0; m < M; m++) { mx += jr.xs[m]; my += jr.ys[m]; const o = (Math.min(ah - 1, Math.max(0, Math.round(jr.ys[m]))) * aw + Math.min(aw - 1, Math.max(0, Math.round(jr.xs[m])))) * 4; r += d[o]; gg += d[o + 1]; b += d[o + 2]; }
    mx /= M; my /= M;
    const bins = pointBins(d, aw, ah, jr.xs, jr.ys, M);
    for (let m = 0; m < M; m++) { jr.xs[m] -= mx; jr.ys[m] -= my; }
    const s = spectrum(jr.xs, jr.ys), sp = { F: Int16Array.from(s.F), R: Float32Array.from(s.R), I: Float32Array.from(s.I), A: Float32Array.from(s.A), M };
    out.push({ sp, jump: jr.jump, mx, my, col: vivid(r / M, gg / M, b / M), bins });
  });
  return out;
}
export const buffers = (groups) => groups.flatMap(g => [g.sp.F.buffer, g.sp.R.buffer, g.sp.I.buffer, g.sp.A.buffer, g.jump.buffer, g.bins.buffer]);

// ---------- from frame to frame
/** Start (and direction) of curve b that fits curve a best, found with the spectra: every shift is tried at once. */
function bestShift(a, b) {
  const n = Math.min(256, a.M, b.M), H = n / 2, get = (sp) => { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < sp.M; i++) { const f = sp.F[i]; if (f > -H && f < H) { const j = (f + n) % n; re[j] = sp.R[i]; im[j] = sp.I[i]; } } return [re, im]; };
  const [ar, ai] = get(a), [br, bi] = get(b); let best = null;
  for (const rev of [false, true]) {
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let k = 0; k < n; k++) { const j = rev ? (n - k) % n : k, x = br[j], y = bi[j]; re[k] = ar[k] * x + ai[k] * y; im[k] = ar[k] * y - ai[k] * x; } // conj(A) * B
    fft(re, im, true);
    for (let s = 0; s < n; s++) if (!best || re[s] > best.v) best = { v: re[s] + (rev ? 0 : 1e-6), rev, s: s / n };
  }
  return best;
}
/** Make group g start at another point (and run the other way round). s: fraction of a turn. */
function turn(g, s, rev) {
  const { sp } = g, M = sp.M, sh = Math.round(s * M) % M; if (!sh && !rev) return;
  // forwards: z'(m) = z(m + sh); backwards: z'(m) = z(-(m + sh))
  for (let i = 0; i < M; i++) {
    let f = sp.F[i]; if (rev) { f = -f; if (f === M / 2) f = -M / 2; sp.F[i] = f; }
    const a = TAU * f * sh / M, c = Math.cos(a), d = Math.sin(a), x = sp.R[i], y = sp.I[i]; sp.R[i] = x * c - y * d; sp.I[i] = x * d + y * c;
  }
  const j0 = g.jump, b0 = g.bins, J = new Uint8Array(M), B = new Uint8Array(M);
  for (let m = 0; m < M; m++) { const k = rev ? ((-(m + sh) - 1) % M + M) % M : (m + sh) % M; J[m] = j0[k]; B[m] = b0[k]; }
  g.jump = J; g.bins = B;
}
/** Give the groups of this frame the names (ids) of the groups they continue, and let their circles start at the same place. */
export function follow(prev, cur, size) {
  const used = new Set(), pairs = [];
  if (prev) cur.forEach((g, i) => prev.forEach((p, j) => { const d = Math.hypot(g.mx - p.mx, g.my - p.my) / size + .5 * Math.abs(Math.log((g.sp.A[0] + 1) / (p.sp.A[0] + 1))); if (d < .55) pairs.push([d, i, j]); }));
  pairs.sort((a, b) => a[0] - b[0]);
  const ti = new Set(), tj = new Set();
  for (const [, i, j] of pairs) { if (ti.has(i) || tj.has(j)) continue; ti.add(i); tj.add(j); const g = cur[i], p = prev[j], b = bestShift(p.sp, g.sp); turn(g, b.s, b.rev); g.id = p.id; used.add(p.id); }
  let id = 0; for (const g of cur) if (g.id == null) { while (used.has(id)) id++; g.id = id; used.add(id); }
  return cur;
}
