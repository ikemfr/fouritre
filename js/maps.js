// 3D maps from real measurements: land with its relief, the whole Earth, and city blocks. The data is made by tools/build_maps.py.
// Land and sea floor: ETOPO1 (NOAA), GMTED2010, SRTM, 3DEP (USGS). Cities: PLATEAU (MLIT, Japan), edited; credit is shown below the pictures.
const C = (h) => [0, 2, 4].map(i => parseInt(h.slice(i + 1, i + 3), 16) / 255);
const ramp = (stops) => { const S = stops.map(([h, c]) => [h, C(c)]); return (h) => { let i = 0; while (i < S.length - 2 && h > S[i + 1][0]) i++; const [a, p] = S[i], [b, q] = S[i + 1], t = Math.max(0, Math.min(1, (h - a) / (b - a))); return p.map((v, k) => v + (q[k] - v) * t); }; };
// colours by height in metres, as in an atlas
const SEA = [[-9000, '#0b1f5c'], [-6000, '#143a8c'], [-4000, '#1d5bb8'], [-2000, '#2f86d6'], [-200, '#6fc0ee'], [-1, '#a9e3f5']];
const atlas = ramp([...SEA, [0, '#4fae62'], [200, '#7cc46a'], [600, '#c3d97a'], [1200, '#f0d480'], [2000, '#dd9f58'], [3000, '#b06f4a'], [4200, '#f4efe9'], [6000, '#ffffff']]);
const volcano = ramp([...SEA, [0, '#3f9f6b'], [150, '#6fbf5f'], [500, '#c8dd72'], [900, '#f2c960'], [1300, '#e58a4a'], [1800, '#c9584a'], [2600, '#9a4a58'], [3100, '#d9d3e0'], [3700, '#ffffff']]);
const canyon = ramp([[600, '#5b8f6a'], [800, '#a8452f'], [1100, '#c8603a'], [1400, '#e08a4e'], [1700, '#f0b878'], [2000, '#e9d3a0'], [2200, '#9cb86a'], [2800, '#5f9a56']]);
const snow = ramp([[3000, '#5c8f63'], [4200, '#b7a36a'], [5200, '#8d7f96'], [5900, '#8fb7e6'], [6800, '#d3e6fa'], [8800, '#ffffff']]);

