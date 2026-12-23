// Edge detection and contour tracing on pixel data (typed arrays, no allocation per pixel).

/**
 * Canny-style edges: blur, Sobel, non-maximum suppression, hysteresis. Returns Uint8Array map.
 * sub (Float32Array, 2 per pixel, optional): filled with the exact place of the edge inside its pixel.
 */
export function canny(d, w, h, threshold, sub = null, colour = false) {
  const n = w * h, mag = new Float32Array(n), dir = new Uint8Array(n), plane = new Float32Array(n), blur = new Float32Array(n);
  // brightness first; with colour, also red and blue against it: orange next to violet is an edge even when both are equally bright
  for (let ch = 0; ch < (colour ? 3 : 1); ch++) {
    for (let i = 0, j = 0; j < n; i += 4, j++) { const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; plane[j] = ch === 0 ? g : ch === 1 ? .55 * (d[i] - g) : .4 * (d[i + 2] - g); }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      blur[i] = (plane[i - w - 1] + 2 * plane[i - w] + plane[i - w + 1] + 2 * plane[i - 1] + 4 * plane[i] + 2 * plane[i + 1] + plane[i + w - 1] + 2 * plane[i + w] + plane[i + w + 1]) / 16;
    }
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      const gx = -blur[i - w - 1] + blur[i - w + 1] - 2 * blur[i - 1] + 2 * blur[i + 1] - blur[i + w - 1] + blur[i + w + 1];
      const gy = -blur[i - w - 1] - 2 * blur[i - w] - blur[i - w + 1] + blur[i + w - 1] + 2 * blur[i + w] + blur[i + w + 1];
      const m = Math.sqrt(gx * gx + gy * gy); if (m <= mag[i]) continue;
      mag[i] = m;
      let a = Math.atan2(gy, gx) * 57.29578; if (a < 0) a += 180;
      dir[i] = a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : 3;
    }
  }
  const nms = new Float32Array(n), lo = threshold * 0.5, hi = threshold * 1.5;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, m = mag[i];
    if (m < lo) continue;
    let m1, m2;
    switch (dir[i]) { // the two neighbours across the edge (y points down: 45 degrees is right and down)
      case 0: m1 = mag[i - 1]; m2 = mag[i + 1]; break;
      case 1: m1 = mag[i - w - 1]; m2 = mag[i + w + 1]; break;
      case 2: m1 = mag[i - w]; m2 = mag[i + w]; break;
      default: m1 = mag[i - w + 1]; m2 = mag[i + w - 1];
    }
    if (m > m1 && m >= m2) { // an edge right between two pixels counts once
      nms[i] = m;
      if (sub) { const q = m1 - 2 * m + m2, o = q < 0 ? Math.max(-.5, Math.min(.5, .5 * (m1 - m2) / q)) : 0, k = dir[i]; sub[2 * i] = k === 2 ? 0 : k === 3 ? -o : o; sub[2 * i + 1] = k === 0 ? 0 : o; }
    }
  }
  const out = new Uint8Array(n), stack = new Int32Array(n);
  let sp = 0;
  for (let i = 0; i < n; i++) if (nms[i] >= hi) { out[i] = 1; stack[sp++] = i; }
  while (sp > 0) {
    const i = stack[--sp];
    for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) {
      const k = i + dy + dx;
      if (k > 0 && k < n && !out[k] && nms[k] >= lo) { out[k] = 1; stack[sp++] = k; }
    }
  }
  // clear a 3px border (frame edges are not part of the picture)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) out[y * w + x] = 0;
  return out;
}

/** 1px boundary of bright shapes on a dark background (used for text and emoji). */
export function boundary(d, w, h, t = 128) {
  const n = w * h, g = new Uint8Array(n), out = new Uint8Array(n);
  for (let i = 0, j = 0; j < n; i += 4, j++) g[j] = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) > t ? 1 : 0;
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    const i = y * w + x;
    if (g[i] && (!g[i - w] || !g[i + w] || !g[i - 1] || !g[i + 1])) out[i] = 1;
  }
  return out;
}

// neighbour offsets within radius 5, nearest first
const OFF = [];
for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (dx || dy) OFF.push([dx, dy, dx * dx + dy * dy]);
OFF.sort((a, b) => a[2] - b[2]);

