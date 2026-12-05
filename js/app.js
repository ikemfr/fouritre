// FouriTre main: 2D epicycle scene, UI, input, export.
import { TAU, resample, smooth, buildContour, rebuild, tipAt } from './fourier.js';
import { canny, boundary, trace, group, startTopLeft } from './edges.js';
import * as I18N from './i18n.js';

const { T } = I18N;
const $ = (id) => document.getElementById(id);
const PAL = ['#f5c451', '#34d399', '#a78bfa', '#60a5fa', '#f87171', '#38bdf8', '#a3e635', '#fb923c', '#e879f9', '#22d3ee', '#facc15', '#4ade80', '#818cf8', '#f472b6', '#2dd4bf'];
const NMAX = 2000;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
};

// ---------------------------------------------------------------- state
const S = {
  ui: store.get('fouritre-ui') === 'pro' ? 'pro' : 'simple',
  mode: 'draw', scene: '2d', playing: true,
  N: 400, dur: 5, lw: 2, wt: 6, sm: 3,
  img: { thr: 60, k: 100, mono: false },
  txt: { sz: 160, k: 1 },
  fx: { rain: false, spark: false, mirror: false, circles: true, loop: false, sync: false },
  mir: { ang: 90, pos: 50, axis: true },
  col: { tr: '#f5c451', ci: '#6d8cff', bg: '#070a12', gr: '#16223f' }, bgStyle: 'grid', gsp: 40,
  tool: null, // 'move' | 'copy' | 'del'
};
let layers = [], undoStack = [], redoStack = [], clipboard = null, lastImg = null, reveal = null;
let particles = [], stroke = null, stab = [], dragging = null;
const scenes = {};

// ---------------------------------------------------------------- canvas
const cv = $('cv'), cx = cv.getContext('2d'), stage = $('stage');
let W = 0, H = 0, dp = 1;
const fz = document.createElement('canvas'), fzx = fz.getContext('2d');
let fzDirty = true;
function resize() {
  dp = Math.min(window.devicePixelRatio || 1, 2);
  W = stage.clientWidth; H = stage.clientHeight;
  cv.width = Math.round(W * dp); cv.height = Math.round(H * dp);
  fz.width = cv.width; fz.height = cv.height;
  cx.setTransform(dp, 0, 0, dp, 0, 0);
  fzDirty = true;
  const sc = scenes[S.scene]; if (sc && sc.resize) sc.resize();
}
resize();
new ResizeObserver(resize).observe(stage);

