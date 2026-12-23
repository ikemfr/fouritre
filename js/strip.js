// The strip of circles: every circle of the drawing laid out from biggest to smallest, each turning at its own speed.
// The slider on top of it chooses how many are used; pointing at one shows where it sits in the chain.
import { TAU } from './fourier.js';

export function createStrip({ canvas, box, nmax, onPoint }) {
  const x = canvas.getContext('2d'), OUT = 22, PAD = 13; // the canvas reaches OUT px past the slider on both sides
  let w = 0, h = 0, dp = 1, hover = -1, css = {}, col = null, data = null;
  const lmax = Math.log(nmax);
  const X = (n) => PAD + (w - 2 * PAD) * Math.log(Math.max(1, n)) / lmax;
  const N = (px) => Math.max(1, Math.exp((px - PAD) / Math.max(1, w - 2 * PAD) * lmax));
  function size() {
    dp = Math.min(window.devicePixelRatio || 1, 2); w = box.clientWidth; h = box.clientHeight;
    canvas.width = Math.round((w + 2 * OUT) * dp); canvas.height = Math.round(h * dp);
  }
  new ResizeObserver(size).observe(box); size();
  function recolor() { const s = getComputedStyle(document.documentElement); css = {}; for (const k of ['--ac', '--cc', '--t3', '--tx', '--ln2']) css[k] = s.getPropertyValue(k).trim(); }

  /** Which circle (0-based) is under this x? Only the ones wide enough to point at. */
  function at(px) { if (!data) return -1; const i = Math.round(N(px)) - 1; return i < Math.min(data.n, 60) && Math.abs(X(i + 1) - px) < 24 ? i : -1; }
  const point = (i) => { if (i !== hover) { hover = i; onPoint(i, i < 0 ? 0 : X(i + 1)); } };
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) point(at(e.clientX - box.getBoundingClientRect().left)); });
  box.addEventListener('pointerleave', () => point(-1));

  // Circles, coil and bars only change with the shape or the slider, so they are kept in a picture of their own;
  // each frame adds just the turning hands. A shape that changes all the time (video, moving 3D) refreshes it 12 times a second.
  const still = document.createElement('canvas'), sx = still.getContext('2d');
  let key = '', sig = 0, at0 = 0, rad = [], shown = 0;
  function paint(d, hi, c) {
    if (still.width !== canvas.width) still.width = canvas.width;
    if (still.height !== canvas.height) still.height = canvas.height;
    const x = sx, mid = h / 2, use = d ? d.use : 1, xu = X(use);
    x.setTransform(dp, 0, 0, dp, OUT * dp, 0); x.clearRect(-OUT, 0, w + 2 * OUT, h);
    x.lineCap = 'round'; x.globalAlpha = 1; rad = []; shown = 0;
    x.strokeStyle = css['--ln2']; x.lineWidth = 2; x.beginPath(); x.moveTo(PAD, mid); x.lineTo(w - PAD, mid); x.stroke();
    if (!d || !d.n) return;
    const top = Math.max(1e-9, d.amp(0)), R = h / 2 - 3, rel = (i) => Math.sqrt(d.amp(i) / top);
    x.strokeStyle = c;
    // the biggest circles, at their true relative size: further on they overlap into a coil
    let i = 0;
    for (; i < d.n; i++) {
      const cx = X(i + 1), gap = X(i + 2) - cx;
      if (gap < 4.5) break;
      const r = Math.max(1.5, rel(i) * R), on = i < use, room = Math.min(1, gap / 16);
      rad.push(r); if (gap > 9) shown = i + 1;
      if (i === hi) continue;
      x.globalAlpha = (on ? .45 + .55 * room : .16 + .2 * room); x.lineWidth = 1 + room;
      x.beginPath(); x.arc(cx, mid, r, 0, TAU); x.stroke();
    }
    // the rest: one thin bar per pixel column
    x.lineWidth = 1.2;
    const end = Math.min(w - PAD, X(d.n));
    for (const pass of [0, 1]) {
      x.globalAlpha = pass ? .22 : .6; x.beginPath();
      for (let px = X(i + 1); px <= end; px += 3) {
        if ((px <= xu) === !!pass) continue;
        const k = Math.min(d.n - 1, Math.max(i, Math.round(N(px)) - 1)), q = Math.max(.8, rel(k) * R);
        x.moveTo(px, mid - q); x.lineTo(px, mid + q);
      }
      x.stroke();
    }
  }

  /**
   * d: { n: circles available, amp(i): size, ang(i): angle now, use: circles in use } or null.
   * Heights use a square root so that small circles are still visible.
   */
  function draw(d, hi) {
    data = d;
    const c = col || css['--cc'], mid = h / 2, now = performance.now();
    const k = [w, h, dp, c, css['--ln2'], hi, d ? d.n : 0, d ? d.use : 0].join();
    let g = 0; if (d) for (let i = 0; i < Math.min(d.n, 24); i++) g += d.amp(i) * (i + 1);
    if (k !== key || (g !== sig && now - at0 > 80)) { key = k; sig = g; at0 = now; paint(d, hi, c); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, canvas.width, canvas.height);
    if (still.width && still.height) x.drawImage(still, 0, 0);
    if (!d || !d.n) return;
    x.setTransform(dp, 0, 0, dp, OUT * dp, 0); x.lineCap = 'round'; x.strokeStyle = c;
    const hand = (i, r) => { const cx = X(i + 1), a = d.ang(i); x.moveTo(cx, mid); x.lineTo(cx + Math.cos(a) * r, mid + Math.sin(a) * r); };
    for (const on of [true, false]) {
      x.globalAlpha = on ? .9 : .3; x.lineWidth = 1.8; x.beginPath();
      for (let i = 0; i < Math.min(shown, d.n); i++) if (i !== hi && (i < d.use) === on) hand(i, rad[i]);
      x.stroke();
    }
    if (hi >= 0 && hi < Math.min(rad.length, d.n)) {
      const cx = X(hi + 1), r = Math.max(4, rad[hi]);
      x.strokeStyle = x.fillStyle = css['--ac']; x.lineWidth = 3;
      x.globalAlpha = .2; x.beginPath(); x.arc(cx, mid, r, 0, TAU); x.fill();
      x.globalAlpha = 1; x.stroke(); x.beginPath(); hand(hi, r); x.stroke();
    }
    x.globalAlpha = 1;
  }
  return { draw, recolor, X, set color(c) { col = c; }, get hover() { return hover; }, point };
}