/** Follow edge pixels into polylines (gaps up to 5px are bridged). */
export function trace(map, w, h, minLen = 2, sub = null) {
  const vis = new Uint8Array(w * h), out = [];
  const next = (x, y) => {
    for (let k = 0; k < OFF.length; k++) {
      const nx = x + OFF[k][0], ny = y + OFF[k][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (map[j] && !vis[j]) return j;
    }
    return -1;
  };
  const walk = (start) => {
    const p = [];
    let j = start;
    while (j >= 0) { vis[j] = 1; const x = j % w, y = (j - x) / w; p.push(sub ? { x: x + sub[2 * j], y: y + sub[2 * j + 1] } : { x, y }); j = next(x, y); }
    return p;
  };
  for (let i = 0; i < map.length; i++) {
    if (!map[i] || vis[i]) continue;
    const fwd = walk(i);
    const sx = i % w, b = next(sx, (i - sx) / w);
    const path = b >= 0 ? walk(b).reverse().concat(fwd) : fwd;
    if (path.length >= minLen) out.push(path);
  }
  out.sort((a, b) => b.length - a.length);
  return out;
}

const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** Greedy nearest-endpoint ordering of paths. Returns { order: [paths (possibly reversed)], gaps: [] }. */
export function chain(paths) {
  if (!paths.length) return { order: [], gaps: [] };
  const left = paths.slice(1), order = [paths[0].slice()], gaps = [];
  while (left.length) {
    const tail = order[order.length - 1][order[order.length - 1].length - 1];
    let bi = 0, bd = Infinity, rev = false;
    for (let i = 0; i < left.length; i++) {
      const p = left[i], a = d2(tail, p[0]), b = d2(tail, p[p.length - 1]);
      if (a < bd) { bd = a; bi = i; rev = false; }
      if (b < bd) { bd = b; bi = i; rev = true; }
    }
    const p = left.splice(bi, 1)[0];
    order.push(rev ? p.slice().reverse() : p.slice());
    gaps.push(bd);
  }
  return { order, gaps };
}

/** Join paths into at most k groups, cutting the chain at its widest gaps. */
export function group(paths, k) {
  if (paths.length <= k) return paths.map(p => p.slice());
  const { order, gaps } = chain(paths);
  const cut = new Set(gaps.map((g, i) => [g, i]).sort((a, b) => b[0] - a[0]).slice(0, k - 1).map(x => x[1]));
  const out = [];
  let cur = order[0];
  for (let i = 1; i < order.length; i++) {
    if (cut.has(i - 1)) { out.push(cur); cur = order[i]; } else cur = cur.concat(order[i]);
  }
  out.push(cur);
  return out.sort((a, b) => b.length - a.length);
}

/** Rotate a closed path so it starts at its top-left-most point. */
export function startTopLeft(p) {
  if (p.length < 3 || d2(p[0], p[p.length - 1]) > 100) return p;
  let mi = 0, mv = Infinity;
  for (let i = 0; i < p.length; i++) { const v = p[i].x + p[i].y; if (v < mv) { mv = v; mi = i; } }
  return p.slice(mi).concat(p.slice(0, mi));
}

/**
 * Concatenate ordered paths into one closed sequence and resample to M points by arc length.
 * Jumps between paths are weighted shorter (but kept continuous, so the spectrum still
 * decays fast); jump[m]=1 marks the hidden segment m -> m+1.
 */
export function joinResample(order, M, jumpScale = .35) {
  const P = [], id = [];
  order.forEach((p, k) => { for (const q of p) { P.push(q); id.push(k); } });
  const n = P.length;
  if (n < 2) return null;
  const cum = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) {
    const a = P[i - 1], b = P[i % n], d = Math.hypot(a.x - b.x, a.y - b.y);
    cum[i] = cum[i - 1] + (id[i - 1] !== id[i % n] || i === n ? d * jumpScale : d);
  }
  const total = cum[n], xs = new Float64Array(M), ys = new Float64Array(M), seg = new Int32Array(M);
  let j = 0;
  for (let m = 0; m < M; m++) {
    const t = total * m / M;
    while (j < n - 1 && cum[j + 1] < t) j++;
    const a = P[j], b = P[(j + 1) % n], sl = cum[j + 1] - cum[j], f = sl ? (t - cum[j]) / sl : 0;
    xs[m] = a.x + (b.x - a.x) * f; ys[m] = a.y + (b.y - a.y) * f;
    seg[m] = (id[j] !== id[(j + 1) % n] || j === n - 1) ? -1 : id[j];
  }
  const jump = new Uint8Array(M);
  for (let m = 0; m < M; m++) {
    const a = seg[m], b = seg[(m + 1) % M];
    if (a < 0 || b < 0 || a !== b) jump[m] = 1;
  }
  return { xs, ys, jump };
}