// ---------------------------------------------------------------- helpers
const hexC = {};
function rgb(h) { return hexC[h] || (hexC[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); }
function rgba(h, a) { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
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
function closeSheet() { $('ctrl').classList.remove('open'); $('b-panel').setAttribute('aria-expanded', 'false'); }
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
function recOf(c) {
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
  if (opts.bg !== false) { ctx.fillStyle = S.col.bg; ctx.fillRect(0, 0, w, h); }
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
function mirrorMatrix() {
  const a = S.mir.ang * Math.PI / 180, ax = S.mir.pos / 100 * W, ay = S.mir.pos / 100 * H;
  const c = Math.cos(2 * a), s = Math.sin(2 * a);
  // reflection across the line through (ax, ay) with angle a
  return [c, s, s, -c, ax - c * ax - s * ay, ay - s * ax + c * ay];
}
function withMirror(ctx, fn) {
  fn();
  if (!S.fx.mirror) return;
  const m = mirrorMatrix();
  ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); fn(); ctx.restore();
}
/** Stroke rec points [i0, i1] of contour c (indices in samples; wraps at M). */
function strokeRange(ctx, c, i0, i1, tip, fade) {
  const r = c.rec, M = c.sp.M, X = c.ox + c.dx, Y = c.oy + c.dy, lim = 2500;
  const count = i1 - i0;
  if (count < 1 && !tip) return;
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
  if (S.fx.rain) {
    const step = 6;
    for (let s = i0; s <= i1; s += step) {
      const e = Math.min(i1, s + step);
      seg(s, e);
      if (tip && e === i1) ctx.lineTo(tip[0], tip[1]);
      ctx.strokeStyle = `hsla(${(s / M * 1080 + c.ox) % 360},85%,62%,${fade ? .25 + .75 * (s - i0) / Math.max(1, count) : .95})`;
      ctx.stroke();
      if (e >= i1) break;
    }
    return;
  }
  const B = fade ? 6 : 1;
  for (let b = 0; b < B; b++) {
    const s = i0 + Math.floor(count * b / B), e = b === B - 1 ? i1 : i0 + Math.floor(count * (b + 1) / B);
    seg(s, e);
    if (tip && b === B - 1) ctx.lineTo(tip[0], tip[1]);
    ctx.strokeStyle = rgba(c.color, fade ? .3 + .7 * (b + 1) / B : .92);
    ctx.stroke();
  }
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
function drawEpi(ctx, c, t, n) {
  const sp = c.sp, X = c.ox + c.dx, Y = c.oy + c.dy;
  n = Math.min(n, sp.M);
  const nDraw = S.fx.circles ? Math.min(n, layersCount > 12 ? 80 : 500) : 0;
  const cc = rgb(S.col.ci), B = 4;
  const circ = [], arms = [];
  for (let b = 0; b < B; b++) { circ.push(new Path2D()); arms.push(new Path2D()); }
  let x = X, y = Y;
  for (let i = 0; i < n; i++) {
    const a = sp.F[i] * t, co = Math.cos(a), si = Math.sin(a);
    const nx = x + sp.R[i] * co - sp.I[i] * si, ny = y + sp.R[i] * si + sp.I[i] * co;
    if (i < nDraw && sp.A[i] > .5) {
      const b = Math.min(B - 1, Math.floor(i / nDraw * B));
      circ[b].moveTo(x + sp.A[i], y); circ[b].arc(x, y, sp.A[i], 0, TAU);
      arms[b].moveTo(x, y); arms[b].lineTo(nx, ny);
    }
    x = nx; y = ny;
  }
  if (nDraw) {
    ctx.lineWidth = .7;
    for (let b = 0; b < B; b++) {
      const k = 1 - b / B;
      ctx.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${.05 + .16 * k})`; ctx.stroke(circ[b]);
      ctx.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${.2 + .45 * k})`; ctx.stroke(arms[b]);
    }
  }
  return [x, y];
}
let layersCount = 0, announced = false;
function drawMirAxis(ctx) {
  if (!S.fx.mirror || !S.mir.axis) return;
  const a = S.mir.ang * Math.PI / 180, ax = S.mir.pos / 100 * W, ay = S.mir.pos / 100 * H, L = Math.max(W, H) * 2;
  ctx.save(); ctx.strokeStyle = 'rgba(181,151,255,.45)'; ctx.lineWidth = 1; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(ax - Math.cos(a) * L, ay - Math.sin(a) * L); ctx.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); ctx.stroke(); ctx.restore();
}
function step2D(fdt) {
  if (reveal && S.playing) {
    reveal.t += fdt;
    const p = Math.min(1, reveal.t / reveal.T);
    const n = Math.max(1, Math.round(Math.pow(reveal.to, p)));
    if (n !== Math.round(reveal.n)) { reveal.n = n; $('o-nc').value = n; }
    if (p >= 1) { reveal = null; for (const l of layers) for (const c of l) { c.done = true; } fzDirty = true; outN(); }
  }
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
  drawBg(ctx, W, H, opts);
  drawMirAxis(ctx);
  if (fzDirty) rebuildFz();
  ctx.drawImage(fz, 0, 0, W, H);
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
    ctx.beginPath(); ctx.arc(tip0[0], tip0[1], 3, 0, TAU); ctx.fillStyle = c.color; ctx.fill();
    if (S.fx.spark && S.playing && Math.random() < .35) particles.push({ x: tip0[0], y: tip0[1], vx: (Math.random() - .5) * 2.2, vy: (Math.random() - .5) * 2.2, life: 1, color: S.fx.rain ? `hsl(${Math.random() * 360},90%,65%)` : c.color });
  }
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
  if (S.scene === '2d') { step2D(fdt); draw2D(cx); }
  else if (sc) sc.draw(cx, fdt);
  else drawBg(cx, W, H);
  drawParticles(cx, fdt);
  if (capture) capture.tick(fdt);
  if ((statusT += fdt) > .25) { statusT = 0; updStatus(); }
  requestAnimationFrame(frame);
}

