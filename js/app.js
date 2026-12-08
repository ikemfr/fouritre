// FouriTre main: 2D epicycle scene, UI, input, export.
import { TAU, resample, smooth, buildContour, rebuild, spectrum } from './fourier.js';
import { canny, boundary, trace, group, startTopLeft } from './edges.js';
import { evalLap, lapFitPath } from './laplace.js';
import * as I18N from './i18n.js';
import { pack, unpack, compact, expand, shareFile, snsLinks } from './share.js';

const { T } = I18N;
const $ = (id) => document.getElementById(id);
const PAL = ['#f5c451', '#34d399', '#a78bfa', '#60a5fa', '#f87171', '#38bdf8', '#a3e635', '#fb923c', '#e879f9', '#22d3ee', '#facc15', '#4ade80', '#818cf8', '#f472b6', '#2dd4bf'];
const NMAX = 5000, LAPMAX = 64, LAPN = 256;
const SWATCH = [['#f5c451', 'cnGold'], ['#ffffff', 'cnWhite'], ['#ff5a6e', 'cnRed'], ['#ff9f43', 'cnOrange'], ['#ffe066', 'cnYellow'], ['#34d399', 'cnGreen'], ['#22d3ee', 'cnCyan'], ['#6d8cff', 'cnBlue'], ['#a78bfa', 'cnViolet'], ['#f472b6', 'cnPink'], ['#8b96b3', 'cnGray'], ['#000000', 'cnBlack']];
const THEMES = {
  night: { tr: '#f5c451', ci: '#6d8cff', bg: '#070a12', gr: '#16223f' },
  chalk: { tr: '#f4f1e4', ci: '#9fd8a6', bg: '#1d3a2e', gr: '#2b5040' },
  paper: { tr: '#1f2937', ci: '#e0567acc', bg: '#f6f1e7', gr: '#e3d9c5' },
  neon: { tr: '#ff3df0', ci: '#22d3ee', bg: '#05010f', gr: '#1f0b40' },
  ocean: { tr: '#7df9ff', ci: '#3b82f6', bg: '#04172b', gr: '#0d2c4d' },
  sunset: { tr: '#ffd166', ci: '#ef476f', bg: '#2b0f2e', gr: '#4a1d4d' },
};
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
};

// ---------------------------------------------------------------- state
const S = {
  ui: store.get('fouritre-ui') === 'pro' ? 'pro' : 'simple',
  mode: 'draw', scene: '2d', playing: true,
  N: 400, dur: 5, lw: 2, wt: 6, sm: 3, cshow: 16,
  img: { thr: 60, k: 100, mono: false },
  txt: { sz: 160, grp: 'char' },
  basis: 'fourier',
  fx: { rain: false, spark: false, mirror: false, glow: false, kaleido: false, comet: false, trail: false, stars: false, taper: false, circles: true, dots: true, loop: false, sync: false },
  lineCol: 'src', // video / 3D: 'src' colours of the model or video, 'mono' the set colours, 'multi' one colour per circle group
  kal: 6, colTgt: 'tr',
  mir: { ang: 90, pos: 50, axis: true },
  col: { tr: '#f5c451', ci: '#6d8cff', bg: '#070a12', gr: '#16223f' }, bgStyle: 'grid', gsp: 40,
  tool: null, // 'move' | 'copy' | 'del'
  splane: true,
};
let layers = [], undoStack = [], redoStack = [], clipboard = null, lastImg = null, reveal = null;
let particles = [], stroke = null, stab = [], dragging = null;
const scenes = {};

// ---------------------------------------------------------------- canvas
const cv = $('cv'), cx = cv.getContext('2d'), stage = $('stage');
let W = 0, H = 0, dp = 1, quality = 1;
const fz = document.createElement('canvas'), fzx = fz.getContext('2d');
const tl = document.createElement('canvas'), tlx = tl.getContext('2d'); // afterimage of the circles
// Static parts live on their own layers under the main canvas, so a frame only redraws what moves.
// For pictures and recordings everything is flattened back into the main canvas (flatMode).
const bgc = document.createElement('canvas'), bgx = bgc.getContext('2d');
for (const c of [bgc, tl, fz]) { c.className = 'layer'; c.setAttribute('aria-hidden', 'true'); stage.insertBefore(c, cv); }
let flatMode = false, bgKey = '';
const setVis = (el, v) => { const d = v ? '' : 'hidden'; if (el.style.visibility !== d) el.style.visibility = d; };
let fzDirty = true, stars = [];
function resize() {
  dp = Math.max(.75, Math.min(window.devicePixelRatio || 1, 2) * quality);
  W = stage.clientWidth; H = stage.clientHeight;
  cv.width = Math.round(W * dp); cv.height = Math.round(H * dp);
  fz.width = cv.width; fz.height = cv.height; tl.width = cv.width; tl.height = cv.height; bgKey = '';
  cx.setTransform(dp, 0, 0, dp, 0, 0); tlx.setTransform(dp, 0, 0, dp, 0, 0);
  fzDirty = true;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  stars = Array.from({ length: Math.round(W * H / 2600) }, () => ({ x: rnd() * W, y: rnd() * H, r: .3 + rnd() * rnd() * 1.6, ph: rnd() * TAU, sp: .5 + rnd() * 2 }));
  const sc = scenes[S.scene]; if (sc && sc.resize) sc.resize();
}
resize();
new ResizeObserver(resize).observe(stage);