const wait = {};
const data = (name) => wait[name] || (wait[name] = fetch(`/assets/maps/${name}.json`).then(r => { if (!r.ok) throw new Error('map ' + r.status); return r.json(); }).catch(e => { wait[name] = null; throw e; }));
/** whole numbers, each written as one or more characters */
function reader(s) { let i = 0; return () => { let v = 0, sh = 0, b; do { b = s.charCodeAt(i++) - 63; v |= (b & 31) << sh; sh += 5; } while (b >= 32); return v & 1 ? ~(v >> 1) : v >> 1; }; }
/** heights in metres, row by row from the north-west; half: every cell the mean of four */
function relief({ w, h, cell, q, z: s }, half) {
  const next = reader(s); let z = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) { const x = k % w, up = k >= w; z[k] = next() + (x ? z[k - 1] : 0) + (up ? z[k - w] : 0) - (x && up ? z[k - w - 1] : 0); }
  for (let k = 0; k < z.length; k++) z[k] *= q;
  if (half) { const W = w >> 1, H = h >> 1, o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = 2 * y * w + 2 * x; o[y * W + x] = (z[a] + z[a + 1] + z[a + w] + z[a + w + 1]) / 4; } z = o; w = W; h = H; cell *= 2; }
  return { w, h, cell, z };
}
/** K contour heights. Land only: a round step (10, 20, 25, 50 ... m). With sea: closer together near the coast, which is always one of them. */
function heights(lo, hi, sea) {
  return (K) => {
    const out = [];
    if (!sea) { const s = (hi - lo) / K, p = 10 ** Math.floor(Math.log10(s)), st = [1, 2, 2.5, 5, 10].map(v => v * p).reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a)); for (let h = Math.ceil(lo / st + .05) * st; h < hi; h += st) out.push(h); return out; }
    const f = (h) => Math.sign(h) * Math.abs(h) ** .55, a = f(lo), b = f(hi), st = (b - a) / K;
    for (let i = Math.ceil(a / st + .2); i * st < b; i++) out.push(i ? Math.sign(i) * Math.abs(i * st) ** (1 / .55) : .5);
    return out;
  };
}
const range = (z) => { let lo = Infinity, hi = -Infinity; for (const v of z) { if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
const mesh = (V, F, vc, contour, piece) => ({ V: Float32Array.from(V), F: Uint32Array.from(F), flipZ: true, front: 1, col: { vc: Float32Array.from(vc), ready: true }, contour, piece, rig: null, anims: [], motions: [], names: [] });

/** A piece of land with cut sides. up: how many times the heights are stretched. */
function block({ w, h, cell, z }, { up, tint = atlas, soil = '#8a6a4f' }) {
  const [lo, hi] = range(z), n = w * h, rim = []; for (let x = 0; x < w; x++) rim.push(x); for (let y = 1; y < h; y++) rim.push(y * w + w - 1); for (let x = w - 2; x >= 0; x--) rim.push((h - 1) * w + x); for (let y = h - 2; y > 0; y--) rim.push(y * w);
  const V = new Float32Array(3 * (n + 2 * rim.length)), vc = new Float32Array(V.length), level = new Float32Array(n + 2 * rim.length).fill(NaN), F = [], s = 1 / (cell * Math.max(w, h)), so = C(soil);
  const put = (i, k, y, c) => { V[3 * i] = (k % w - (w - 1) / 2) * cell * s; V[3 * i + 1] = y; V[3 * i + 2] = (Math.floor(k / w) - (h - 1) / 2) * cell * s; for (let a = 0; a < 3; a++) vc[3 * i + a] = c[a]; };
  for (let k = 0; k < n; k++) { put(k, k, (z[k] - lo) * up * s, tint(z[k])); level[k] = z[k]; }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const a = y * w + x; F.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const m = rim.length; rim.forEach((k, j) => { put(n + j, k, V[3 * k + 1], so.map(v => v * 1.15)); put(n + m + j, k, -.045, so); const a = n + j, b = n + (j + 1) % m; F.push(a, b, a + m, b, b + m, a + m); });
  const at = heights(lo, hi, lo < -20 && hi > 20); return mesh(V, F, vc, (K) => ({ val: level, at: at(K) }));
}
/** The Earth as a ball with stretched relief. */
function globe({ w, h, z }, { up }) {
  const V = [], vc = [], F = [], [lo, hi] = range(z), level = new Float32Array(w * h + 2), mean = (y) => { let s = 0; for (let x = 0; x < w; x++) s += z[y * w + x]; return s / w; };
  const put = (lat, lon, e) => { const r = 1 + e * up / 6371000, c = Math.cos(lat) * r; V.push(c * Math.sin(lon), Math.sin(lat) * r, c * Math.cos(lon)); vc.push(...atlas(e)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = z[y * w + x]; put(Math.PI * (.5 - (y + .5) / h), 2 * Math.PI * ((x + .5) / w - .5), e); level[y * w + x] = e; }
  const N = w * h, S = N + 1; put(Math.PI / 2, 0, level[N] = mean(0)); put(-Math.PI / 2, 0, level[S] = mean(h - 1));
  for (let x = 0; x < w; x++) { const x1 = (x + 1) % w; F.push(N, x, x1, S, (h - 1) * w + x1, (h - 1) * w + x); for (let y = 0; y < h - 1; y++) { const a = y * w + x, b = y * w + x1; F.push(a, a + w, b, b, a + w, b + w); } }
  const at = heights(lo, hi, true); return mesh(V, F, vc, (K) => ({ val: level, at: at(K) }));
}
/** City blocks: every building in the colour of its height, on ground laid through the feet of the buildings. one: a single building, coloured from foot to top. */
const TOWN = ramp([[0, '#3fb7a6'], [15, '#5cc68a'], [30, '#b9d65f'], [50, '#ffd24d'], [80, '#ff9d4a'], [120, '#ff6b6b'], [180, '#e667b8'], [250, '#a78bff']]);
const TIER = ramp([[0, '#e8845c'], [.3, '#ffd24d'], [.5, '#8fd67a'], [.72, '#58c6d8'], [1, '#a78bff']]);
function town({ size, q, b }, { one }) {
  const next = reader(b), s = 1 / size, V = [], vc = [], F = [], piece = [], B = [], n = next(); let e = 0, o = 0, u = 0, top = 0;
  for (let i = 0; i < n; i++) {
    const nv = next(), nf = next(), at = piece.length; let lo = Infinity, hi = -Infinity, cx = 0, cy = 0;
    for (let k = 0; k < nv; k++) { e += next(); o += next(); u += next(); V.push(e * q * s, u * q * s, -o * q * s); piece.push(i); lo = Math.min(lo, u * q); hi = Math.max(hi, u * q); cx += e * q / nv; cy += o * q / nv; }
    const c = TOWN(hi - lo), y = (k) => V[3 * (at + k) + 1] / s; for (let k = 0; k < nv; k++) { const f = (y(k) - lo) / (hi - lo), t = one ? 1 : .72 + .28 * f; vc.push(...(one ? TIER(f) : c).map(v => v * t)); }
    const flat = new Map(); let a = 0, roof = hi, most = 0; // the height with the most roof
    for (let k = 0; k < nf; k++) {
      a += next(); const t = [a, a + next(), a + next()], p = t.map(j => 3 * (at + j)); F.push(at + t[0], at + t[1], at + t[2]);
      const h = Math.max(y(t[0]), y(t[1]), y(t[2])), d = h - Math.min(y(t[0]), y(t[1]), y(t[2])); if (d > 1 || h < lo + 2) continue;
      const m = (flat.get(h) || 0) + Math.abs((V[p[1]] - V[p[0]]) * (V[p[2] + 2] - V[p[0] + 2]) - (V[p[1] + 2] - V[p[0] + 2]) * (V[p[2]] - V[p[0]])); flat.set(h, m); if (m > most) { most = m; roof = h; }
    }
    B.push({ at, nv, lo, hi, roof, cx, cy }); top = Math.max(top, hi - lo);
  }
  const G = 28, g0 = piece.length, R = size * .53, so = C('#5a6a78');
  for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) {
    const X = (2 * x / G - 1) * R, Y = (1 - 2 * y / G) * R; let a = 0, w = 0; for (const { cx, cy, lo } of B) { const d = 1 / ((cx - X) ** 2 + (cy - Y) ** 2 + 900) ** 1.5; a += d * lo; w += d; }
    V.push(X * s, (a / w - .5) * s, -Y * s); vc.push(...so); piece.push(-1);
    if (x && y) { const k = g0 + y * (G + 1) + x; F.push(k - G - 2, k - 1, k - G - 1, k - G - 1, k - 1, k); }
  }
  // Lines run around each building at whole numbers: one at the foot, one just below the main roof, evenly between, the rest on what stands on the roof.
  const contour = (K) => {
    const val = new Float32Array(piece.length).fill(NaN); let most = 0;
    for (const { at, nv, lo, hi, roof } of B) {
      const m = Math.max(1, Math.round((roof - lo) / top * K)), x = Math.round((hi - roof) / top * K); most = Math.max(most, m + x);
      for (let k = at; k < at + nv; k++) { const h = V[3 * k + 1] / s; val[k] = h <= roof ? -.04 + (h - lo) / (roof - lo) * (m + .06) : m + .02 + (h - roof) / (hi - roof) * (x + .02); }
    }
    return { val, at: Array.from({ length: most + 1 }, (_, i) => i) };
  };
  return mesh(V, F, vc, contour, piece);
}

const T = { kind: town, credit: 'm3city', set: { slices: 20, groups: 64, n: 1000, yaw: .6, pitch: -.6, zoom: 1.1 } };
export const MAPS = {
  earth: { kind: globe, up: 28, spin: -.3, set: { slices: 24, groups: 32, yaw: 2.5, pitch: -.4, zoom: 1.1 } },
  japan: { kind: block, up: 14, set: { slices: 30, groups: 32, yaw: -.3, pitch: -.85, zoom: .95 } },
  fuji: { kind: block, up: 2.2, tint: volcano, set: { slices: 40, groups: 24, yaw: -.3, pitch: -.45, zoom: 1 } },
  sakura: { kind: block, up: 3.5, tint: volcano, set: { slices: 40, groups: 24, yaw: -.3, pitch: -.62, zoom: 1 } },
  aso: { kind: block, up: 3.5, tint: volcano, set: { slices: 40, groups: 24, yaw: -.3, pitch: -.62, zoom: 1 } },
  canyon: { kind: block, up: 2.2, tint: canyon, set: { slices: 30, groups: 24, yaw: .3, pitch: -.65, zoom: 1 } },
  everest: { kind: block, up: 1.6, tint: snow, set: { slices: 40, groups: 24, yaw: -.3, pitch: -.6, zoom: 1 } },
  hawaii: { kind: block, up: 9, set: { slices: 36, groups: 24, yaw: -.3, pitch: -.65, zoom: 1.05 } },
  shinjuku: T, tokyo: T, shibuya: T,
  matsue: { ...T, one: true, set: { slices: 40, groups: 16, yaw: .6, pitch: -.25, zoom: 1.1 } },
};
for (const k in MAPS) { const m = MAPS[k] = { ...MAPS[k] }; m.flat = m.kind !== globe && !m.one; // may fill a wide board
  m.set = { method: 'level', pts: 16384, show: 'soft', ...m.set }; m.load = async (small) => { const d = await data(k); return m.kind(m.kind === town ? d : relief(d, small), m); }; }