function updStatus() {
  let txt = '';
  if (S.scene === '2d') {
    if (layers.length) {
      let pts = 0, nl = 0, mx = 0;
      for (const l of layers) for (const c of l) { pts += c.pts.length; nl++; if (c.sp.M > mx) mx = c.sp.M; }
      txt = `${pts} ${T('stPts')} · ${nl} ${T('stLines')} · ${Math.min(effN(), mx)} ${T('stCircles')}`;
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
    if (S.tool === 'move' && i >= 0) { pushUndo(); dragging = { i, x: p.x, y: p.y }; cv.style.cursor = 'grabbing'; }
    else if (S.tool === 'del' && i >= 0) { pushUndo(); layers.splice(i, 1); afterChange(); toast(T('deleted')); }
    else if (S.tool === 'copy' && i >= 0) {
      clipboard = layers[i].map(c => ({ pts: c.pts, color: c.color, dx: c.dx, dy: c.dy }));
      $('b-paste').disabled = false; setTool(null); toast(T('copied'));
    }
    return;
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
  S.tool = S.tool === t ? null : t;
  for (const [id, k] of [['b-move', 'move'], ['b-copy', 'copy'], ['b-del', 'del']]) $(id).setAttribute('aria-pressed', String(S.tool === k));
  cv.style.cursor = cursorFor();
  if (S.tool === 'copy') toast(T('tapShape'));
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
  addLayer(cons);
  return true;
}
function procImg(img, thr) {
  const mw = Math.min(W - 24, 640), mh = Math.min(H - 90, 520), sc = Math.min(mw / img.width, mh / img.height, 2.5); // small images are enlarged so they fill the canvas
  const iw = Math.max(8, Math.round(img.width * sc)), ih = Math.max(8, Math.round(img.height * sc));
  const oc = document.createElement('canvas'); oc.width = iw; oc.height = ih;
  const o = oc.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#fff'; o.fillRect(0, 0, iw, ih); o.drawImage(img, 0, 0, iw, ih);
  lastImg = { canvas: oc, offX: (W - iw) / 2, offY: (H - ih) / 2 - 20, thr };
  $('b-redet').disabled = false;
  detect();
}
function detect() {
  if (!lastImg) return;
  imageToLayer(lastImg.canvas, lastImg.offX, lastImg.offY, { thr: lastImg.thr || S.img.thr, k: S.img.k, colorful: !S.img.mono });
}
function loadImage(src, then) {
  const img = new Image();
  img.onload = () => then(img);
  img.onerror = () => toast(T('errImg'));
  img.src = src;
}
function textToEpi() {
  const txt = $('txtIn').value; if (!txt.trim()) return;
  const font = $('selFont').value, lines = txt.split('\n');
  const sz = Math.max(Math.min(W, H - 60) - 30, 200);
  const oc = document.createElement('canvas'); oc.width = sz; oc.height = sz;
  const o = oc.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#000'; o.fillRect(0, 0, sz, sz); o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
  let fs = S.txt.sz * Math.min(1.6, sz / 420);
  o.font = `${fs}px ${font}`;
  let mw = 0; for (const l of lines) mw = Math.max(mw, o.measureText(l).width);
  if (mw > sz - 24) fs *= (sz - 24) / mw;
  if (lines.length * fs * 1.2 > sz - 24) fs *= (sz - 24) / (lines.length * fs * 1.2);
  o.font = `${fs}px ${font}`;
  const lh = fs * 1.2, y0 = sz / 2 - lines.length * lh / 2 + lh / 2;
  lines.forEach((l, i) => o.fillText(l, sz / 2, y0 + i * lh));
  imageToLayer(oc, (W - sz) / 2, (H - sz) / 2 - 20, { boundary: true, k: S.txt.k, colorful: S.txt.k > 1 });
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
  star: (k, cx0, cy0) => Array.from({ length: 100 }, (_, i) => { const a = TAU * i / 100, r = (i % 10 < 5 ? 130 : 55) * k; return { x: cx0 + r * Math.cos(a - Math.PI / 2), y: cy0 + r * Math.sin(a - Math.PI / 2) }; }),
  heart: (k, cx0, cy0) => Array.from({ length: 220 }, (_, i) => { const t = TAU * i / 220; return { x: cx0 + 16 * Math.sin(t) ** 3 * 8 * k, y: cy0 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 8 * k }; }),
  infinity: (k, cx0, cy0) => Array.from({ length: 220 }, (_, i) => { const t = TAU * i / 220, d = 1 + Math.sin(t) ** 2; return { x: cx0 + Math.cos(t) / d * 170 * k, y: cy0 + Math.sin(t) * Math.cos(t) / d * 120 * k }; }),
  pi: (k) => fontShape('π', 'serif', 1.4 * k),
  butterfly: (k, cx0, cy0) => Array.from({ length: 600 }, (_, i) => { const t = 2 * TAU * i / 600, r = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.sin(t / 12) ** 5; return { x: cx0 + Math.sin(t) * r * 58 * k, y: cy0 - Math.cos(t) * r * 58 * k }; }),
  wave: (k, cx0, cy0) => { const p = []; for (let i = 0; i <= 400; i++) { const x = (i / 400 - .5) * 420 * k, ph = Math.floor(i / 50); p.push({ x: cx0 + x, y: cy0 + (ph % 2 ? 70 : -70) * k }); } return p; },
  cat: (k, cx0, cy0) => { const r = [[0, -.9], [.2, -1.15], [.35, -1.2], [.4, -.85], [.45, -.6], [.48, -.3], [.47, 0], [.44, .15], [.38, .3], [.28, .42], [.15, .48], [.08, .45], [.12, .38], [.18, .33], [.12, .28], [.04, .32], [-.04, .32], [-.12, .28], [-.18, .33], [-.12, .38], [-.08, .45], [-.15, .48], [-.28, .42], [-.38, .3], [-.44, .15], [-.47, 0], [-.48, -.3], [-.45, -.6], [-.4, -.85], [-.35, -1.2], [-.2, -1.15], [0, -.9]]; const p = []; for (let i = 0; i < r.length - 1; i++) for (let t = 0; t < 18; t++) { const f = t / 18; p.push({ x: cx0 + (r[i][0] + (r[i + 1][0] - r[i][0]) * f) * 190 * k, y: cy0 + 40 * k + (r[i][1] + (r[i + 1][1] - r[i][1]) * f) * 190 * k }); } return p; },
  spiral: (k, cx0, cy0) => Array.from({ length: 500 }, (_, i) => { const t = i / 500 * 6 * Math.PI, r = (10 + t * 13) * k; return { x: cx0 + r * Math.cos(t), y: cy0 + r * Math.sin(t) }; }),
  dna: (k, cx0, cy0) => { const p = []; for (let i = 0; i < 400; i++) { const t = i / 400 * 4 * Math.PI; p.push({ x: cx0 + Math.cos(t) * 80 * k, y: cy0 + (-180 + i * .9) * k }); } for (let i = 400; i >= 0; i--) { const t = i / 400 * 4 * Math.PI + Math.PI; p.push({ x: cx0 + Math.cos(t) * 80 * k, y: cy0 + (-180 + i * .9) * k }); } return p; },
};
function preset(name) {
  // the engraving's hatching is noisy, so the portrait uses a higher edge threshold until the slider is moved
  if (name === 'fourier') { loadImage('/assets/fourier.jpg', (img) => procImg(img, 130)); return; }
  const k = Math.min(1.4, Math.min(W, H - 80) / 520), pts = PRESETS[name](k, W / 2, H / 2 - 20);
  if (pts && pts.length > 2) addLayer([make(smooth(pts, name === 'wave' ? 0 : 2), S.col.tr)]);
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
    $('vbar').hidden = true;
    if (want !== '2d') {
      heroVisible(false);
      try { const sc = await loadScene(want); if (S.scene === want) { sc.activate(); sc.setN(S.N); } }
      catch (err) { console.error(err); toast(T('errFile')); }
    } else heroVisible(!layers.length);
    $('b-reveal').disabled = want !== '2d';
    cv.style.cursor = cursorFor();
    updStatus();
  }
}
const api = {
  S, T, toast, cv, PAL, store,
  get W() { return W; }, get H() { return H; }, get dp() { return dp; },
  drawBg, closeSheet, isMobile, heroVisible, fill, i18n: I18N, setPlaying,
  active: (id) => S.scene === id,
};

// ---------------------------------------------------------------- export
function pickMime() {
  for (const m of ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
  return null;
}
function animSeconds() {
  const sc = scenes[S.scene];
  if (S.scene !== '2d' && sc && sc.seconds) return sc.seconds();
  return S.dur + 1;
}
function exportAs(fmt) {
  const name = ($('expName').value.trim() || 'fouritre').replace(/[\\/:*?"<>|]/g, '_');
  $('dlgExport').close();
  if (fmt === 'json') return saveProject(name);
  if (fmt === 'png' || fmt === 'jpeg') { cv.toBlob(b => { download(b, name + (fmt === 'png' ? '.png' : '.jpg')); toast(T('saved'), true); }, fmt === 'png' ? 'image/png' : 'image/jpeg', .93); return; }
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
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => { $('rec').hidden = true; download(new Blob(chunks, { type: mime }), name + (mime.includes('mp4') ? '.mp4' : '.webm')); toast(T('saved'), true); };
    rec.start();
    setTimeout(() => rec.stop(), secs * 1000);
    return;
  }
  if (fmt === 'gif') {
    import('./gif.js').then(({ GifRecorder }) => {
      const sc = Math.min(1, 520 / W), gw = Math.round(W * sc), gh = Math.round(H * sc);
      const g = new GifRecorder(gw, gh), fps = 15;
      let acc = 0, el = 0;
      capture = {
        tick(fdt) {
          el += fdt; acc += fdt;
          if (acc >= 1 / fps || g.frames.length === 0) { acc = 0; g.add(cv); }
          if (el >= Math.min(secs, 20)) {
            capture = null; $('rec').hidden = true;
            g.encode(1000 / fps, (p) => toast(T('encoding', { p: Math.round(p * 100) }))).then(b => { download(b, name + '.gif'); toast(T('saved'), true); });
          }
        },
      };
    });
  }
}
function saveProject(name) {
  const data = {
    v: 6, app: 'FouriTre',
    layers: layers.map(l => ({ cons: l.map(c => ({ pts: c.pts.map(p => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })), color: c.color, dx: c.dx, dy: c.dy })) })),
    settings: { N: S.N, dur: S.dur, lw: S.lw, col: S.col, bgStyle: S.bgStyle, gsp: S.gsp, fx: S.fx, mir: S.mir },
  };
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), name + '.json');
  toast(T('saved'), true);
}
function loadProject(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { toast(T('invalid')); return; }
  if (!d || !Array.isArray(d.layers)) { toast(T('invalid')); return; }
  const st = d.settings || {};
  if (st.N || st.mc) setN(st.N || st.mc);
  if (st.dur) setRange('r-dt', S.dur = st.dur);
  if (st.lw) setRange('r-lw', S.lw = st.lw);
  const col = st.col || { tr: st.cTr, ci: st.cCi, bg: st.cBg, gr: st.cGr };
  for (const k of ['tr', 'ci', 'bg', 'gr']) if (/^#[0-9a-f]{6}$/i.test(col[k] || '')) { S.col[k] = col[k]; $('c-' + k).value = col[k]; }
  if (['grid', 'dot', 'none'].includes(st.bgStyle)) { S.bgStyle = st.bgStyle; $('s-bg').value = st.bgStyle; }
  if (st.gsp) setRange('r-gs', S.gsp = st.gsp);
  if (st.fx) for (const k in S.fx) if (typeof st.fx[k] === 'boolean') setFx(k, st.fx[k]);
  if (st.mir) { S.mir = { ...S.mir, ...st.mir }; setRange('r-ma', S.mir.ang); setRange('r-mp', S.mir.pos); }
  else { if (st.mirAngle != null) setRange('r-ma', S.mir.ang = st.mirAngle % 181); if (st.mirPos != null) setRange('r-mp', S.mir.pos = st.mirPos); if (typeof st.mirror === 'boolean') setFx('mirror', st.mirror); if (typeof st.rainbow === 'boolean') setFx('rain', st.rainbow); }
  if (S.scene !== '2d') selectMode('draw');
  pushUndo();
  layers = d.layers.map(l => (l.cons || []).filter(c => Array.isArray(c.pts) && c.pts.length > 2).map(c => {
    const k = make(c.pts.map(p => ({ x: +p.x || 0, y: +p.y || 0 })), /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : S.col.tr);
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
bindRange('r-tcn', v => { S.txt.k = v; });
bindRange('r-dt', v => { S.dur = v; });
bindRange('r-lw', v => { S.lw = v; fzDirty = true; });
bindRange('r-ma', v => { S.mir.ang = v; fzDirty = true; }, v => v + '°');
bindRange('r-mp', v => { S.mir.pos = v; fzDirty = true; }, v => v + '%');
bindRange('r-gs', v => { S.gsp = v; });
$('r-nc').addEventListener('input', () => { S.N = vToN(+$('r-nc').value); reveal = null; fill($('r-nc')); outN(); fzDirty = true; const sc = scenes[S.scene]; if (sc && sc.setN) sc.setN(S.N); });
$('r-nc').setAttribute('aria-valuetext', '');
$('nMinus').onclick = () => setN(Math.floor(S.N / 1.25));
$('nPlus').onclick = () => setN(Math.ceil(S.N * 1.25 + .5));
$('b-reveal').onclick = () => {
  if (!layers.length || S.scene !== '2d') return;
  reveal = { n: 1, t: 0, T: Math.min(7, 2.5 + Math.log2(S.N)), to: S.N };
  for (const l of layers) for (const c of l) { c.done = false; c.tm = 0; }
  fzDirty = true; announced = true; if (!S.playing) setPlaying(true);
  if (isMobile()) closeSheet();
};
for (const k of ['tr', 'ci', 'bg', 'gr']) $('c-' + k).addEventListener('input', (e) => { S.col[k] = e.target.value; fzDirty = true; });
$('s-bg').onchange = (e) => { S.bgStyle = e.target.value; };
function setFx(k, v) {
  S.fx[k] = v;
  const b = document.querySelector(`[data-fx="${k}"]`); if (b) b.setAttribute('aria-pressed', String(v));
  if (k === 'mirror') $('mirBox').hidden = !v;
  if (k === 'spark' && !v) particles = [];
  fzDirty = true;
}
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
$('b-redet').onclick = () => { if (!lastImg) return; if (layers.length) { layers.pop(); } detect(); };
$('b-mono').onclick = () => { S.img.mono = !S.img.mono; $('b-mono').setAttribute('aria-pressed', String(S.img.mono)); };
$('b-txtGo').onclick = textToEpi;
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
$('b-panel').onclick = () => { const o = $('ctrl').classList.toggle('open'); $('b-panel').setAttribute('aria-expanded', String(o)); };
$('b-export').onclick = () => $('dlgExport').showModal();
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
setN(S.N);
updUndo();
heroVisible(true);
if (matchMedia('(prefers-reduced-motion: reduce)').matches) S.dur = 8, setRange('r-dt', 8);
const q = new URLSearchParams(location.search).get('mode');
if (['image', 'text', 'preset', 'video', '3d'].includes(q)) selectMode(q);
requestAnimationFrame(frame);
window.FouriTre = { S, get layers() { return layers; }, selectMode, preset, setN, setUI, restart, setFx };