// ---------------------------------------------------------------- helpers
const hexC = {};
/** '#rrggbb' or '#rrggbbaa' -> [r, g, b, a(0..1)] */
function rgb(h) { return hexC[h] || (hexC[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), h.length > 7 ? parseInt(h.slice(7, 9), 16) / 255 : 1]); }
function rgba(h, a) { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${+(a * c[3]).toFixed(3)})`; }
const hex6 = (h) => h.slice(0, 7);
const alphaOf = (h) => rgb(h)[3];
const withAlpha = (h, a) => a >= .995 ? hex6(h) : hex6(h) + Math.round(a * 255).toString(16).padStart(2, '0');
const nToV = (n) => Math.round(Math.log(Math.max(1, n)) / Math.log(NMAX) * 1000);
const vToN = (v) => Math.max(1, Math.round(Math.pow(NMAX, v / 1000)));
let toastT = 0;
function toast(msg, ok) {
  const t = $('toast'); t.textContent = msg; t.classList.toggle('ok', !!ok); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const isMobile = () => matchMedia('(max-width: 880px)').matches;
function closeSheet() { if (!isMobile()) return; $('ctrl').classList.remove('open'); $('b-panel').setAttribute('aria-expanded', 'false'); }
function heroVisible(v) { $('hero').classList.toggle('h', !v); }
const effN = () => (reveal ? Math.round(reveal.n) : S.N);

// ---------------------------------------------------------------- contours
function prep(c) {
  let a = Infinity, b = Infinity, e = -Infinity, d = -Infinity;
  for (const p of c.pts) { if (p.x < a) a = p.x; if (p.y < b) b = p.y; if (p.x > e) e = p.x; if (p.y > d) d = p.y; }
  c.bb = [a, b, e, d];
  return c;
}
function make(pts, color) { return prep(buildContour(pts, color)); }
const lapK = () => Math.min(S.N, LAPMAX);
const useLap = (c) => S.basis === 'laplace' && c.lp && c.lp.K === lapK();
/** Samples of contour c for the Laplace (damped spiral) fit, relative to its anchor. */
function lapSamples(c) {
  let src = c.pts;
  if (c.te < TAU) src = c.pts.concat(c.pts.slice(1, -1).reverse());
  const r = resample(src, LAPN), xs = new Float64Array(LAPN), ys = new Float64Array(LAPN);
  for (let i = 0; i < LAPN; i++) { xs[i] = r[i].x - c.ox; ys[i] = r[i].y - c.oy; }
  return { xs, ys };
}
// fitted in a worker (falls back to small slices on this thread)
let lapW = null, lapNoW = false, lapGen = 0, lapBusy = 0, lapSeq = 0;
const lapPend = new Map();
function lapWorker() {
  if (lapW || lapNoW) return lapW;
  try {
    lapW = new Worker(new URL('./lapworker.js', import.meta.url), { type: 'module' });
    lapW.onmessage = (e) => {
      lapBusy--;
      for (const r of e.data.out) {
        const c = lapPend.get(r.id); lapPend.delete(r.id);
        if (c && e.data.gen === lapGen && r.K === lapK()) { c.lp = { K: r.K, fit: r.fit, mx: r.mx, my: r.my, recM: -1, rec: null }; c.recN = -1; fzDirty = true; }
      }
    };
    lapW.onerror = () => { lapW = null; lapNoW = true; lapBusy = 0; lapPend.clear(); };
  } catch (e) { lapNoW = true; }
  return lapW;
}
function lapWork() {
  if (S.basis !== 'laplace' || S.scene !== '2d') return 0;
  const K = lapK(), w = lapWorker(), t0 = performance.now(), pending = new Set(lapPend.values());
  let left = 0;
  const jobs = [];
  for (const l of layers) for (const c of l) {
    if (c.lp && c.lp.K === K) continue;
    left++;
    if (pending.has(c)) continue;
    if (w) { if (lapBusy < 2 && jobs.length < 6) { const id = ++lapSeq; lapPend.set(id, c); jobs.push({ id, K, n: LAPN, rounds: 10, ...lapSamples(c) }); } continue; }
    if (performance.now() - t0 > 12) continue;
    const { xs, ys } = lapSamples(c), { fit, mx, my } = lapFitPath((i) => [xs[i], ys[i]], LAPN, K, LAPN, 10);
    c.lp = { K, fit, mx, my, recM: -1, rec: null }; c.recN = -1; fzDirty = true; left--;
  }
  if (jobs.length) { lapBusy++; w.postMessage({ gen: lapGen, jobs }); }
  return left;
}
function recOf(c) {
  if (useLap(c)) {
    const L = c.lp, k = Math.min(effN(), L.K);
    if (L.recM !== c.sp.M || L.recK !== k) {
      const r = evalLap(L.fit, c.sp.M, k);
      for (let m = 0; m < c.sp.M; m++) { r[2 * m] += L.mx; r[2 * m + 1] += L.my; }
      L.rec = r; L.recM = c.sp.M; L.recK = k;
    }
    c.rec = L.rec; c.recN = -2;
    return c.rec;
  }
  const n = Math.min(effN(), c.sp.M);
  if (c.recN !== n) { c.rec = rebuild(c.sp, n); c.recN = n; }
  return c.rec;
}
function snap() { return JSON.stringify(layers.map(l => l.map(c => ({ pts: c.pts, color: c.color, dx: c.dx, dy: c.dy })))); }
function restore(s) {
  layers = JSON.parse(s).map(l => l.map(c => { const k = make(c.pts, c.color); k.dx = c.dx || 0; k.dy = c.dy || 0; return k; }));
  afterChange();
}
function pushUndo() { undoStack.push(snap()); if (undoStack.length > 40) undoStack.shift(); redoStack = []; updUndo(); }
function undo() { if (!undoStack.length) return; redoStack.push(snap()); restore(undoStack.pop()); updUndo(); }
function redo() { if (!redoStack.length) return; undoStack.push(snap()); restore(redoStack.pop()); updUndo(); }
function updUndo() {
  for (const id of ['b-undo', 'd-undo']) $(id).disabled = !undoStack.length;
  for (const id of ['b-redo', 'd-redo']) $(id).disabled = !redoStack.length;
}
function afterChange() { fzDirty = true; reveal = null; announced = false; heroVisible(S.scene === '2d' && !layers.length); updStatus(); }
function addLayer(cons, keepSheet) {
  if (!cons.length) return;
  if (S.scene !== '2d') selectMode('draw');
  pushUndo(); layers.push(cons); afterChange();
  if (!keepSheet && isMobile()) closeSheet();
}
function restartAll() {
  for (const l of layers) for (const c of l) { c.tm = 0; c.done = false; c.pause = 0; }
  fzDirty = true; particles = []; announced = false;
}

// ---------------------------------------------------------------- rendering
function drawBg(ctx, w, h, opts = {}) {
  if (ctx === cx && !flatMode && opts.bg !== false) {
    ctx.clearRect(0, 0, w, h);
    const key = [W, H, dp, S.col.bg, S.col.gr, S.bgStyle, S.gsp].join();
    if (key !== bgKey) { bgKey = key; bgc.width = cv.width; bgc.height = cv.height; bgx.setTransform(dp, 0, 0, dp, 0, 0); paintBg(bgx, W, H, {}); }
    if (S.fx.stars) drawStars(ctx);
    return;
  }
  paintBg(ctx, w, h, opts);
  if (S.fx.stars) drawStars(ctx);
}
function paintBg(ctx, w, h, opts) {
  if (opts.bg !== false) {
    if (alphaOf(S.col.bg) < 1) ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = S.col.bg; ctx.fillRect(0, 0, w, h);
  } else ctx.clearRect(0, 0, w, h);
  if (S.bgStyle === 'none' || opts.bg === false) return;
  const g = S.gsp;
  if (S.bgStyle === 'grid') {
    ctx.beginPath();
    for (let x = g; x < w; x += g) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); }
    for (let y = g; y < h; y += g) { ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); }
    ctx.strokeStyle = S.col.gr; ctx.lineWidth = .6; ctx.stroke();
  } else {
    ctx.fillStyle = S.col.gr; ctx.beginPath();
    for (let x = g; x < w; x += g) for (let y = g; y < h; y += g) { ctx.moveTo(x + 1.3, y); ctx.arc(x, y, 1.3, 0, TAU); }
    ctx.fill();
  }
}
function drawStars(ctx) {
  const t = performance.now() / 1000, [r, g, b] = rgb(S.col.tr), light = (() => { const c = rgb(S.col.bg); return c[0] + c[1] + c[2] > 380; })();
  ctx.save();
  for (const st of stars) {
    const a = .25 + .75 * (.5 + .5 * Math.sin(st.ph + t * st.sp));
    ctx.fillStyle = light ? `rgba(40,50,80,${a * .5})` : st.r > 1.2 ? `rgba(${r},${g},${b},${a})` : `rgba(220,228,255,${a * .8})`;
    ctx.fillRect(st.x - st.r, st.y - st.r, st.r * 2, st.r * 2);
  }
  ctx.restore();
}
function mirrorMatrix() {
  const a = S.mir.ang * Math.PI / 180, ax = S.mir.pos / 100 * W, ay = S.mir.pos / 100 * H;
  const c = Math.cos(2 * a), s = Math.sin(2 * a);
  // reflection across the line through (ax, ay) with angle a
  return [c, s, s, -c, ax - c * ax - s * ay, ay - s * ax + c * ay];
}
/** Draw fn once, then again for every copy made by the mirror and kaleidoscope effects. */
function withMirror(ctx, fn) {
  const mats = [[1, 0, 0, 1, 0, 0]];
  if (S.fx.kaleido) {
    const n = S.kal, cx0 = W / 2, cy0 = (H - 40) / 2;
    for (let i = 1; i < n; i++) { const a = TAU * i / n, c = Math.cos(a), s = Math.sin(a); mats.push([c, s, -s, c, cx0 - c * cx0 + s * cy0, cy0 - s * cx0 - c * cy0]); }
  }
  if (S.fx.mirror) {
    const m = mirrorMatrix();
    for (const a of mats.slice()) mats.push([m[0] * a[0] + m[2] * a[1], m[1] * a[0] + m[3] * a[1], m[0] * a[2] + m[2] * a[3], m[1] * a[2] + m[3] * a[3], m[0] * a[4] + m[2] * a[5] + m[4], m[1] * a[4] + m[3] * a[5] + m[5]]);
  }
  fn();
  for (let i = 1; i < mats.length; i++) { const a = mats[i]; ctx.save(); ctx.transform(a[0], a[1], a[2], a[3], a[4], a[5]); fn(); ctx.restore(); }
}
/** Stroke rec points [i0, i1] of contour c (indices in samples; wraps at M). */
function strokeRange(ctx, c, i0, i1, tip, fade) {
  const r = c.rec, M = c.sp.M, X = c.ox + c.dx, Y = c.oy + c.dy, lim = 2500;
  const count = i1 - i0;
  if (count < 1 && !tip) return;
  if (S.fx.glow) { ctx.shadowBlur = 12; ctx.shadowColor = S.fx.rain ? 'rgba(255,255,255,.6)' : rgba(c.color, 1); }
  const lw0 = ctx.lineWidth;
  // path through samples s..e; segments longer than ~50px (jumps between joined outlines) are skipped
  const seg = (s, e) => {
    let j = (s % M) * 2, px = r[j] + X, py = r[j + 1] + Y;
    ctx.beginPath(); ctx.moveTo(px, py);
    for (let i = s + 1; i <= e; i++) {
      j = (i % M) * 2; const x = r[j] + X, y = r[j + 1] + Y;
      if ((x - px) * (x - px) + (y - py) * (y - py) > lim) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      px = x; py = y;
    }
  };
  // taper: the line swells and thins along its length like a brush stroke
  const wOf = (s) => (S.fx.taper ? lw0 * (.35 + 1.5 * Math.pow(Math.sin(Math.PI * Math.min(1, s / (c.te < TAU ? M / 2 : M))), 1.5)) : lw0);
  if (S.fx.rain || S.fx.taper) {
    const step = 6;
    for (let s = i0; s <= i1; s += step) {
      const e = Math.min(i1, s + step);
      seg(s, e);
      if (tip && e === i1) ctx.lineTo(tip[0], tip[1]);
      const al = fade ? .25 + .75 * (s - i0) / Math.max(1, count) : .95;
      ctx.strokeStyle = S.fx.rain ? `hsla(${(s / M * 1080 + c.ox) % 360},85%,62%,${al})` : rgba(c.color, al);
      ctx.lineWidth = wOf(s);
      ctx.stroke();
      if (e >= i1) break;
    }
  } else {
    const B = fade ? 6 : 1;
    for (let b = 0; b < B; b++) {
      const s = i0 + Math.floor(count * b / B), e = b === B - 1 ? i1 : i0 + Math.floor(count * (b + 1) / B);
      seg(s, e);
      if (tip && b === B - 1) ctx.lineTo(tip[0], tip[1]);
      ctx.strokeStyle = rgba(c.color, fade ? .3 + .7 * (b + 1) / B : .92);
      ctx.stroke();
    }
  }
  // comet: a bright, wide head on the newest part of the line
  if (S.fx.comet && fade && count > 2) {
    const s0 = Math.max(i0, i1 - Math.max(6, Math.floor(M * .05)));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      seg(s0 + Math.floor((i1 - s0) * k / 3), i1);
      if (tip) ctx.lineTo(tip[0], tip[1]);
      ctx.lineWidth = lw0 * (1.6 + k * 1.1); ctx.strokeStyle = S.fx.rain ? `hsla(${(i1 / M * 1080 + c.ox) % 360},90%,70%,.22)` : rgba(c.color, .22);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.lineWidth = lw0;
  if (S.fx.glow) ctx.shadowBlur = 0;
}
function fullRange(c) { return c.te < TAU ? c.sp.M / 2 : c.sp.M; }
function drawDone(ctx, c) {
  recOf(c);
  ctx.lineWidth = S.lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  withMirror(ctx, () => strokeRange(ctx, c, 0, fullRange(c), null, false));
}
function rebuildFz() {
  fzx.setTransform(1, 0, 0, 1, 0, 0); fzx.clearRect(0, 0, fz.width, fz.height); fzx.setTransform(dp, 0, 0, dp, 0, 0);
  for (const l of layers) for (const c of l) if (c.done && !reveal) drawDone(fzx, c);
  fzDirty = false;
}
/**
 * The chain of rotating circles. Only the first few (largest) circles are drawn boldly, so the idea reads at a glance:
 * big circle -> smaller circle on its rim -> ... -> pen. The many tiny circles after them are folded into one thin tail.
 */
function chainStyle(i, K) { const k = K > 1 ? i / (K - 1) : 0; return { k, cw: 1.5 - .7 * k, aw: 2.8 - 1.8 * k, ca: .6 - .3 * k, aa: .95 - .35 * k, dr: 2.8 - 1.4 * k }; }
const NB = 3, bOf = (i, K) => Math.min(NB - 1, Math.floor((K > 1 ? i / K : 0) * NB)), bStyle = (b, K) => chainStyle(Math.round((b + .5) / NB * (K - 1)), K);
function lighten(c, t) { return [c[0] + (255 - c[0]) * t, c[1] + (255 - c[1]) * t, c[2] + (255 - c[2]) * t]; }
function drawEpi(ctx, c, t, n) {
  const sp = c.sp, X = c.ox + c.dx, Y = c.oy + c.dy;
  const lap = useLap(c), L = c.lp;
  n = lap ? Math.min(n, L.K) : Math.min(n, sp.M);
  const K = S.fx.circles || S.fx.dots ? Math.max(1, Math.min(n, Math.round(S.cshow * (layersCount > 12 ? .25 : layersCount > 4 ? .6 : 1)))) : 0;
  const cc = rgb(S.col.ci), ca = cc[3], arm = lighten(cc, .4);
  const trail = S.fx.trail ? new Path2D() : null;
  let x = X, y = Y;
  if (lap) { x += L.mx; y += L.my; }
  const u = t / TAU; // Laplace terms: c·e^{s u}, s = σ + iω per drawing
  const jx = [], jy = [], jr = [];
  const tail = K < n ? new Path2D() : null; let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) {
    let nx, ny, rad;
    if (lap) {
      const q = L.fit.terms[i], e = Math.exp(q.sr * u), a = q.si * u, co = Math.cos(a) * e, si = Math.sin(a) * e;
      nx = x + q.cr * co - q.ci * si; ny = y + q.cr * si + q.ci * co; rad = q.amp * e;
    } else {
      const a = sp.F[i] * t, co = Math.cos(a), si = Math.sin(a);
      nx = x + sp.R[i] * co - sp.I[i] * si; ny = y + sp.R[i] * si + sp.I[i] * co; rad = sp.A[i];
    }
    if (i < K) { jx.push(x); jy.push(y); jr.push(rad); if (trail && i < 40) { trail.moveTo(x, y); trail.lineTo(nx, ny); } }
    else if (tail) { if (i === K) { tail.moveTo(x, y); sx = x; sy = y; } tail.lineTo(nx, ny); }
    x = nx; y = ny;
  }
  if (K) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // circles / arms / joints, batched into a few paths by size rank (big ones first)
    const cp = [], ap = [], dp = []; for (let q = 0; q < NB; q++) { cp.push(new Path2D()); ap.push(new Path2D()); dp.push(new Path2D()); }
    for (let i = 0; i < K; i++) {
      const bb = bOf(i, K), ex = i + 1 < K ? jx[i + 1] : K < n ? sx : x, ey = i + 1 < K ? jy[i + 1] : K < n ? sy : y;
      if (S.fx.circles && jr[i] >= 1.6) { cp[bb].moveTo(jx[i] + jr[i], jy[i]); cp[bb].arc(jx[i], jy[i], jr[i], 0, TAU); }
      if (S.fx.circles) { ap[bb].moveTo(jx[i], jy[i]); ap[bb].lineTo(ex, ey); }
      if (S.fx.dots) { dp[bb].moveTo(jx[i] + 2, jy[i]); dp[bb].arc(jx[i], jy[i], bStyle(bb, K).dr, 0, TAU); }
    }
    for (let q = 0; q < NB; q++) { const st = bStyle(q, K); ctx.lineWidth = st.cw; ctx.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${st.ca * ca})`; ctx.stroke(cp[q]); if (q === 0) { ctx.fillStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${.04 * ca})`; ctx.fill(cp[q]); } }
    if (tail && S.fx.circles) { ctx.lineWidth = .9; ctx.strokeStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.4 * ca})`; ctx.stroke(tail); }
    for (let q = 0; q < NB; q++) {
      const st = bStyle(q, K), col = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},`;
      ctx.lineWidth = st.aw; ctx.strokeStyle = col + st.aa * ca + ')'; ctx.stroke(ap[q]);
      ctx.fillStyle = col + .9 * ca + ')'; ctx.fill(dp[q]);
    }
    // the pen: a glowing dot so the eye can follow it
    if (S.fx.dots) { ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fillStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.16 * ca})`; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 3.8, 0, TAU); ctx.fillStyle = `rgba(255,255,255,${.95 * ca})`; ctx.fill(); }
    ctx.restore();
  }
  if (trail && S.playing) { tlx.lineWidth = .8; tlx.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${.35 * ca})`; tlx.stroke(trail); }
  return [x, y];
}
/** s-plane: where each term's s = σ + iω sits. Fourier terms all sit on the imaginary axis (σ = 0). */
function drawSPlane(ctx) {
  const all = [];
  for (const l of layers) for (const c of l) if (useLap(c)) for (const q of c.lp.fit.terms) all.push([q, c.color]);
  if (!all.length) return;
  const w = Math.min(220, W * .42), h = Math.min(190, H * .34), x0 = 12, y0 = 12;
  let wm = 4; for (const [q] of all) wm = Math.max(wm, Math.abs(q.si / TAU));
  wm = Math.min(wm, 60);
  // σ is shown on a square-root scale so small departures from the axis are still visible
  const sm = 3, X = (s) => x0 + w / 2 + Math.sign(s) * Math.sqrt(Math.min(1, Math.abs(s) / sm)) * (w / 2 - 12), Y = (o) => y0 + 30 + (h - 52) / 2 - o / wm * (h - 52) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,24,.82)'; ctx.strokeStyle = 'rgba(150,168,220,.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,122,135,.07)'; ctx.fillRect(X(0), y0 + 1, w / 2 - 1, h - 2);
  ctx.fillStyle = 'rgba(67,212,192,.07)'; ctx.fillRect(x0 + 1, y0 + 1, w / 2 - 1, h - 2);
  ctx.strokeStyle = 'rgba(150,168,220,.35)'; ctx.beginPath(); ctx.moveTo(x0 + 6, Y(0)); ctx.lineTo(x0 + w - 6, Y(0)); ctx.stroke();
  ctx.strokeStyle = '#f5c451'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(0), y0 + 26); ctx.lineTo(X(0), y0 + h - 20); ctx.stroke();
  for (const [q, col] of all.slice(0, 600)) {
    const px = X(q.sr), py = Y(Math.max(-wm, Math.min(wm, q.si / TAU)));
    const r = Math.max(1.6, Math.min(5, 1.2 + Math.sqrt(q.amp) * .35));
    ctx.strokeStyle = col; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r); ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r); ctx.stroke();
  }
  ctx.font = '600 11px Inter, "Noto Sans JP", sans-serif'; ctx.fillStyle = '#eef1f8'; ctx.textBaseline = 'top';
  ctx.fillText(T('spTitle'), x0 + 9, y0 + 7);
  ctx.font = '10.5px Inter, "Noto Sans JP", sans-serif'; ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#43d4c0'; ctx.fillText(T('spDecay'), x0 + 8, y0 + h - 6);
  ctx.fillStyle = '#ff7a87'; ctx.textAlign = 'right'; ctx.fillText(T('spGrow'), x0 + w - 8, y0 + h - 6);
  ctx.fillStyle = '#f5c451'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(T('spAxis'), X(0) + 5, y0 + 27);
  ctx.restore();
}
let layersCount = 0, announced = false;
function drawMirAxis(ctx) {
  if (!S.fx.mirror || !S.mir.axis) return;
  const a = S.mir.ang * Math.PI / 180, ax = S.mir.pos / 100 * W, ay = S.mir.pos / 100 * H, L = Math.max(W, H) * 2;
  ctx.save(); ctx.strokeStyle = 'rgba(181,151,255,.45)'; ctx.lineWidth = 1; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(ax - Math.cos(a) * L, ay - Math.sin(a) * L); ctx.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); ctx.stroke(); ctx.restore();
}
let lapLeft = 0;
/** "Start from one": the number of terms grows 1 → N on a log scale (all scenes). */
function stepReveal(fdt) {
  if (!reveal || !S.playing) return;
  reveal.t += fdt;
  const p = Math.min(1, reveal.t / reveal.T);
  const n = Math.max(1, Math.round(Math.pow(reveal.to, p)));
  if (n !== Math.round(reveal.n)) { reveal.n = n; $('o-nc').value = n; }
  if (p >= 1) {
    reveal = null; outN();
    if (S.scene === '2d') { for (const l of layers) for (const c of l) { c.done = true; } fzDirty = true; }
    else { const sc = scenes[S.scene]; if (sc && sc.revealEnd) sc.revealEnd(); }
  }
}
function step2D(fdt) {
  lapLeft = lapWork();
  let maxM = 1; layersCount = 0;
  for (const l of layers) for (const c of l) { if (c.sp.M > maxM) maxM = c.sp.M; layersCount++; }
  if (!S.playing) return;
  let finished = 0, total = 0;
  for (const l of layers) for (const c of l) {
    total++;
    if (c.done) {
      finished++;
      if (S.fx.loop && !reveal) { c.pause -= fdt; if (c.pause <= 0) { c.done = false; c.tm = 0; fzDirty = true; } }
      continue;
    }
    const base = (reveal ? TAU : c.te) * fdt / S.dur;
    c.tm += S.fx.sync || reveal ? base : base * Math.min(4, maxM / c.sp.M);
    if (reveal) { if (c.tm > TAU) c.tm -= TAU; continue; }
    if (c.tm >= c.te) {
      c.tm = c.te; c.done = true; c.pause = .8; finished++;
      if (!fzDirty) drawDone(fzx, c);
    }
  }
  if (total && finished === total && !announced && !reveal) {
    announced = true;
    toast(T('done1', { n: Math.min(S.N, maxM) }), true);
    if (!store.get('fouritre-tipN')) { store.set('fouritre-tipN', '1'); setTimeout(() => toast(T('tipN')), 2800); }
  }
}
function draw2D(ctx, opts = {}) {
  const flat = ctx !== cx || flatMode;
  drawBg(ctx, W, H, opts);
  drawMirAxis(ctx);
  if (S.fx.trail) {
    if (S.playing && ctx === cx) { tlx.save(); tlx.setTransform(1, 0, 0, 1, 0, 0); tlx.globalCompositeOperation = 'destination-out'; tlx.fillStyle = 'rgba(0,0,0,.06)'; tlx.fillRect(0, 0, tl.width, tl.height); tlx.restore(); }
    if (flat) ctx.drawImage(tl, 0, 0, W, H);
  }
  if (fzDirty) rebuildFz();
  if (flat) ctx.drawImage(fz, 0, 0, W, H);
  const n = effN();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const l of layers) for (const c of l) {
    if (c.done && !reveal) continue;
    recOf(c);
    const tip0 = drawEpi(ctx, c, c.tm, n);
    ctx.lineWidth = S.lw;
    if (reveal) {
      withMirror(ctx, () => strokeRange(ctx, c, 0, fullRange(c), null, false));
    } else {
      const k = Math.floor(c.tm / TAU * c.sp.M);
      withMirror(ctx, () => strokeRange(ctx, c, 0, k, tip0, true));
    }
    if (S.fx.comet) {
      const g = ctx.createRadialGradient(tip0[0], tip0[1], 0, tip0[0], tip0[1], 16);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.3, rgba(c.color, .55)); g.addColorStop(1, rgba(c.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tip0[0], tip0[1], 16, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(tip0[0], tip0[1], 3, 0, TAU); ctx.fillStyle = c.color; ctx.fill();
    if (S.fx.spark && S.playing && Math.random() < .35) particles.push({ x: tip0[0], y: tip0[1], vx: (Math.random() - .5) * 2.2, vy: (Math.random() - .5) * 2.2, life: 1, color: S.fx.rain ? `hsl(${Math.random() * 360},90%,65%)` : c.color });
  }
  if (S.basis === 'laplace' && S.splane && opts.bg !== false && layers.length) drawSPlane(ctx);
  if (stroke && stroke.length > 1) {
    ctx.beginPath(); ctx.moveTo(stroke[0].x, stroke[0].y);
    for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
    ctx.strokeStyle = rgba(S.col.tr, .75); ctx.lineWidth = S.lw; ctx.stroke();
  }
}
function drawParticles(ctx, fdt) {
  if (!particles.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const k = fdt * 60;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (S.playing) { p.x += p.vx * k; p.y += p.vy * k; p.life -= .03 * k; }
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 + p.life * 2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- main loop
let lastT = 0, statusT = 0, capture = null;
function frame(ts) {
  const fdt = lastT ? Math.min((ts - lastT) / 1000, .1) : 1 / 60;
  lastT = ts;
  const sc = scenes[S.scene];
  setVis(bgc, !flatMode); setVis(fz, !flatMode && S.scene === '2d'); setVis(tl, !flatMode && S.scene === '2d' && S.fx.trail);
  stepReveal(fdt);
  if (S.scene === '2d') { step2D(fdt); draw2D(cx); }
  else if (sc) sc.draw(cx, fdt);
  else drawBg(cx, W, H);
  drawParticles(cx, fdt);
  if (capture) capture.tick(fdt);
  if ((statusT += fdt) > .25) { statusT = 0; updStatus(); }
  adapt(fdt);
  requestAnimationFrame(frame);
}
// Adaptive resolution: when frames get slow, render fewer pixels (and go back up when there is room).
let ema = 1 / 60, slowF = 0, fastF = 0, upAt = -1e9, noUp = false;
function adapt(fdt) {
  if (capture || flatMode || document.hidden || fdt >= .1) return;
  ema += (fdt - ema) * .05;
  const now = performance.now();
  if (ema > 1 / 40) {
    fastF = 0;
    if (++slowF > 90 && quality > .5) {
      if (now - upAt < 8000) noUp = true; // going up made it slow again: stay here
      quality = quality > .8 ? .75 : .5; slowF = 0; ema = 1 / 60; resize();
    }
  } else {
    slowF = Math.max(0, slowF - 1);
    if (quality < 1 && !noUp && ema < 1 / 50 && ++fastF > 900) { quality = quality < .6 ? .75 : 1; fastF = 0; upAt = now; resize(); }
  }
}

function updStatus() {
  let txt = '';
  if (S.scene === '2d') {
    if (layers.length) {
      let pts = 0, nl = 0, mx = 0;
      for (const l of layers) for (const c of l) { pts += c.pts.length; nl++; if (c.sp.M > mx) mx = c.sp.M; }
      txt = S.basis === 'laplace'
        ? `${nl} ${T('stGroups')} · ${lapK()} ${T('stSpirals')}${lapLeft ? ' · ' + T('stLapCalc', { n: lapLeft }) : ''}`
        : `${pts} ${T('stPts')} · ${nl} ${T('stGroups')} · ${Math.min(effN(), mx)} ${T('stCircles')}`;
    }
  } else if (scenes[S.scene] && scenes[S.scene].status) txt = scenes[S.scene].status();
  const st = $('status');
  if (st.textContent !== txt) st.textContent = txt;
}

// ---------------------------------------------------------------- input
function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function hitLayer(p) {
  let best = -1, bestA = Infinity;
  layers.forEach((l, i) => l.forEach(c => {
    const [a, b, e, d] = c.bb, pad = 14;
    if (p.x >= a + c.dx - pad && p.x <= e + c.dx + pad && p.y >= b + c.dy - pad && p.y <= d + c.dy + pad) {
      const area = (e - a) * (d - b);
      if (area < bestA) { bestA = area; best = i; }
    }
  }));
  return best;
}
let activePtr = null;
cv.addEventListener('pointerdown', (e) => {
  closeSheet();
  if (activePtr !== null && S.scene === '2d') return;
  const sc = scenes[S.scene];
  if (S.scene !== '2d') { if (sc && sc.down) sc.down(e, pos(e)); return; }
  activePtr = e.pointerId; cv.setPointerCapture(e.pointerId);
  const p = pos(e);
  if (S.tool) {
    const i = hitLayer(p);
    // pressing on empty space leaves the tool and starts a normal stroke, so drawing never gets "stuck"
    if (i < 0 && S.tool !== 'copy') { setTool(null); toast(T('toolOff')); }
    else {
    if (S.tool === 'move' && i >= 0) { pushUndo(); dragging = { i, x: p.x, y: p.y }; cv.style.cursor = 'grabbing'; }
    else if (S.tool === 'del' && i >= 0) { pushUndo(); layers.splice(i, 1); afterChange(); toast(T('deleted')); }
    else if (S.tool === 'copy' && i >= 0) {
      clipboard = layers[i].map(c => ({ pts: c.pts, color: c.color, dx: c.dx, dy: c.dy }));
      $('b-paste').disabled = false; setTool(null); toast(T('copied'));
    }
    if (S.tool === 'del' && !layers.length) setTool(null);
    return;
    }
  }
  heroVisible(false);
  stab = [p]; stroke = [p];
});
cv.addEventListener('pointermove', (e) => {
  if (S.scene !== '2d') { const sc = scenes[S.scene]; if (sc && sc.move) sc.move(e, pos(e)); return; }
  if (e.pointerId !== activePtr) return;
  const p = pos(e);
  if (dragging) {
    const dx = p.x - dragging.x, dy = p.y - dragging.y; dragging.x = p.x; dragging.y = p.y;
    for (const c of layers[dragging.i]) { c.dx += dx; c.dy += dy; }
    fzDirty = true; return;
  }
  if (!stroke) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of evs.length ? evs : [e]) {
    const q = pos(ev);
    stab.push(q); if (stab.length > S.wt) stab.shift();
    let sx = 0, sy = 0; for (const s of stab) { sx += s.x; sy += s.y; }
    const pp = { x: sx / stab.length, y: sy / stab.length }, l = stroke[stroke.length - 1];
    if ((pp.x - l.x) ** 2 + (pp.y - l.y) ** 2 > 3) stroke.push(pp);
  }
});
function endPtr(e) {
  if (S.scene !== '2d') { const sc = scenes[S.scene]; if (sc && sc.up) sc.up(e, pos(e)); return; }
  if (e.pointerId !== activePtr) return;
  activePtr = null;
  if (dragging) { dragging = null; cv.style.cursor = cursorFor(); fzDirty = true; return; }
  if (!stroke) return;
  const s = stroke; stroke = null;
  if (s.length > 8) addLayer([make(smooth(s, S.sm), S.col.tr)], true);
  else heroVisible(!layers.length);
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', (e) => { const sc = scenes[S.scene]; if (sc && sc.wheel) { e.preventDefault(); sc.wheel(e); } }, { passive: false });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
function cursorFor() { return S.scene === '3d' ? 'grab' : S.tool === 'move' ? 'grab' : S.tool === 'del' ? 'not-allowed' : S.tool === 'copy' ? 'copy' : 'crosshair'; }
function setTool(t) {
  S.tool = t && S.tool !== t ? t : null;
  for (const [id, k] of [['b-move', 'move'], ['b-copy', 'copy'], ['b-del', 'del']]) $(id).setAttribute('aria-pressed', String(S.tool === k));
  cv.style.cursor = cursorFor();
  if (S.tool) toast(T({ copy: 'tapShape', move: 'moveHint', del: 'delHint' }[S.tool]));
}
function paste() {
  if (!clipboard) return;
  clipboard = clipboard.map(c => ({ ...c, dx: (c.dx || 0) + 24, dy: (c.dy || 0) + 24 }));
  addLayer(clipboard.map(c => { const k = make(c.pts, c.color); k.dx = c.dx; k.dy = c.dy; return k; }), true);
}

document.addEventListener('keydown', (e) => {
  const tg = e.target;
  if (e.key === 'Escape') { if (!$('edu').hidden) toggleEdu(false); if (S.tool) setTool(S.tool); }
  if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (!$('lab').hidden || document.querySelector('dialog[open]')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if (mod && e.key.toLowerCase() === 'c' && S.ui === 'pro') { if (layers.length) { e.preventDefault(); clipboard = layers[layers.length - 1].map(c => ({ pts: c.pts, color: c.color, dx: c.dx, dy: c.dy })); $('b-paste').disabled = false; toast(T('copied')); } }
  else if (mod && e.key.toLowerCase() === 'v' && S.ui === 'pro') { e.preventDefault(); paste(); }
  else if (!mod && e.key === ' ' && (tg === document.body || tg === cv)) { e.preventDefault(); setPlaying(!S.playing); }
  else if (!mod && (e.key === 'r' || e.key === 'R')) restart();
  else if (!mod && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && (tg === document.body || tg === cv)) {
    e.preventDefault(); setN(e.key === 'ArrowUp' ? Math.ceil(S.N * 1.15 + .5) : Math.floor(S.N / 1.15));
  }
});

// ---------------------------------------------------------------- playback
function setPlaying(v) {
  S.playing = v;
  const b = $('b-play'), k = v ? 'pause' : 'play';
  b.querySelector('use').setAttribute('href', '#i-' + k); b.dataset.iAria = k; b.dataset.iTitle = k; b.setAttribute('aria-label', T(k)); b.title = T(k);
  const sc = scenes[S.scene]; if (sc && sc.setPlaying) sc.setPlaying(v);
}
function restart() {
  if (S.scene === '2d') { reveal = null; restartAll(); outN(); }
  else if (scenes[S.scene] && scenes[S.scene].restart) scenes[S.scene].restart();
  if (!S.playing) setPlaying(true);
}
function setN(n) {
  S.N = Math.max(1, Math.min(NMAX, n)); reveal = null;
  $('r-nc').value = nToV(S.N); fill($('r-nc')); outN();
  fzDirty = true;
  const sc = scenes[S.scene]; if (sc && sc.setN) sc.setN(S.N);
}
function outN() { $('o-nc').value = S.N; }

// ---------------------------------------------------------------- image / text / presets
function imageToLayer(canvas, offX, offY, opts) {
  const w = canvas.width, h = canvas.height;
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const map = opts.boundary ? boundary(d, w, h, 128) : canny(d, w, h, opts.thr);
  let paths = trace(map, w, h, opts.boundary ? 8 : 3);
  if (!paths.length) { toast(T('noEdges')); return false; }
  paths = group(paths, opts.k);
  const cons = paths.map((p, i) => {
    p = startTopLeft(p);
    const q = smooth(resample(p, Math.min(p.length, 1000)), 2).map(pt => ({ x: pt.x + offX, y: pt.y + offY }));
    return make(q, opts.colorful ? PAL[i % PAL.length] : S.col.tr);
  }).filter(c => c.pts.length > 2);
  return putLayer(cons, opts.replace);
}
/** Add a layer, or swap it in place of an earlier one (live re-detection when a setting changes). */
function putLayer(cons, old) {
  if (!cons.length) return false;
  const i = old ? layers.indexOf(old) : -1;
  if (i < 0) { addLayer(cons, true); return cons; }
  if (S.scene !== '2d') selectMode('draw');
  pushUndo(); layers[i] = cons; afterChange();
  return cons;
}
function procImg(img, thr) {
  const mw = Math.min(W - 24, 640), mh = Math.min(H - 90, 520), sc = Math.min(mw / img.width, mh / img.height, 2.5); // small images are enlarged so they fill the canvas
  const iw = Math.max(8, Math.round(img.width * sc)), ih = Math.max(8, Math.round(img.height * sc));
  const oc = document.createElement('canvas'); oc.width = iw; oc.height = ih;
  const o = oc.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#fff'; o.fillRect(0, 0, iw, ih); o.drawImage(img, 0, 0, iw, ih);
  lastImg = { canvas: oc, offX: (W - iw) / 2, offY: (H - ih) / 2 - 20, thr, layer: null };
  $('b-redet').disabled = false;
  detect();
  if (isMobile()) closeSheet();
}
function detect() {
  if (!lastImg) return;
  const r = imageToLayer(lastImg.canvas, lastImg.offX, lastImg.offY, { thr: lastImg.thr || S.img.thr, k: S.img.k, colorful: !S.img.mono, replace: lastImg.layer });
  if (r) lastImg.layer = r;
}
// settings changed after an image was converted: redo it (debounced so a slider drag runs once)
let liveT = 0;
function live(fn, ms = 200) { clearTimeout(liveT); liveT = setTimeout(fn, ms); }
function loadImage(src, then) {
  const img = new Image();
  img.onload = () => then(img);
  img.onerror = () => toast(T('errImg'));
  img.src = src;
}
// ---- text: any font (built-in, free web fonts, or your own file) and emoji
const GFONTS = ['Zen Maru Gothic', 'M PLUS Rounded 1c', 'Kosugi Maru', 'Yusei Magic', 'Klee One', 'Hachi Maru Pop', 'DotGothic16', 'Dela Gothic One', 'Reggae One', 'RocknRoll One', 'Train One', 'Kaisei Decol', 'Shippori Mincho', 'Noto Serif JP', 'ZCOOL KuaiLe', 'Ma Shan Zheng', 'Pacifico', 'Lobster', 'Caveat', 'Permanent Marker', 'Great Vibes', 'Bangers', 'Righteous', 'Fredoka', 'Press Start 2P', 'Bungee'];
const gfReady = new Set();
async function loadWebFont(font, txt) {
  const fam = (font.match(/^'([^']+)'$/) || [])[1];
  if (!fam || !GFONTS.includes(fam)) return;
  if (!gfReady.has(fam)) {
    // the whole family is requested (never the typed text); the browser then fetches only the glyph ranges it needs
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + fam.replace(/ /g, '+') + '&display=block';
    await new Promise(r => { l.onload = l.onerror = r; document.head.appendChild(l); setTimeout(r, 6000); });
    gfReady.add(fam);
  }
  try { await Promise.race([document.fonts.load(`80px "${fam}"`, txt), new Promise(r => setTimeout(r, 6000))]); } catch (e) { /* fall back to the default font */ }
}
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const graphemes = (l) => (window.Intl && Intl.Segmenter) ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(l)].map(x => x.segment) : [...l];
/** Outlines of what `paint` draws: emoji keep their inner lines (edges of the colour picture), letters their outline. */
function glyphPaths(paint, sz, emoji) {
  const g = document.createElement('canvas'); g.width = sz; g.height = sz;
  const x = g.getContext('2d', { willReadFrequently: true });
  x.fillStyle = emoji ? '#fff' : '#000'; x.fillRect(0, 0, sz, sz); x.fillStyle = emoji ? '#000' : '#fff';
  paint(x);
  const d = x.getImageData(0, 0, sz, sz).data;
  return emoji ? trace(canny(d, sz, sz, 70), sz, sz, 4) : trace(boundary(d, sz, sz, 128), sz, sz, 8);
}
let lastTxt = null, txtBusy = 0;
async function textToEpi(replace) {
  const txt = $('txtIn').value; if (!txt.trim()) return;
  const my = ++txtBusy;
  const font = $('selFont').value, lines = txt.split('\n');
  await loadWebFont(font, txt.replace(/\s/g, ''));
  if (my !== txtBusy) return;
  const sz = Math.max(Math.min(W, H - 60) - 30, 200);
  const oc = document.createElement('canvas'); oc.width = sz; oc.height = sz;
  const o = oc.getContext('2d', { willReadFrequently: true });
  const hasEmoji = EMOJI.test(txt);
  o.fillStyle = hasEmoji ? '#fff' : '#000'; o.fillRect(0, 0, sz, sz); o.fillStyle = hasEmoji ? '#000' : '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
  let fs = S.txt.sz * Math.min(1.6, sz / 420);
  o.font = `${fs}px ${font}`;
  let mw = 0; for (const l of lines) mw = Math.max(mw, o.measureText(l).width);
  if (mw > sz - 24) fs *= (sz - 24) / mw;
  if (lines.length * fs * 1.2 > sz - 24) fs *= (sz - 24) / (lines.length * fs * 1.2);
  o.font = `${fs}px ${font}`;
  const lh = fs * 1.2, y0 = sz / 2 - lines.length * lh / 2 + lh / 2;
  lines.forEach((l, i) => o.fillText(l, sz / 2, y0 + i * lh));
  const offX = (W - sz) / 2, offY = (H - sz) / 2 - 20, old = replace ? lastTxt : null;
  if (S.txt.grp !== 'char') {
    const r = imageToLayer(oc, offX, offY, hasEmoji ? { thr: 70, k: S.txt.grp === 'one' ? 1 : 80, colorful: S.txt.grp !== 'one', replace: old } : { boundary: true, k: S.txt.grp === 'one' ? 1 : 80, colorful: S.txt.grp !== 'one', replace: old });
    if (r) lastTxt = r;
    return;
  }
  // one circle group per character (an emoji may give a few: its outline plus inner lines)
  const cons = [];
  const add = (p) => {
    const q = smooth(resample(startTopLeft(p), Math.min(p.length, 1000)), 2).map(pt => ({ x: pt.x + offX, y: pt.y + offY }));
    if (q.length > 2) cons.push(make(q, PAL[cons.length % PAL.length]));
  };
  lines.forEach((l, li) => {
    o.textAlign = 'left';
    const chars = graphemes(l), lw = o.measureText(l).width;
    let x = sz / 2 - lw / 2;
    for (const ch of chars) {
      const cw = o.measureText(ch).width;
      if (ch.trim()) {
        const emo = EMOJI.test(ch), x0 = x;
        const ps = glyphPaths(gx => { gx.textAlign = 'left'; gx.textBaseline = 'middle'; gx.font = o.font; gx.fillText(ch, x0, y0 + li * lh); }, sz, emo);
        if (ps.length) for (const p of group(ps, emo ? Math.min(4, ps.length) : 1)) add(p);
      }
      x += cw;
    }
  });
  if (!cons.length) { toast(T('noEdges')); return; }
  const r = putLayer(cons, old);
  if (r) lastTxt = r;
}
function fontShape(ch, font, scale) {
  const sz = 220, oc = document.createElement('canvas'); oc.width = sz; oc.height = sz;
  const o = oc.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#000'; o.fillRect(0, 0, sz, sz); o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.font = `170px ${font}`; o.fillText(ch, sz / 2, sz / 2);
  const cs = trace(boundary(o.getImageData(0, 0, sz, sz).data, sz, sz, 128), sz, sz, 15);
  if (!cs.length) return [];
  const p = group(cs, 1)[0];
  return startTopLeft(p).map(q => ({ x: W / 2 + (q.x - sz / 2) * scale, y: H / 2 - 20 + (q.y - sz / 2) * scale }));
}
const PRESETS = {
  // a crisp five-pointed star: straight edges sampled densely, corners kept sharp
  star: (k, cx0, cy0) => {
    const p = [], R = 150 * k, r = R * .382;
    for (let v = 0; v < 10; v++) {
      const a0 = TAU * v / 10 - Math.PI / 2, a1 = TAU * (v + 1) / 10 - Math.PI / 2, r0 = v % 2 ? r : R, r1 = v % 2 ? R : r;
      for (let j = 0; j < 40; j++) { const f = j / 40; p.push({ x: cx0 + r0 * Math.cos(a0) * (1 - f) + r1 * Math.cos(a1) * f, y: cy0 + 10 * k + r0 * Math.sin(a0) * (1 - f) + r1 * Math.sin(a1) * f }); }
    }
    return p;
  },
  heart: (k, cx0, cy0) => Array.from({ length: 220 }, (_, i) => { const t = TAU * i / 220; return { x: cx0 + 16 * Math.sin(t) ** 3 * 8 * k, y: cy0 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 8 * k }; }),
  infinity: (k, cx0, cy0) => Array.from({ length: 220 }, (_, i) => { const t = TAU * i / 220, d = 1 + Math.sin(t) ** 2; return { x: cx0 + Math.cos(t) / d * 170 * k, y: cy0 + Math.sin(t) * Math.cos(t) / d * 120 * k }; }),
  pi: (k) => fontShape('π', 'serif', 1.4 * k),
  butterfly: (k, cx0, cy0) => Array.from({ length: 600 }, (_, i) => { const t = 2 * TAU * i / 600, r = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.sin(t / 12) ** 5; return { x: cx0 + Math.sin(t) * r * 58 * k, y: cy0 - Math.cos(t) * r * 58 * k }; }),
  wave: (k, cx0, cy0) => { const p = []; for (let i = 0; i <= 400; i++) { const x = (i / 400 - .5) * 420 * k, ph = Math.floor(i / 50); p.push({ x: cx0 + x, y: cy0 + (ph % 2 ? 70 : -70) * k }); } return p; },
  cat: (k, cx0, cy0) => { const r = [[0, -.9], [.2, -1.15], [.35, -1.2], [.4, -.85], [.45, -.6], [.48, -.3], [.47, 0], [.44, .15], [.38, .3], [.28, .42], [.15, .48], [.08, .45], [.12, .38], [.18, .33], [.12, .28], [.04, .32], [-.04, .32], [-.12, .28], [-.18, .33], [-.12, .38], [-.08, .45], [-.15, .48], [-.28, .42], [-.38, .3], [-.44, .15], [-.47, 0], [-.48, -.3], [-.45, -.6], [-.4, -.85], [-.35, -1.2], [-.2, -1.15], [0, -.9]]; const p = []; for (let i = 0; i < r.length - 1; i++) for (let t = 0; t < 18; t++) { const f = t / 18; p.push({ x: cx0 + (r[i][0] + (r[i + 1][0] - r[i][0]) * f) * 190 * k, y: cy0 + 40 * k + (r[i][1] + (r[i + 1][1] - r[i][1]) * f) * 190 * k }); } return p; },
  spiral: (k, cx0, cy0) => Array.from({ length: 500 }, (_, i) => { const t = i / 500 * 6 * Math.PI, r = (10 + t * 13) * k; return { x: cx0 + r * Math.cos(t), y: cy0 + r * Math.sin(t) }; }),
  // DNA is built in preset() from several strokes (two backbones + base pairs)
  dna: null,
};
/** Double helix: two backbones and base pairs (each half its own colour), each a separate circle group. */
function dnaShape(k, cx0, cy0) {
  const A = 78 * k, Hh = Math.min(400 * k, H - 140), turns = 2.2, y0 = cy0 - Hh / 2;
  const xAt = (t, ph) => cx0 + A * Math.sin(TAU * turns * t + ph);
  const strand = (ph) => Array.from({ length: 260 }, (_, i) => { const t = i / 259; return { x: xAt(t, ph), y: y0 + t * Hh }; });
  const cons = [make(strand(0), '#6d8cff'), make(strand(Math.PI), '#a78bfa')];
  const pairs = [['#f87171', '#34d399'], ['#facc15', '#38bdf8']], R = Math.round(turns * 7);
  for (let i = 0; i < R; i++) {
    const t = (i + .5) / R, y = y0 + t * Hh, xa = xAt(t, 0), xb = xAt(t, Math.PI);
    if (Math.abs(xa - xb) < A * .5) continue; // skip where the strands cross
    const xm = (xa + xb) / 2, pr = pairs[i % 2], seg = (x1, x2) => Array.from({ length: 12 }, (_, j) => ({ x: x1 + (x2 - x1) * j / 11, y }));
    cons.push(make(seg(xa + Math.sign(xb - xa) * 3, xm - Math.sign(xb - xa) * 2), pr[0]), make(seg(xm + Math.sign(xb - xa) * 2, xb - Math.sign(xb - xa) * 3), pr[1]));
  }
  return cons;
}
function preset(name) {
  // the engraving's hatching is noisy, so the portrait uses a higher edge threshold until the slider is moved
  if (name === 'fourier') { loadImage('/assets/fourier.jpg', (img) => procImg(img, 130)); return; }
  const k = Math.min(1.4, Math.min(W, H - 80) / 520);
  if (name === 'dna') { addLayer(dnaShape(k, W / 2, H / 2 - 20)); return; }
  const pts = PRESETS[name](k, W / 2, H / 2 - 20);
  if (pts && pts.length > 2) addLayer([make(name === 'wave' || name === 'star' ? pts : smooth(pts, 2), S.col.tr)]);
}
function randomShape() {
  if (S.scene !== '2d') selectMode('preset');
  const k = Math.min(1, Math.min(W, H - 80) / 520), a1 = 1 + Math.floor(Math.random() * 5), a2 = 1 + Math.floor(Math.random() * 5), d = Math.random() * Math.PI;
  const rx = (150 + Math.random() * 60) * k, ry = (150 + Math.random() * 60) * k;
  const p = Array.from({ length: 600 }, (_, i) => { const t = TAU * i / 600; return { x: W / 2 + Math.sin(a1 * t + d) * rx, y: H / 2 - 20 + Math.cos(a2 * t) * ry }; });
  addLayer([make(p, PAL[Math.floor(Math.random() * PAL.length)])]);
}

// ---------------------------------------------------------------- modes & scenes
async function loadScene(id) {
  if (scenes[id]) return scenes[id];
  const mod = id === 'video' ? await import('./video.js') : await import('./model3d.js');
  scenes[id] = mod.create(api);
  I18N.apply($('ctrl'));
  return scenes[id];
}
async function selectMode(m, focus) {
  S.mode = m;
  document.querySelectorAll('#modes [role=tab]').forEach(b => {
    const on = b.dataset.m === m;
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  });
  document.querySelectorAll('#ctrl .pane').forEach(p => { p.hidden = p.id !== 'p-' + m; });
  const want = m === 'video' ? 'video' : m === '3d' ? '3d' : '2d';
  if (want !== S.scene) {
    const prev = scenes[S.scene]; if (prev && prev.deactivate) prev.deactivate();
    S.scene = want; particles = [];
    $('lineColBox').hidden = want === '2d';
    $('vbar').hidden = true;
    if (want !== '2d') {
      heroVisible(false);
      try { const sc = await loadScene(want); if (S.scene === want) { sc.activate(); sc.setN(S.N); } }
      catch (err) { console.error(err); toast(T('errFile')); }
    } else heroVisible(!layers.length);
    reveal = null; outN();
    cv.style.cursor = cursorFor();
    updStatus();
  }
}
const api = {
  S, T, toast, cv, PAL, store,
  get W() { return W; }, get H() { return H; }, get dp() { return dp; },
  drawBg, closeSheet, isMobile, heroVisible, fill, i18n: I18N, setPlaying, rgba, rgb,
  active: (id) => S.scene === id,
  effN, get revealing() { return !!reveal; }, LAPMAX, chainStyle, lighten, NB, bOf, bStyle,
};

// ---------------------------------------------------------------- export
/** One flattened frame of the current scene as an image file. */
function snapshot(cb, type = 'image/png') {
  flatMode = true;
  const sc = scenes[S.scene];
  if (S.scene === '2d') draw2D(cx); else if (sc) sc.draw(cx, 0); else drawBg(cx, W, H);
  cv.toBlob(cb, type, .93);
  flatMode = false;
}
function pickMime() {
  for (const m of ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
  return null;
}
function animSeconds() {
  const sc = scenes[S.scene];
  if (S.scene !== '2d' && sc && sc.seconds) return sc.seconds();
  return S.dur + 1;
}
const fileName = () => ($('expName').value.trim() || 'fouritre').replace(/[\\/:*?"<>|]/g, '_');
function exportAs(fmt, then) {
  const name = fileName();
  $('dlgExport').close();
  if (fmt === 'json') return saveProject(name);
  if (fmt === 'png' || fmt === 'jpeg') { snapshot(b => { download(b, name + (fmt === 'png' ? '.png' : '.jpg')); toast(T('saved'), true); }, fmt === 'png' ? 'image/png' : 'image/jpeg'); return; }
  if (fmt === 'svg' || fmt === 'obj') {
    const sc = scenes[S.scene], txt = sc && (fmt === 'svg' ? sc.exportSvg && sc.exportSvg() : sc.exportObj && sc.exportObj());
    if (!txt) { toast(T('noRec')); return; }
    download(new Blob([txt], { type: fmt === 'svg' ? 'image/svg+xml' : 'text/plain' }), name + '.' + fmt); toast(T('saved'), true); return;
  }
  if (fmt === 'png-t') {
    const tc = document.createElement('canvas'); tc.width = cv.width; tc.height = cv.height;
    const t = tc.getContext('2d'); t.setTransform(dp, 0, 0, dp, 0, 0);
    if (S.scene === '2d') draw2D(t, { bg: false }); else if (scenes[S.scene]) scenes[S.scene].draw(t, 0, { bg: false });
    tc.toBlob(b => { download(b, name + '.png'); toast(T('saved'), true); }, 'image/png');
    return;
  }
  restart();
  const secs = Math.min(60, animSeconds());
  $('rec').hidden = false;
  if (fmt === 'webm') {
    const mime = pickMime();
    if (!mime || !cv.captureStream) { $('rec').hidden = true; toast(T('noRec')); return; }
    const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 8e6 }), chunks = [];
    flatMode = true;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => { flatMode = false; $('rec').hidden = true; download(new Blob(chunks, { type: mime }), name + (mime.includes('mp4') ? '.mp4' : '.webm')); toast(T('saved'), true); };
    rec.start();
    setTimeout(() => rec.stop(), secs * 1000);
    return;
  }
  if (fmt === 'gif') {
    import('./gif.js').then(({ GifRecorder }) => {
      const sc = Math.min(1, 520 / W), gw = Math.round(W * sc), gh = Math.round(H * sc);
      const g = new GifRecorder(gw, gh), fps = 15;
      let acc = 0, el = 0;
      flatMode = true;
      capture = {
        tick(fdt) {
          el += fdt; acc += fdt;
          if (acc >= 1 / fps || g.frames.length === 0) { acc = 0; g.add(cv); }
          if (el >= Math.min(secs, 20)) {
            capture = null; flatMode = false; $('rec').hidden = true;
            g.encode(1000 / fps, (p) => toast(T('encoding', { p: Math.round(p * 100) }))).then(b => { if (then) then(b, name + '.gif'); else { download(b, name + '.gif'); toast(T('saved'), true); } });
          }
        },
      };
    });
  }
}
const settingsData = () => ({ N: S.N, dur: S.dur, lw: S.lw, cshow: S.cshow, col: S.col, bgStyle: S.bgStyle, gsp: S.gsp, fx: S.fx, mir: S.mir, kal: S.kal, basis: S.basis, lineCol: S.lineCol });
function saveProject(name) {
  const data = {
    v: 7, app: 'FouriTre', w: Math.round(W), h: Math.round(H),
    layers: layers.map(l => ({ cons: l.map(c => ({ pts: c.pts.map(p => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })), color: c.color, dx: c.dx, dy: c.dy })) })),
    settings: settingsData(),
  };
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), name + '.json');
  toast(T('saved'), true);
}
function loadProject(text) {
  let d;
  try { d = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { toast(T('invalid')); return; }
  if (!d || !Array.isArray(d.layers)) { toast(T('invalid')); return; }
  if (d.w > 0 && d.h > 0) {
    // made on a screen of another size: scale to fit and centre
    const k = Math.min(W / d.w, H / d.h), ox = W / 2 - d.w * k / 2, oy = H / 2 - d.h * k / 2;
    for (const l of d.layers) for (const c of l.cons || []) {
      if (Array.isArray(c.pts)) c.pts = c.pts.map(p => ({ x: ox + (+p.x || 0) * k, y: oy + (+p.y || 0) * k }));
      c.dx = (+c.dx || 0) * k; c.dy = (+c.dy || 0) * k;
    }
  }
  const st = d.settings || {};
  if (st.N || st.mc) setN(st.N || st.mc);
  if (st.dur) setRange('r-dt', S.dur = st.dur);
  if (st.lw) setRange('r-lw', S.lw = st.lw);
  if (st.cshow >= 3 && st.cshow <= 120) setRange('r-cshow', S.cshow = Math.round(st.cshow));
  const col = st.col || { tr: st.cTr, ci: st.cCi, bg: st.cBg, gr: st.cGr };
  for (const k of ['tr', 'ci', 'bg', 'gr']) if (HEX.test(col[k] || '')) S.col[k] = col[k].toLowerCase();
  syncCol();
  if (st.kal >= 2 && st.kal <= 12) setRange('r-kn', S.kal = Math.round(st.kal));
  if (st.basis === 'laplace' || st.basis === 'fourier') setBasis(st.basis);
  if (['grid', 'dot', 'none'].includes(st.bgStyle)) { S.bgStyle = st.bgStyle; $('s-bg').value = st.bgStyle; }
  if (st.gsp) setRange('r-gs', S.gsp = st.gsp);
  if (st.fx) for (const k in S.fx) if (typeof st.fx[k] === 'boolean') setFx(k, st.fx[k]);
  if (st.lineCol) setLineCol(st.lineCol);
  if (st.mir) { S.mir = { ...S.mir, ...st.mir }; setRange('r-ma', S.mir.ang); setRange('r-mp', S.mir.pos); }
  else { if (st.mirAngle != null) setRange('r-ma', S.mir.ang = st.mirAngle % 181); if (st.mirPos != null) setRange('r-mp', S.mir.pos = st.mirPos); if (typeof st.mirror === 'boolean') setFx('mirror', st.mirror); if (typeof st.rainbow === 'boolean') setFx('rain', st.rainbow); }
  if (S.scene !== '2d') selectMode('draw');
  pushUndo();
  layers = d.layers.map(l => (l.cons || []).filter(c => Array.isArray(c.pts) && c.pts.length > 2).map(c => {
    const k = make(c.pts.map(p => ({ x: +p.x || 0, y: +p.y || 0 })), HEX.test(c.color || '') ? c.color : S.col.tr);
    k.dx = +c.dx || 0; k.dy = +c.dy || 0; return k;
  })).filter(l => l.length);
  afterChange();
}

// ---------------------------------------------------------------- UI wiring
function fill(r) { const mn = +r.min || 0, mx = +r.max || 100; r.style.setProperty('--p', ((+r.value - mn) / (mx - mn) * 100) + '%'); }
function setRange(id, v) { const r = $(id); r.value = v; fill(r); const o = $('o-' + id.slice(2)); if (o) o.value = r.value; }
function bindRange(id, fn, fmt) {
  const r = $(id), o = $('o-' + id.slice(2));
  const upd = () => { fill(r); if (o) o.value = fmt ? fmt(+r.value) : r.value; };
  r.addEventListener('input', () => { upd(); fn(+r.value); });
  upd();
}
document.querySelectorAll('input[type=range]').forEach(fill);

bindRange('r-wt', v => { S.wt = v; });
bindRange('r-sm', v => { S.sm = v; });
bindRange('r-th', v => { S.img.thr = v; if (lastImg) lastImg.thr = 0; });
bindRange('r-cn', v => { S.img.k = v; });
bindRange('r-tsz', v => { S.txt.sz = v; });
bindRange('r-kn', v => { S.kal = v; fzDirty = true; });
bindRange('r-dt', v => { S.dur = v; });
bindRange('r-lw', v => { S.lw = v; fzDirty = true; });
bindRange('r-cshow', v => { S.cshow = v; });
bindRange('r-ma', v => { S.mir.ang = v; fzDirty = true; }, v => v + '°');
bindRange('r-mp', v => { S.mir.pos = v; fzDirty = true; }, v => v + '%');
bindRange('r-gs', v => { S.gsp = v; });
$('r-nc').addEventListener('input', () => { S.N = vToN(+$('r-nc').value); reveal = null; fill($('r-nc')); outN(); fzDirty = true; const sc = scenes[S.scene]; if (sc && sc.setN) sc.setN(S.N); });
$('r-nc').setAttribute('aria-valuetext', '');
$('nMinus').onclick = () => setN(Math.floor(S.N / 1.25));
$('nPlus').onclick = () => setN(Math.ceil(S.N * 1.25 + .5));
$('b-reveal').onclick = () => {
  const sc = scenes[S.scene];
  if (S.scene === '2d' ? !layers.length : !sc || (sc.canReveal && !sc.canReveal())) { toast(T('revealEmpty')); return; }
  const to = S.basis === 'laplace' ? Math.min(S.N, LAPMAX) : S.N;
  reveal = { n: 1, t: 0, T: Math.min(8, 2.5 + Math.log2(to) * .9), to };
  if (S.scene === '2d') { for (const l of layers) for (const c of l) { c.done = false; c.tm = 0; } fzDirty = true; announced = true; }
  else if (sc.revealStart) sc.revealStart();
  $('o-nc').value = 1;
  if (!S.playing) setPlaying(true);
  if (isMobile()) closeSheet();
};
// ---- colours: target (line / circles / background / grid), one-click swatches, fine picker, opacity, themes
function setLineCol(v) {
  if (!['src', 'mono', 'multi'].includes(v)) return;
  S.lineCol = v;
  document.querySelectorAll('#lineCol [data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
}
function setCol(k, v) {
  const old = S.col[k];
  // in video / 3D, picking a line or circle colour means "draw in this colour"
  if ((k === 'tr' || k === 'ci') && S.scene !== '2d' && S.lineCol !== 'mono') { setLineCol('mono'); toast(T('lcToMono')); }
  S.col[k] = v;
  // recolour drawings that use the line colour (multi-coloured ones keep their own colours)
  if (k === 'tr') for (const l of layers) for (const c of l) if (c.color === old) c.color = v;
  fzDirty = true; syncCol();
}
function syncCol() {
  const v = S.col[S.colTgt];
  document.querySelectorAll('#lineCol [data-v]').forEach(b => { b.onclick = () => setLineCol(b.dataset.v); });
document.querySelectorAll('#colTgt [data-c]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.c === S.colTgt)); b.querySelector('.dot').style.background = S.col[b.dataset.c]; });
  document.querySelectorAll('#swatches button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === hex6(v))));
  $('c-pick').value = hex6(v);
  setRange('r-alpha', Math.round(alphaOf(v) * 100)); $('o-alpha').value = Math.round(alphaOf(v) * 100) + '%';
  document.querySelectorAll('#themes button').forEach(b => { const t = THEMES[b.dataset.v]; b.setAttribute('aria-pressed', String(['tr', 'ci', 'bg', 'gr'].every(k => t[k] === S.col[k]))); });
}
$('swatches').innerHTML = SWATCH.map(([h, n]) => `<button type="button" data-v="${h}" style="--c:${h}" data-i-aria="${n}" data-i-title="${n}"></button>`).join('');
$('themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<button type="button" data-v="${k}" style="--a:${t.bg};--b:${t.tr};--c2:${t.ci}"><i aria-hidden="true"></i><span data-i="th_${k}"></span></button>`).join('');
document.querySelectorAll('#colTgt [data-c]').forEach(b => { b.onclick = () => { S.colTgt = b.dataset.c; syncCol(); }; });
document.querySelectorAll('#swatches button').forEach(b => { b.onclick = () => setCol(S.colTgt, withAlpha(b.dataset.v, alphaOf(S.col[S.colTgt]))); });
document.querySelectorAll('#themes button').forEach(b => { b.onclick = () => { const t = THEMES[b.dataset.v]; for (const k of ['ci', 'bg', 'gr', 'tr']) setCol(k, t[k]); }; });
$('c-pick').addEventListener('input', (e) => setCol(S.colTgt, withAlpha(e.target.value, alphaOf(S.col[S.colTgt]))));
$('r-alpha').addEventListener('input', (e) => { fill(e.target); setCol(S.colTgt, withAlpha(S.col[S.colTgt], +e.target.value / 100)); });
$('s-bg').onchange = (e) => { S.bgStyle = e.target.value; };
function setFx(k, v) {
  S.fx[k] = v;
  const b = document.querySelector(`[data-fx="${k}"]`); if (b) { b.setAttribute('aria-pressed', String(v)); b.classList.toggle('on', v); }
  if (k === 'mirror') $('mirBox').hidden = !v;
  if (k === 'kaleido') $('kalBox').hidden = !v;
  if (k === 'spark' && !v) particles = [];
  if (k === 'trail') { tlx.save(); tlx.setTransform(1, 0, 0, 1, 0, 0); tlx.clearRect(0, 0, tl.width, tl.height); tlx.restore(); }
  fzDirty = true;
}
// ---- drawing basis: Fourier (circles) or Laplace (growing / shrinking spirals)
function setBasis(b) {
  S.basis = b;
  document.querySelectorAll('#basisSeg button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === b)));
  $('h-basis').dataset.i = b === 'laplace' ? 'hBasisL' : 'hBasis'; $('h-basis').textContent = T($('h-basis').dataset.i);
  reveal = null; fzDirty = true; for (const l of layers) for (const c of l) c.recN = -1;
  $('b-splane').hidden = b !== 'laplace';
  const sc = scenes[S.scene]; if (sc && sc.setN) sc.setN(S.N);
}
document.querySelectorAll('#basisSeg button').forEach(b => { b.onclick = () => setBasis(b.dataset.v); });
document.querySelectorAll('#txtGrp button').forEach(b => { b.onclick = () => { S.txt.grp = b.dataset.v; document.querySelectorAll('#txtGrp button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); txtLive(); }; });
document.querySelectorAll('[data-fx]').forEach(b => { b.onclick = () => setFx(b.dataset.fx, !S.fx[b.dataset.fx]); });
$('b-axis').onclick = () => { S.mir.axis = !S.mir.axis; $('b-axis').setAttribute('aria-pressed', String(S.mir.axis)); };

// modes (tabs with arrow-key support)
const modeTabs = [...document.querySelectorAll('#modes [role=tab]')];
modeTabs.forEach((b, i) => {
  b.onclick = () => selectMode(b.dataset.m);
  b.onkeydown = (e) => {
    const cols = 3; let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % modeTabs.length; else if (e.key === 'ArrowLeft') j = (i - 1 + modeTabs.length) % modeTabs.length;
    else if (e.key === 'ArrowDown') j = (i + cols) % modeTabs.length; else if (e.key === 'ArrowUp') j = (i - cols + modeTabs.length) % modeTabs.length;
    else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = modeTabs.length - 1;
    if (j >= 0) { e.preventDefault(); selectMode(modeTabs[j].dataset.m, true); }
  };
});

$('b-img').onclick = () => $('f-img').click();
$('f-img').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f); loadImage(u, (img) => { procImg(img); URL.revokeObjectURL(u); }); };
$('b-fourier').onclick = () => preset('fourier');
$('b-redet').onclick = detect;
$('b-mono').onclick = () => { S.img.mono = !S.img.mono; $('b-mono').setAttribute('aria-pressed', String(S.img.mono)); if (lastImg) live(detect); };
for (const id of ['r-th', 'r-cn']) $(id).addEventListener('change', () => { if (lastImg) live(detect); });
const txtLive = () => { if (lastTxt && layers.includes(lastTxt)) live(() => textToEpi(true)); };
$('r-tsz').addEventListener('change', txtLive); $('txtIn').addEventListener('input', () => { if (lastTxt && layers.includes(lastTxt) && $('txtIn').value.trim()) live(() => textToEpi(true), 700); }); $('selFont').addEventListener('change', txtLive);
$('b-txtGo').onclick = async () => { await textToEpi(false); if (isMobile()) closeSheet(); };
$('selFont').insertAdjacentHTML('beforeend', '<optgroup data-i-label="webFonts">' + GFONTS.map(f => `<option value="'${f}'">${f}</option>`).join('') + '</optgroup>');
$('b-font').onclick = () => $('f-font').click();
$('f-font').onchange = (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  f.arrayBuffer().then(buf => new FontFace('UF' + Date.now(), buf).load()).then(ff => {
    document.fonts.add(ff);
    const o = document.createElement('option'); o.value = `'${ff.family}'`; o.textContent = f.name.replace(/\.[^.]+$/, '');
    $('selFont').appendChild(o); $('selFont').value = o.value;
  }).catch(() => toast(T('errFile')));
};
document.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => preset(b.dataset.t); });
$('heroDemo').onclick = () => { selectMode('preset'); preset(['heart', 'star', 'butterfly', 'cat'][Math.floor(Math.random() * 4)]); };
$('b-random').onclick = randomShape;

$('b-undo').onclick = $('d-undo').onclick = undo;
$('b-redo').onclick = $('d-redo').onclick = redo;
$('b-play').onclick = () => setPlaying(!S.playing);
$('b-restart').onclick = restart;
$('b-move').onclick = () => setTool('move');
$('b-copy').onclick = () => setTool('copy');
$('b-del').onclick = () => setTool('del');
$('b-paste').onclick = paste;
$('b-saveP').onclick = () => saveProject(($('expName').value.trim() || 'fouritre'));
$('b-openP').onclick = () => $('f-proj').click();
$('f-proj').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(loadProject); };
$('b-clr').onclick = () => {
  if (S.scene !== '2d') { selectMode('draw'); }
  if (!layers.length) return;
  pushUndo(); layers = []; lastImg = null; $('b-redet').disabled = true; afterChange(); toast(T('cleared'));
};
function toggleEdu(v) {
  const e = $('edu'); e.hidden = !(v ?? e.hidden);
  $('b-edu').setAttribute('aria-expanded', String(!e.hidden));
  if (!e.hidden) $('eduX').focus();
}
$('b-edu').onclick = () => toggleEdu();
$('eduX').onclick = () => { toggleEdu(false); $('b-edu').focus(); };
$('b-edit').onclick = () => { const o = $('edbar').classList.toggle('open'); $('b-edit').setAttribute('aria-expanded', String(o)); };
// settings panel: a bottom sheet on phones, a side panel that can be hidden on wider screens
function syncPanel() { $('b-panel').setAttribute('aria-expanded', String(isMobile() ? $('ctrl').classList.contains('open') : !document.body.classList.contains('nopanel'))); }
$('b-panel').onclick = () => {
  if (isMobile()) $('ctrl').classList.toggle('open');
  else { const hide = !document.body.classList.contains('nopanel'); document.body.classList.toggle('nopanel', hide); store.set('fouritre-panel', hide ? 'off' : 'on'); toast(T(hide ? 'panelHidden' : 'panelShown')); }
  syncPanel();
};
if (store.get('fouritre-panel') === 'off') document.body.classList.add('nopanel');
matchMedia('(max-width: 880px)').addEventListener('change', syncPanel);
syncPanel();
$('b-splane').onclick = () => { S.splane = !S.splane; $('b-splane').setAttribute('aria-pressed', String(S.splane)); $('b-splane').classList.toggle('on', S.splane); };
$('b-export').onclick = () => {
  const sc = scenes[S.scene];
  $('dlgExport').querySelectorAll('[data-exp="svg"]').forEach(b => { b.hidden = !(sc && sc.exportSvg); });
  $('dlgExport').querySelectorAll('[data-exp="obj"]').forEach(b => { b.hidden = !(sc && sc.exportObj); });
  $('dlgExport').showModal(); prepShare();
};
// ---- share
let shareUrl = location.origin + location.pathname;
async function makeLink() {
  const base = location.origin + location.pathname;
  if (S.scene !== '2d') return base + '?mode=' + S.scene;
  if (!layers.length) return base;
  const data = { w: Math.round(W), h: Math.round(H), s: settingsData(), L: compact(layers.map(l => ({ cons: l }))) };
  return base + '#d=' + await pack(data);
}
async function prepShare() {
  $('shUrl').value = '…';
  try { shareUrl = await makeLink(); } catch (e) { shareUrl = location.origin + location.pathname; }
  $('shUrl').value = shareUrl;
  const L = snsLinks(shareUrl, T('shText'));
  for (const k of ['x', 'line', 'fb', 'bsky', 'reddit', 'mail']) $('sh-' + k).href = L[k];
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const i = $('shUrl'); i.focus(); i.select();
    try { return document.execCommand('copy'); } catch (e2) { return false; }
  }
}
$('shCopy').onclick = async () => { toast(T(await copyText(shareUrl) ? 'shCopied' : 'shCopyFail'), true); };
$('shUrl').addEventListener('focus', (e) => e.target.select());
const shareBlob = async (b, name) => {
  const r = await shareFile(b, name, T('shText') + ' ' + shareUrl, shareUrl, download);
  if (r === 'saved') toast(T('shSaved'), true);
};
document.querySelectorAll('[data-sh]').forEach(b => {
  b.onclick = async () => {
    const k = b.dataset.sh;
    if (k === 'native') {
      if (navigator.share) { try { await navigator.share({ title: 'FouriTre', text: T('shText'), url: shareUrl }); } catch (e) { /* closed */ } }
      else toast(T(await copyText(shareUrl) ? 'shCopied' : 'shCopyFail'), true);
      return;
    }
    if (k === 'png') { $('dlgExport').close(); snapshot(bl => shareBlob(bl, fileName() + '.png')); return; }
    if (k === 'gif') exportAs('gif', shareBlob);
  };
});
async function openShared() {
  const m = location.hash.match(/^#d=([\w-]+)$/);
  if (!m) return;
  try {
    const d = await unpack(m[1]);
    loadProject({ w: d.w, h: d.h, settings: d.s || {}, layers: expand(d.L || []) });
    heroVisible(false);
    toast(T('shOpened'), true);
  } catch (e) { console.error(e); toast(T('invalid')); }
}
document.querySelectorAll('[data-exp]').forEach(b => { b.onclick = () => exportAs(b.dataset.exp); });
$('b-about').onclick = $('brand').onclick = () => $('dlgAbout').showModal();
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

// simple / detailed
function setUI(u) {
  S.ui = u; document.body.dataset.ui = u; store.set('fouritre-ui', u);
  document.querySelectorAll('#uiSeg [role=radio]').forEach(b => { const on = b.dataset.ui === u; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  if (u === 'simple' && S.tool) setTool(S.tool);
}
document.querySelectorAll('#uiSeg [role=radio]').forEach(b => {
  b.onclick = () => setUI(b.dataset.ui);
  b.onkeydown = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); const u = S.ui === 'simple' ? 'pro' : 'simple'; setUI(u); document.querySelector(`#uiSeg [data-ui="${u}"]`).focus(); } };
});

