// Fourier core: FFT, path helpers and epicycle contours.
export const TAU = Math.PI * 2;

const plans = new Map();
function plan(n) {
  let p = plans.get(n);
  if (p) return p;
  const c = new Float64Array(n >> 1), s = new Float64Array(n >> 1), rev = new Uint32Array(n);
  for (let i = 0; i < n >> 1; i++) { c[i] = Math.cos(TAU * i / n); s[i] = Math.sin(TAU * i / n); }
  const bits = Math.round(Math.log2(n));
  for (let i = 0; i < n; i++) {
    let r = 0, x = i;
    for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
    rev[i] = r;
  }
  p = { c, s, rev };
  plans.set(n, p);
  return p;
}

/** In-place radix-2 FFT (length must be a power of two). No scaling. */
export function fft(re, im, inverse = false) {
  const n = re.length, { c, s, rev } = plan(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  const sg = inverse ? 1 : -1;
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const wr = c[k], wi = sg * s[k], a = i + j, b = a + half;
        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  }
}

export function nextPow2(n) { let p = 1; while (p < n) p <<= 1; return p; }

/** Resample a polyline to n points evenly spaced by arc length. */
export function resample(pts, n) {
  if (pts.length < 2) return pts.slice();
  const d = new Float64Array(pts.length);
  for (let i = 1; i < pts.length; i++) d[i] = d[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const tl = d[d.length - 1];
  if (!tl) return pts.slice(0, Math.min(pts.length, n));
  const step = tl / n, res = new Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const tgt = i * step;
    while (j < d.length - 2 && d[j + 1] < tgt) j++;
    const sl = d[j + 1] - d[j], t = sl ? Math.min(1, (tgt - d[j]) / sl) : 0;
    res[i] = { x: pts[j].x + (pts[j + 1].x - pts[j].x) * t, y: pts[j].y + (pts[j + 1].y - pts[j].y) * t };
  }
  return res;
}

/** n passes of a [1/4, 1/2, 1/4] smoothing filter, endpoints fixed. */
export function smooth(pts, n) {
  if (pts.length < 3 || n < 1) return pts;
  let p = pts;
  for (let pass = 0; pass < n; pass++) {
    const r = [p[0]];
    for (let i = 1; i < p.length - 1; i++) r.push({ x: .25 * p[i - 1].x + .5 * p[i].x + .25 * p[i + 1].x, y: .25 * p[i - 1].y + .5 * p[i].y + .25 * p[i + 1].y });
    r.push(p[p.length - 1]);
    p = r;
  }
  return p;
}

/**
 * Spectrum of M complex samples (re, im), sorted by amplitude.
 * Returns { F: frequencies, R/I: normalized coefficients, A: amplitudes }.
 */
export function spectrum(re, im) {
  const M = re.length;
  fft(re, im, false);
  const idx = new Uint32Array(M), A = new Float64Array(M);
  for (let j = 0; j < M; j++) { re[j] /= M; im[j] /= M; A[j] = Math.hypot(re[j], im[j]); idx[j] = j; }
  idx.sort((a, b) => A[b] - A[a]);
  const F = new Int32Array(M), R = new Float64Array(M), I = new Float64Array(M), AA = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    const j = idx[i];
    F[i] = j < M / 2 ? j : j - M; R[i] = re[j]; I[i] = im[j]; AA[i] = A[j];
  }
  return { F, R, I, A: AA, M };
}

/** Points of the curve rebuilt from the n largest terms (inverse FFT). Interleaved x,y. */
export function rebuild(sp, n) {
  const M = sp.M; n = Math.max(0, Math.min(n, M));
  const re = new Float64Array(M), im = new Float64Array(M);
  for (let i = 0; i < n; i++) { const j = sp.F[i] < 0 ? sp.F[i] + M : sp.F[i]; re[j] = sp.R[i]; im[j] = sp.I[i]; }
  fft(re, im, true);
  const out = new Float32Array(M * 2);
  for (let m = 0; m < M; m++) { out[2 * m] = re[m]; out[2 * m + 1] = im[m]; }
  return out;
}

/** Put the terms back in order of size (after some were changed by hand). */
export function resort(sp) {
  const idx = Uint32Array.from(sp.A, (_, i) => i).sort((a, b) => sp.A[b] - sp.A[a]);
  for (const k of ['F', 'R', 'I', 'A']) { const o = sp[k], n = new o.constructor(o.length); for (let i = 0; i < idx.length; i++) n[i] = o[idx[i]]; sp[k] = n; }
  return sp;
}
/** Replace single terms: edits = { frequency: [re, im] }. */
export function applyEdits(sp, edits) {
  for (let i = 0; i < sp.M; i++) { const e = edits[sp.F[i]]; if (e) { sp.R[i] = e[0]; sp.I[i] = e[1]; sp.A[i] = Math.hypot(e[0], e[1]); } }
  return resort(sp);
}

/** Tip of the epicycle chain at time t using the n largest terms (relative to the centre). */
export function tipAt(sp, t, n) {
  let x = 0, y = 0;
  n = Math.min(n, sp.M);
  for (let i = 0; i < n; i++) {
    const a = sp.F[i] * t, c = Math.cos(a), s = Math.sin(a);
    x += sp.R[i] * c - sp.I[i] * s; y += sp.R[i] * s + sp.I[i] * c;
  }
  return [x, y];
}

/**
 * Build a 2D epicycle contour. Open strokes are traced as a round trip
 * (there and back) and drawn only for the first half, so they don't fold back.
 */
export function buildContour(pts, color) {
  let src = pts, open = false;
  if (pts.length > 2) {
    const a = pts[0], z = pts[pts.length - 1];
    if ((a.x - z.x) ** 2 + (a.y - z.y) ** 2 > 100) { open = true; src = pts.concat(pts.slice(1, -1).reverse()); }
  }
  const M = Math.min(4096, Math.max(64, nextPow2(src.length)));
  const s = resample(src, M);
  let ox = 0, oy = 0;
  for (const p of s) { ox += p.x; oy += p.y; }
  ox /= s.length; oy /= s.length;
  const re = new Float64Array(M), im = new Float64Array(M);
  for (let i = 0; i < s.length; i++) { re[i] = s[i].x - ox; im[i] = s[i].y - oy; }
  const sp = spectrum(re, im);
  return { sp, ox, oy, te: open ? Math.PI : TAU, color, pts, dx: 0, dy: 0, tm: 0, done: false, rec: null, recN: -1, pause: 0 };
}