// labs
document.querySelectorAll('[data-lab]').forEach(b => {
  b.onclick = async () => {
    setPlaying(false);
    try { const m = await import('./lab.js'); m.open(b.dataset.lab, api, () => { setPlaying(true); b.focus(); }); }
    catch (err) { console.error(err); toast(T('errFile')); setPlaying(true); }
  };
});

// language
function applyLang(l) {
  I18N.setLang(l);
  $('langSel').value = l; $('langCode').textContent = l === 'zh' ? '中文' : l.toUpperCase();
  $('guideBtn').href = I18N.GUIDE[l]; $('abtGuide').href = I18N.GUIDE[l];
  updStatus();
}
$('langSel').onchange = function () {
  const l = this.value; store.set('fouritre-lang', l);
  try { const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u); } catch (e) { /* ignore */ }
  applyLang(l);
  const lab = document.getElementById('lab'); if (!lab.hidden) I18N.apply(lab);
};

// ---------------------------------------------------------------- start
setUI(S.ui);
applyLang(I18N.pickLang());
syncCol();
setN(S.N);
updUndo();
heroVisible(true);
if (matchMedia('(prefers-reduced-motion: reduce)').matches) S.dur = 8, setRange('r-dt', 8);
const q = new URLSearchParams(location.search).get('mode');
if (['image', 'text', 'preset', 'video', '3d'].includes(q)) selectMode(q);
openShared();
requestAnimationFrame(frame);
window.FouriTre = { S, get layers() { return layers; }, selectMode, preset, setN, setUI, restart, setFx, setBasis, setCol, setLineCol };
