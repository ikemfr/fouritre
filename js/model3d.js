// 3D mode: mesh -> 3D lines (slices along X/Y/Z, a lattice of all three, or sharp edges),
// split into several groups -> real Fourier series per axis for each group.
// Each frequency k is an ellipse in space: A_k cos(kt) + B_k sin(kt).
import { TAU, fft } from './fourier.js';
import { laplaceFit3 } from './laplace.js';
import { createGL } from './gl3.js';
import { readModel, parseVMD, poseVerts, motionDur, MOTIONS, headHeight } from './meshio.js';
import { SAMPLES as MADE } from './shapes.js';
import { CHARACTERS, character } from './online.js';
import { MAPS } from './maps.js';

const FIRST = 'shark', SHOWN = { ...CHARACTERS, ...MADE }, SAMPLES = { ...SHOWN, ...MAPS }; // FIRST: shown when 3D mode is opened, so it has to be there at once

export function create(api) {
  const { S, T, toast } = api;
  const $ = (id) => document.getElementById(id);
  const PICS = '#m3s [data-s], #m3t [data-s]', P = { method: 'y', slices: 40, pts: 4096, rot: true, show: 'soft', hide: true, groups: 12 };
  let mesh = null, groups = [], tm = 0, done = false, pause = 0;
  let yaw = .6, pitch = .35, zoom = 1, drag = null, pinch = null, vy = 0, vp = 0, lastName = FIRST, loaded = false;
  const ptrs = new Map();

  // ---------- meshes
  function weld(pos, idx) {
    // merge identical positions -> indexed mesh
    const map = new Map(), V = [], remap = new Int32Array(pos.length / 3);
    for (let i = 0; i < pos.length / 3; i++) {
      const k = Math.round(pos[3 * i] * 1e5) + ',' + Math.round(pos[3 * i + 1] * 1e5) + ',' + Math.round(pos[3 * i + 2] * 1e5);
      let j = map.get(k);
      if (j === undefined) { j = V.length / 3; map.set(k, j); V.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); }
      remap[i] = j;
    }
    const F = [];
    const tri = idx || Array.from({ length: pos.length / 3 }, (_, i) => i);
    for (let i = 0; i + 2 < tri.length; i += 3) {
      const a = remap[tri[i]], b = remap[tri[i + 1]], c = remap[tri[i + 2]];
      if (a !== b && b !== c && a !== c) F.push(a, b, c);
    }
    return normalize({ V: new Float64Array(V), F: new Uint32Array(F) });
  }
  /** Avatars paint brows, lashes and frills on see-through sheets: faces that are fully transparent must not become lines. */
  function opaque(C) {
    if (!C || !C.ready || C.vc) return () => true;
    const U = C.uv, W = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.34, .33, .33]];
    return (a, b, c) => {
      const M = C.mats[C.mat[a]], T = M && M.img >= 0 ? C.imgs[M.img] : null; if (!T) return true;
      for (const [x, y, z] of W) { let u = (U[2 * a] * x + U[2 * b] * y + U[2 * c] * z) * M.sc[0] + M.off[0], v = (U[2 * a + 1] * x + U[2 * b + 1] * y + U[2 * c + 1] * z) * M.sc[1] + M.off[1]; u -= Math.floor(u); v -= Math.floor(v); if (T.d[4 * (Math.min(T.h - 1, Math.floor(v * T.h)) * T.w + Math.min(T.w - 1, Math.floor(u * T.w))) + 3] >= 80) return true; }
      return false;
    };
  }
  /** Indexed mesh (possibly rigged): merge equal positions, remember which original vertex each one is. */
  function weldIdx(model) {
    const src = model.V, map = new Map(), V = [], orig = [], remap = new Int32Array(src.length / 3), fz = model.flipZ ? -1 : 1;
    let pi = 0; const ps = model.parts, pt = ps && ((i) => { while (pi + 1 < ps.length && ps[pi + 1].base <= i) pi++; return pi; });
    for (let i = 0; i < src.length / 3; i++) {
      const x = src[3 * i], y = src[3 * i + 1], z = src[3 * i + 2] * fz;
      const k = Math.round(x * 1e5) + ',' + Math.round(y * 1e5) + ',' + Math.round(z * 1e5) + (pt ? ',' + pt(i) : model.piece ? ',' + model.piece[i] : ''); // built-in parts move apart, so they are never welded together
      let j = map.get(k);
      if (j === undefined) { j = V.length / 3; map.set(k, j); V.push(x, y, z); orig.push(i); }
      remap[i] = j;
    }
    const seen = opaque(model.col);
    const F = [], Fo = []; // Fo: the same faces with the original corners (texture seams survive the welding)
    for (let i = 0; i + 2 < model.F.length; i += 3) {
      const a = remap[model.F[i]], b = remap[model.F[i + 1]], c = remap[model.F[i + 2]];
      if (a !== b && b !== c && a !== c && seen(model.F[i], model.F[i + 1], model.F[i + 2])) { F.push(a, b, c); Fo.push(model.F[i], model.F[i + 1], model.F[i + 2]); }
    }
    const m = normalize({ V: new Float64Array(V), F: new Uint32Array(F) });
    m.orig = Int32Array.from(orig); m.remap = remap; m.skin = m.orig.slice(); for (let i = Fo.length - 1; i >= 0; i--) m.skin[F[i]] = Fo[i]; m.parts = model.parts || null; m.Fo = Uint32Array.from(Fo); if (model.contour) m.contour = (K) => { const { val, at } = model.contour(K); return { val: Float32Array.from(orig, i => val[i]), at }; }; m.src = src; m.model = model.rig ? model : null; m.fz = fz; m.col = model.col && model.col.ready ? model.col : null;
    return m;
  }
  function normalize(m) {
    const V = m.V; let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < V.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], V[i + a]); hi[a] = Math.max(hi[a], V[i + a]); }
    const c = lo.map((v, a) => (v + hi[a]) / 2), s = 2 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-9);
    for (let i = 0; i < V.length; i += 3) for (let a = 0; a < 3; a++) V[i + a] = (V[i + a] - c[a]) * s;
    m.xf = { c, s };
    return m;
  }
  // ---------- lines from a mesh
  function slices(m, K, ax = 1) {
    const V = m.V, F = m.F;
    let lo = Infinity, hi = -Infinity;
    for (let i = ax; i < V.length; i += 3) { lo = Math.min(lo, V[i]); hi = Math.max(hi, V[i]); }
    // people: the head gets a bigger share of the slices, so that eyes and mouth show in the lines
    let hy = null, share = 0; if (ax === 1 && m.model) { const h = headHeight(m.model); if (h != null) { hy = (h - m.xf.c[1]) * m.xf.s; const p = (hi - hy) / (hi - lo); if (p > .04 && p < .35) share = Math.min(.5, p * 2.6); } }
    const out = [];
    for (let k = 0; k < K; k++) {
      const v = (k + .5) / K, h = (share ? v < 1 - share ? lo + v / (1 - share) * (hy - lo) : hy + (v - 1 + share) / share * (hi - hy) : lo + v * (hi - lo)) + 1e-7;
      out.push(cut(m, (i) => V[3 * i + ax], h));
    }
    return follow(out, (hi - lo) / K);
  }
  /** Contour lines of a 3D map: like slices, but at real heights. */
  function contours(m, K) {
    const long = (l) => { let d = 0; for (let i = 1; i < l.length && d < .06; i++) d += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2]); return d >= .06; };
    const { val, at } = m.contour(K); return follow(at.map(h => cut(m, (i) => val[i], h + 1e-4).filter(long)).filter(l => l.length), .02);
  }
  /** Lines where the value of the mesh points passes h. Closed ones end on their first point; at the rim of an open surface a line just ends (.open). */
  function cut(m, val, h) {
    const V = m.V, F = m.F, adj = new Map(), pt = new Map();
    const ekey = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a;
    const cross = (a, b, f) => {
      const key = ekey(a, b);
      if (!pt.has(key)) { const ya = val(a) - h, yb = val(b) - h, t = ya / (ya - yb); const q = [0, 1, 2].map(c => V[3 * a + c] + (V[3 * b + c] - V[3 * a + c]) * t); q.k = [a, b, a, t, 0, f]; pt.set(key, q); }
      return key;
    };
    for (let f = 0; f < F.length; f += 3) {
      const a = F[f], b = F[f + 1], c = F[f + 2], x = val(a), y = val(b), z = val(c), p = x > h, q = y > h, r = z > h;
      if ((p === q && q === r) || x !== x || y !== y || z !== z) continue; // NaN: a face that is not part of the map
      const k1 = p !== q ? cross(a, b, f) : cross(b, c, f), k2 = p !== r ? cross(c, a, f) : cross(b, c, f); if (k1 === k2) continue;
      for (const [u, v] of [[k1, k2], [k2, k1]]) { if (!adj.has(u)) adj.set(u, []); adj.get(u).push(v); }
    }
    const used = new Set(), loops = [];
    const walk = (start) => {
      const loop = []; let cur = start, prev = -1, last = start;
      while (cur !== undefined && !used.has(cur)) { used.add(cur); loop.push(pt.get(cur)); last = cur; const nx = adj.get(cur).find(x => x !== prev && !used.has(x)); prev = cur; cur = nx; }
      if (loop.length < 4) return;
      if (adj.get(last).includes(start)) loop.push(loop[0]); else loop.open = true;
      loops.push(loop);
    };
    for (const [k, nb] of adj) if (nb.length === 1 && !used.has(k)) walk(k); // from the rim first
    for (const k of adj.keys()) if (!used.has(k)) walk(k);
    return loops;
  }
  function follow(out, step) {
    // follow each limb from slice to slice, so that one chain of circles stays on one part of the body
    const tracks = []; let open = [];
    for (const loops of out) {
      const cur = loops.map(l => { const c = [0, 0, 0]; for (const p of l) for (let a = 0; a < 3; a++) c[a] += p[a] / l.length; let r = 0; for (const p of l) r += Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / l.length; return { l, c, r }; });
      const pairs = [];
      open.forEach((t, i) => cur.forEach((q, j) => { const d = Math.hypot(t.c[0] - q.c[0], t.c[1] - q.c[1], t.c[2] - q.c[2]); if (d < .5 * (t.r + q.r) + 3 * step) pairs.push([d + Math.abs(t.r - q.r), i, j]); }));
      pairs.sort((a, b) => a[0] - b[0]);
      const ti = new Set(), nx = [];
      for (const [, i, j] of pairs) { if (ti.has(i) || cur[j].t) continue; ti.add(i); cur[j].t = open[i].t; }
      for (const q of cur) { if (!q.t) tracks.push(q.t = []); q.t.push(q.l); nx.push(q); }
      open = nx;
    }
    // tracks one after another (nearest end first), each loop started near the previous end
    const order = [], left = tracks; let last = null;
    const d2 = (l) => { let b = Infinity; for (const p of l) b = Math.min(b, (p[0] - last[0]) ** 2 + (p[1] - last[1]) ** 2 + (p[2] - last[2]) ** 2); return b; };
    while (left.length) {
      let bi = 0, br = false, bd = Infinity;
      if (last) left.forEach((t, i) => { const a = d2(t[0]), b = d2(t[t.length - 1]); if (a < bd) { bd = a; bi = i; br = false; } if (b < bd) { bd = b; bi = i; br = true; } });
      const t = left.splice(bi, 1)[0]; if (br) t.reverse();
      t.forEach((l, q) => {
        let bj = 0; if (last) { let b = Infinity; l.forEach((p, j) => { const d = (p[0] - last[0]) ** 2 + (p[1] - last[1]) ** 2 + (p[2] - last[2]) ** 2; if (d < b) { b = d; bj = j; } }); }
        if (l.open) { if (bj > l.length / 2) l.reverse(); if (!q) l.head = true; order.push(l); last = l[l.length - 1]; return; }
        const core = l.slice(0, -1), r = core.slice(bj).concat(core.slice(0, bj)); r.push(r[0]);
        if (!q) r.head = true; // a new limb starts here
        order.push(r); last = r[r.length - 1];
      });
    }
    return order;
  }
  /**
   * Built-in models know their parts: wind one unbroken line around each part, down as one spiral and back up between its turns.
   * A closed curve without hidden jumps needs only a few circles.
   */
  function wrapLines(m, K) {
    const V = m.V, gap = 2 / Math.max(4, K), out = [];
    for (const p of m.parts) {
      const id = (i, j) => m.remap[p.base + j * p.nu + ((i % p.nu) + p.nu) % p.nu];
      // length of the part along its axis, measured on the surface
      const cum = new Float64Array(p.nv + 1);
      for (let j = 1; j <= p.nv; j++) {
        let d = 0; for (let i = 0; i < p.nu; i++) { const a = 3 * id(i, j - 1), b = 3 * id(i, j); d += Math.hypot(V[a] - V[b], V[a + 1] - V[b + 1], V[a + 2] - V[b + 2]); }
        cum[j] = cum[j - 1] + d / p.nu;
      }
      const L = cum[p.nv]; if (!(L > 0)) continue;
      const at = (i, f) => { // point on ring position i at length fraction f
        const t = Math.max(0, Math.min(1, f)) * L; let j = 0; while (j < p.nv - 1 && cum[j + 1] < t) j++;
        const d = cum[j + 1] - cum[j], u = d ? (t - cum[j]) / d : 0, a = id(i, j), b = id(i, j + 1);
        const q = [0, 1, 2].map(x => V[3 * a + x] + (V[3 * b + x] - V[3 * a + x]) * u); q.k = [a, b, a, u, 0]; return q;
      };
      const T = Math.max(1, Math.round(L / (2 * gap) * (p.dense || 1))), n = p.nu, line = [];
      if (p.long) { // along the part instead of around it
        const st = Math.max(1, Math.round(n / Math.max(4, p.long))); let dn = true;
        for (let i = 0; i < n; i += st) { for (let j = 0; j <= p.nv; j++) line.push(at(i, dn ? j / p.nv : 1 - j / p.nv)); dn = !dn; }
      } else {
        for (let q = 0; q <= T * n; q++) line.push(at(q, q / (T * n)));
        for (let q = 1; q < n / 2; q++) line.push(at(q, 1));
        for (let q = T * n; q >= 0; q--) line.push(at(q + (n >> 1), q / (T * n)));
        for (let q = (n >> 1) - 1; q >= 0; q--) line.push(at(q, 0));
      }
      line.head = true; out.push(line);
    }
    return out;
  }
  function sharpEdges(m, deg = 32) {
    const V = m.V, F = m.F, edges = new Map(), nrm = [];
    for (let f = 0; f < F.length; f += 3) {
      const [a, b, c] = [F[f], F[f + 1], F[f + 2]].map(i => [V[3 * i], V[3 * i + 1], V[3 * i + 2]]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      nrm.push(n.map(x => x / l));
      for (let e = 0; e < 3; e++) { const i = F[f + e], j = F[f + (e + 1) % 3], k = i < j ? i + ',' + j : j + ',' + i; if (!edges.has(k)) edges.set(k, []); edges.get(k).push(f / 3); }
    }
    const cosT = Math.cos(deg * Math.PI / 180), adj = new Map();
    for (const [k, fs] of edges) {
      const sharp = fs.length === 1 || (fs.length === 2 && nrm[fs[0]][0] * nrm[fs[1]][0] + nrm[fs[0]][1] * nrm[fs[1]][1] + nrm[fs[0]][2] * nrm[fs[1]][2] < cosT);
      if (!sharp) continue;
      const [i, j] = k.split(',').map(Number);
      for (const [x, y] of [[i, j], [j, i]]) { if (!adj.has(x)) adj.set(x, []); adj.get(x).push(y); }
    }
    let polys = []; const used = new Set(), P3 = (i) => { const q = [V[3 * i], V[3 * i + 1], V[3 * i + 2]]; q.k = [i, i, i, 0, 0]; return q; };
    const ek = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    for (const s of adj.keys()) for (const t0 of adj.get(s)) {
      if (used.has(ek(s, t0))) continue;
      const line = [P3(s)]; let prev = s, cur = t0;
      while (cur !== undefined) {
        used.add(ek(prev, cur)); line.push(P3(cur));
        const nx = (adj.get(cur) || []).find(x => !used.has(ek(cur, x))); prev = cur; cur = nx;
      }
      polys.push(line);
    }
    // smooth parts (long hair, round shapes) have almost no sharp edges and would vanish: fill them with slices
    for (const l of fillGaps(m, polys, edges, nrm, cosT)) polys.push(l);
    if (!polys.length) return null;
    if (polys.length > 4000) { // a whole town: the short strokes could not be told apart anyway, and chaining them all takes seconds
      const len = new Map(polys.map(l => [l, l.reduce((a, p, i) => i ? a + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1], p[2] - l[i - 1][2]) : 0, 0)])), min = [...len.values()].sort((a, b) => b - a)[4000];
      polys = polys.filter(l => len.get(l) > min);
    }
    // chain polylines by nearest endpoint
    const left = polys.slice(1), order = [polys[0]];
    while (left.length) {
      const e = order[order.length - 1][order[order.length - 1].length - 1];
      let bi = 0, br = false, bd = Infinity;
      left.forEach((p, i) => { const a = p[0], b = p[p.length - 1]; const da = (a[0] - e[0]) ** 2 + (a[1] - e[1]) ** 2 + (a[2] - e[2]) ** 2, db = (b[0] - e[0]) ** 2 + (b[1] - e[1]) ** 2 + (b[2] - e[2]) ** 2; if (da < bd) { bd = da; bi = i; br = false; } if (db < bd) { bd = db; bi = i; br = true; } });
      const p = left.splice(bi, 1)[0]; order.push(br ? p.reverse() : p);
    }
    return order;
  }
  /**
   * Faces far from every sharp-edge line are "uncovered". Group them into connected patches and slice each patch
   * across its longest side, so a smooth twin tail or a ball still gets drawn.
   */
  function fillGaps(m, polys, edges, nrm, cosT) {
    const V = m.V, F = m.F, nf = F.length / 3;
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < V.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], V[i + a]); hi[a] = Math.max(hi[a], V[i + a]); }
    const D = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, cs = D / 45;
    const key = (x, y, z) => (Math.floor((x - lo[0]) / cs) * 4096 + Math.floor((y - lo[1]) / cs)) * 4096 + Math.floor((z - lo[2]) / cs);
    const cov = new Set();
    for (const l of polys) for (let i = 0; i < l.length; i++) {
      const p = l[i], q = l[Math.min(l.length - 1, i + 1)], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / (cs * .5)));
      for (let s = 0; s <= n; s++) {
        const x = p[0] + (q[0] - p[0]) * s / n, y = p[1] + (q[1] - p[1]) * s / n, z = p[2] + (q[2] - p[2]) * s / n;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) cov.add(key(x + dx * cs, y + dy * cs, z + dz * cs));
      }
    }
    // uncovered faces, joined into patches across smooth (not sharp) edges
    const unc = new Uint8Array(nf), par = new Int32Array(nf).map((_, i) => i), fnd = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let f = 0; f < nf; f++) {
      const a = F[3 * f], b = F[3 * f + 1], c = F[3 * f + 2];
      unc[f] = cov.has(key((V[3 * a] + V[3 * b] + V[3 * c]) / 3, (V[3 * a + 1] + V[3 * b + 1] + V[3 * c + 1]) / 3, (V[3 * a + 2] + V[3 * b + 2] + V[3 * c + 2]) / 3)) ? 0 : 1;
    }
    for (const fs of edges.values()) {
      if (fs.length !== 2 || !unc[fs[0]] || !unc[fs[1]]) continue;
      const p = nrm[fs[0]], q = nrm[fs[1]];
      if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] >= cosT) par[fnd(fs[1])] = fnd(fs[0]);
    }
    const patches = new Map();
    for (let f = 0; f < nf; f++) if (unc[f]) { const r = fnd(f); if (!patches.has(r)) patches.set(r, []); patches.get(r).push(f); }
    const out = [];
    for (const fs of patches.values()) {
      const pl = [Infinity, Infinity, Infinity], ph = [-Infinity, -Infinity, -Infinity];
      for (const f of fs) for (let e = 0; e < 3; e++) { const i = F[3 * f + e]; for (let a = 0; a < 3; a++) { pl[a] = Math.min(pl[a], V[3 * i + a]); ph[a] = Math.max(ph[a], V[3 * i + a]); } }
      const ext = [0, 1, 2].map(a => ph[a] - pl[a]), ax = ext.indexOf(Math.max(...ext));
      if (ext[ax] < cs * 2.5) continue; // a speck
      // flat panels stay empty (that is the look of this mode); only curved patches get slices
      let sx = 0, sy = 0, sz = 0; for (const f of fs) { sx += nrm[f][0]; sy += nrm[f][1]; sz += nrm[f][2]; }
      if (Math.hypot(sx, sy, sz) / fs.length > .75) continue;
      const K = Math.max(2, Math.min(28, Math.round(ext[ax] / (cs * 2.2))));
      for (let k = 0; k < K; k++) for (const ch of sliceFaces(V, F, fs, ax, pl[ax] + (k + .5) / K * ext[ax] + 1e-7)) if (ch.length > 2) out.push(ch);
    }
    return out;
  }
  /** Cut the given faces with the plane coordinate[ax] = h: open chains and closed loops, points anchored to the mesh. */
  function sliceFaces(V, F, faces, ax, h) {
    const adj = new Map(), pt = new Map();
    const ekey = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a;
    const cut = (a, b, f) => {
      const k = ekey(a, b);
      if (!pt.has(k)) { const ya = V[3 * a + ax] - h, yb = V[3 * b + ax] - h, t = ya / (ya - yb); const q = [0, 1, 2].map(c => V[3 * a + c] + (V[3 * b + c] - V[3 * a + c]) * t); q.k = [a, b, a, t, 0, f]; pt.set(k, q); }
      return k;
    };
    for (const f of faces) {
      const ids = [F[3 * f], F[3 * f + 1], F[3 * f + 2]], s = ids.map(i => V[3 * i + ax] > h);
      if (s[0] === s[1] && s[1] === s[2]) continue;
      const ks = [];
      for (let e = 0; e < 3; e++) if (s[e] !== s[(e + 1) % 3]) ks.push(cut(ids[e], ids[(e + 1) % 3], 3 * f));
      if (ks.length !== 2 || ks[0] === ks[1]) continue;
      for (const [x, y] of [[ks[0], ks[1]], [ks[1], ks[0]]]) { if (!adj.has(x)) adj.set(x, []); adj.get(x).push(y); }
    }
    const used = new Set(), chains = [];
    const walk = (start) => {
      const ch = []; let cur = start, prev = -1;
      while (cur !== undefined && !used.has(cur)) { used.add(cur); ch.push(pt.get(cur)); const nx = (adj.get(cur) || []).find(x => x !== prev && !used.has(x)); prev = cur; cur = nx; }
      if (cur !== undefined && cur === start && ch.length > 3) ch.push(ch[0]);
      return ch;
    };
    for (const [k, nb] of adj) if (nb.length === 1 && !used.has(k)) chains.push(walk(k)); // open ends first
    for (const k of adj.keys()) if (!used.has(k)) chains.push(walk(k)); // closed loops
    return chains;
  }
  /** Colour (0-255 rgb, lifted so it reads on a dark background) of a surface point, from the model's textures. */
  const OFF = []; // a spot where the texture is see-through
  function colorAt(m, k) {
    const C = m.col; if (!C) return null;
    const o = m.skin, own = (i) => { const f = k[5]; if (f != null) for (let e = f; e < f + 3; e++) if (m.remap[m.Fo[e]] === i) return m.Fo[e]; return o[i]; }; // the corner of the face the point lies on: layers share positions but not materials
    const a = own(k[0]), b = own(k[1]), c = own(k[2]), w1 = k[3], w2 = k[4], U = C.uv;
    if (C.vc) { const q = C.vc, f = (x) => 255 * (q[3 * a + x] + (q[3 * b + x] - q[3 * a + x]) * w1 + (q[3 * c + x] - q[3 * a + x]) * w2); return liftRgb(f(0), f(1), f(2)); }
    let u = U[2 * a] + (U[2 * b] - U[2 * a]) * w1 + (U[2 * c] - U[2 * a]) * w2, v = U[2 * a + 1] + (U[2 * b + 1] - U[2 * a + 1]) * w1 + (U[2 * c + 1] - U[2 * a + 1]) * w2;
    if (Math.max(Math.abs(U[2 * a] - U[2 * b]), Math.abs(U[2 * a] - U[2 * c]), Math.abs(U[2 * a + 1] - U[2 * b + 1]), Math.abs(U[2 * a + 1] - U[2 * c + 1])) > .3) {
      const n = w1 > .5 && w1 >= w2 ? b : w2 > .5 ? c : a; u = U[2 * n]; v = U[2 * n + 1]; // a seam: take the nearest corner
    }
    const M = C.mats[C.mat[a]]; if (!M) return null;
    let r = 255, g = 255, bl = 255, tex = false;
    if (M.img >= 0) {
      const T = C.imgs[M.img];
      if (T) {
        let uu = u * M.sc[0] + M.off[0], vv = v * M.sc[1] + M.off[1]; uu -= Math.floor(uu); vv -= Math.floor(vv);
        const i = 4 * (Math.min(T.h - 1, Math.floor(vv * T.h)) * T.w + Math.min(T.w - 1, Math.floor(uu * T.w)));
        if (T.d[i + 3] < 80) return OFF;
        r = T.d[i]; g = T.d[i + 1]; bl = T.d[i + 2]; tex = true;
      }
    }
    // glTF: colour factor (linear) times texture; MMD: the texture alone, or the diffuse colour when there is none
    if (C.linear) { const f = M.f.map(x => Math.pow(Math.max(0, Math.min(1, x)), 1 / 2.2)); r *= f[0]; g *= f[1]; bl *= f[2]; }
    else if (!tex) { r = 255 * Math.min(1, M.f[0]); g = 255 * Math.min(1, M.f[1]); bl = 255 * Math.min(1, M.f[2]); }
    // dark hair / clothes would vanish on the dark background: raise the lightness, keep hue and saturation
    return liftRgb(r, g, bl);
  }
  function liftRgb(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let l = (mx + mn) / 2, h = 0, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    if (sat > .08) { sat = Math.min(1, sat * 1.4 + .12); l = Math.max(l, .6); } else l = Math.max(l, .72); // grey stays soft grey
    const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(h % 2 - 1)), m = l - c / 2;
    const [R, G, B2] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
    return [(R + m) * 255, (G + m) * 255, (B2 + m) * 255];
  }
  /** Where the M samples sit on the polylines (evenly by length). Used again for every pose, so a sample stays on its spot of the model. */
  function plan3(order, M) {
    const P3 = [], id = [];
    order.forEach((l, k) => l.forEach(p => { P3.push(p); id.push(k); }));
    const n = P3.length, cum = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) {
      const a = P3[i - 1], b = P3[i % n], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      cum[i] = cum[i - 1] + (id[i - 1] !== id[i % n] || i === n ? d * .35 : d);
    }
    const at = new Int32Array(M), fr = new Float32Array(M), seg = new Int32Array(M), C = P3.some(p => p.c) ? new Uint8Array(M * 3) : null, gone = new Uint8Array(M);
    let j = 0;
    for (let m = 0; m < M; m++) {
      const t = cum[n] * m / M;
      while (j < n - 1 && cum[j + 1] < t) j++;
      const sl = cum[j + 1] - cum[j]; at[m] = j; fr[m] = sl ? (t - cum[j]) / sl : 0;
      seg[m] = id[j] !== id[(j + 1) % n] || j === n - 1 ? -1 : id[j];
      if (C) { const cb = P3[(j + 1) % n].c || P3[j].c || [200, 200, 220], ca = P3[j].c || cb; if (P3[j].off || P3[(j + 1) % n].off) gone[m] = 1; for (let q = 0; q < 3; q++) C[3 * m + q] = ca[q] + (cb[q] - ca[q]) * fr[m]; }
    }
    const jump = new Uint8Array(M);
    for (let m = 0; m < M; m++) { const a = seg[m], b = seg[(m + 1) % M]; if (a < 0 || b < 0 || a !== b || gone[m]) jump[m] = 1; }
    return { at, fr, jump, C, M, n };
  }
  function sample3(order, pl) {
    const P3 = order.flat(), { M, n } = pl, X = new Float64Array(M), Y = new Float64Array(M), Z = new Float64Array(M);
    for (let m = 0; m < M; m++) { const a = P3[pl.at[m]], b = P3[(pl.at[m] + 1) % n], f = pl.fr[m]; X[m] = a[0] + (b[0] - a[0]) * f; Y[m] = a[1] + (b[1] - a[1]) * f; Z[m] = a[2] + (b[2] - a[2]) * f; }
    return { X, Y, Z, jump: pl.jump, C: pl.C, M };
  }
  /**
   * Fourier series of a closed 3D curve. ks: frequencies from biggest to smallest (all poses of a motion share one order,
   * so circles do not swap places); a term { k, A, B, mag } is only made when somebody asks for it.
   */
  function fourier3(c, ks) {
    const M = c.M, H = M / 2, spec = [];
    for (const arr of [c.X, c.Y, c.Z]) { const re = Float64Array.from(arr), im = new Float64Array(M); fft(re, im); spec.push([re, im]); }
    const mag = new Float32Array(H + 1);
    for (let k = 1; k <= H; k++) { let q = 0; for (const [re, im] of spec) q += re[k] * re[k] + im[k] * im[k]; mag[k] = Math.sqrt(q) * (k === H ? 1 : 2) / M; }
    if (!ks) ks = bySize(mag);
    const made = [];
    return { M, len: H, spec, mag, ks, c0: spec.map(([re]) => re[0] / M),
      term(i) { let t = made[i]; if (!t) { const k = ks[i], f = (k === H ? 1 : 2) / M; t = made[i] = { k, A: spec.map(q => f * q[0][k]), B: spec.map(q => -f * q[1][k]), mag: mag[k] }; } return t; } };
  }
  const bySize = (mag) => { const ks = new Int32Array(mag.length - 1).map((_, i) => i + 1); return ks.sort((a, b) => mag[b] - mag[a]); };
  function rebuild3(g, n) {
    const fr = g.fr, M = fr.M; if (n >= fr.len) return [g.curve.X, g.curve.Y, g.curve.Z];
    const keep = new Uint8Array(M / 2 + 1); for (let i = 0; i < n; i++) keep[fr.ks[i]] = 1;
    return fr.spec.map(([re0, im0]) => {
      const re = new Float64Array(M), im = new Float64Array(M); re[0] = re0[0];
      for (let k = 1; k <= M / 2; k++) if (keep[k]) { re[k] = re0[k]; im[k] = im0[k]; if (k < M / 2) { re[M - k] = re0[M - k]; im[M - k] = im0[M - k]; } }
      fft(re, im, true); return Float32Array.from(re, v => v / M);
    });
  }
  /** Cut the ordered polylines into k runs of about the same length, preferably where a new limb starts. */
  function chunks(order, k) {
    const len = order.map(l => { let d = 1e-6; for (let i = 1; i < l.length; i++) d += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2]); return (l.len = d); });
    const tot = len.reduce((a, b) => a + b, 0), aim = tot / k, out = [[]]; let acc = 0;
    order.forEach((l, i) => {
      const cur = out[out.length - 1], left = k - out.length;
      if (cur.length && left > 0 && (acc > aim * .85 || (l.head && (acc > aim * .3 || order.length - i <= left)))) { out.push([]); acc = 0; }
      out[out.length - 1].push(l); acc += len[i];
    });
    return out.map(g => { g.len = g.reduce((a, l) => a + l.len, 0); return g; });
  }
  /**
   * Cover the whole surface with one wandering line: scatter points evenly over the triangles
   * (by area), then visit them nearest-first. Long hops are cut so they stay hidden.
   */
  function surfacePath(m, n) {
    const V = m.V, F = m.F, nt = F.length / 3, cum = new Float64Array(nt + 1);
    for (let t = 0; t < nt; t++) {
      const a = 3 * F[3 * t], b = 3 * F[3 * t + 1], c = 3 * F[3 * t + 2];
      const u = [V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]], v = [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]];
      cum[t + 1] = cum[t] + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    }
    if (!(cum[nt] > 0)) return [];
    let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const pts = new Float64Array(n * 3), anc = new Array(n);
    for (let i = 0; i < n; i++) {
      // stratified pick along the area so the points spread evenly
      const r = (i + rnd()) / n * cum[nt]; let lo = 0, hi = nt;
      while (hi - lo > 1) { const md = (lo + hi) >> 1; if (cum[md] <= r) lo = md; else hi = md; }
      let p = rnd(), q = rnd(); if (p + q > 1) { p = 1 - p; q = 1 - q; }
      const a = 3 * F[3 * lo], b = 3 * F[3 * lo + 1], c = 3 * F[3 * lo + 2];
      for (let k = 0; k < 3; k++) pts[3 * i + k] = V[a + k] + (V[b + k] - V[a + k]) * p + (V[c + k] - V[a + k]) * q;
      anc[i] = [a / 3, b / 3, c / 3, p, q, 3 * lo];
    }
    // nearest-neighbour walk on a coarse grid
    const G = Math.max(4, Math.round(Math.cbrt(n / 3))), cell = (x) => Math.max(0, Math.min(G - 1, Math.floor((x + 1.0001) / 2.0002 * G)));
    const bins = new Map(), key = (i, j, k) => (i * G + j) * G + k, ci = new Int32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = cell(pts[3 * i]), b = cell(pts[3 * i + 1]), c = cell(pts[3 * i + 2]); ci[3 * i] = a; ci[3 * i + 1] = b; ci[3 * i + 2] = c;
      const k = key(a, b, c); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i);
    }
    const used = new Uint8Array(n), out = []; let line = [], cur = 0, left = n;
    const typ = Math.sqrt(cum[nt] / n) * 3.5;
    while (left) {
      used[cur] = 1; left--;
      const P0 = [pts[3 * cur], pts[3 * cur + 1], pts[3 * cur + 2]]; P0.k = anc[cur]; line.push(P0);
      if (!left) break;
      let best = -1, bd = Infinity;
      for (let r = 0; r < G && best < 0; r++) {
        const a0 = ci[3 * cur], b0 = ci[3 * cur + 1], c0 = ci[3 * cur + 2];
        for (let a = Math.max(0, a0 - r); a <= Math.min(G - 1, a0 + r); a++) for (let b = Math.max(0, b0 - r); b <= Math.min(G - 1, b0 + r); b++) for (let c = Math.max(0, c0 - r); c <= Math.min(G - 1, c0 + r); c++) {
          if (Math.max(Math.abs(a - a0), Math.abs(b - b0), Math.abs(c - c0)) !== r) continue;
          const L = bins.get(key(a, b, c)); if (!L) continue;
          for (const j of L) if (!used[j]) { const d = (pts[3 * j] - P0[0]) ** 2 + (pts[3 * j + 1] - P0[1]) ** 2 + (pts[3 * j + 2] - P0[2]) ** 2; if (d < bd) { bd = d; best = j; } }
        }
        if (best >= 0 && r === 0) { /* look one ring further: a closer point may sit in the next cell */
          const a0 = ci[3 * cur], b0 = ci[3 * cur + 1], c0 = ci[3 * cur + 2];
          for (let a = Math.max(0, a0 - 1); a <= Math.min(G - 1, a0 + 1); a++) for (let b = Math.max(0, b0 - 1); b <= Math.min(G - 1, b0 + 1); b++) for (let c = Math.max(0, c0 - 1); c <= Math.min(G - 1, c0 + 1); c++) {
            const L = bins.get(key(a, b, c)); if (!L) continue;
            for (const j of L) if (!used[j]) { const d = (pts[3 * j] - P0[0]) ** 2 + (pts[3 * j + 1] - P0[1]) ** 2 + (pts[3 * j + 2] - P0[2]) ** 2; if (d < bd) { bd = d; best = j; } }
          }
        }
      }
      if (best < 0) break;
      if (Math.sqrt(bd) > typ && line.length > 1) { out.push(line); line = []; }
      else if (Math.sqrt(bd) > typ) line = [];
      cur = best;
    }
    if (line.length > 1) out.push(line);
    return out;
  }
  function build(m) {
    mesh = m;
    let method = P.method; if ((method === 'wrap' && !m.parts) || (method === 'level' && !m.contour)) method = 'y';
    let order = method === 'edge' ? sharpEdges(m) : method === 'surf' ? surfacePath(m, Math.max(300, Math.min(6000, P.slices * 60))) : method === 'wrap' ? wrapLines(m, P.slices) : method === 'level' ? contours(m, P.slices) : null;
    if (!order) {
      if (method === 'grid') { const k = Math.max(4, Math.round(P.slices * .5)); order = [0, 1, 2].flatMap(ax => slices(m, k, ax)); }
      else order = slices(m, P.slices, { x: 0, y: 1, z: 2 }[method] ?? 1);
    }
    if (!order.length) { toast(T('m3Err')); return; }
    if (m.col) for (const l of order) for (const q of l) if (q.k) { const c = colorAt(m, q.k); q.off = c === OFF; q.c = c === OFF ? null : c; }
    const parts = chunks(order, P.groups).filter(g => g.length), tot = parts.reduce((a, g) => a + g.len, 0);
    const Ms = parts.map(g => { let M = 64; while (M * 2 <= P.pts * 1.42 * g.len / tot && M * 2 <= P.pts) M *= 2; return M; });
    const plans = parts.map((g, gi) => plan3(g, Ms[gi]));
    groups = parts.map((g, gi) => makeGroup(sample3(g, plans[gi]), gi));
    tm = 0; done = false; loaded = true;
    mesh.view = null; viewKey = -1; glFor = null;
    anim.parts = parts; anim.plans = plans;
    startAnim();
  }
  const makeGroup = (curve, gi, ks = null) => ({ curve, fr: fourier3(curve, ks), rec: null, recN: -1, lp: null, gi, color: gi ? api.PAL[gi % api.PAL.length] : null });

  // ---------- motion: the lines are tied to the surface (anchors), so they move with the bones
  const FPS = 15;
  const motionTime = (f) => f / FPS;
  const anim = { parts: null, plans: null, ks: null, frames: [], t: 0, job: null, motion: null, vmd: null };
  const animOn = () => !!(mesh && mesh.model && anim.motion != null && anim.frames.length);
  function startAnim() {
    if (anim.job) { anim.job.cancel = true; anim.job = null; }
    anim.frames = []; anim.t = 0; anim.prog = 0; posed.clear();
    syncMotionUI();
    if (!mesh || !mesh.model || anim.motion == null) return;
    const my = anim.job = { cancel: false };
    bake(my).catch(e => { console.error(e); toast(T('m3Err')); });
  }
  /** Pose f of the motion as circle groups; only the last few are kept, the baked curves are small. */
  const posed = new Map();
  function poseAt(f) {
    let g = posed.get(f);
    if (!g) {
      g = anim.frames[f].map((c, gi) => makeGroup(c, gi, anim.ks[gi]));
      posed.set(f, g); if (posed.size > (S.basis === 'laplace' ? 90 : 5)) posed.delete(posed.keys().next().value);
    }
    return g;
  }
  async function bake(my) {
    const model = mesh.model, motion = anim.motion === 'vmd' ? anim.vmd : anim.motion;
    if (motion == null) return;
    const dur = Math.max(.5, Math.min(30, motionDur(model, motion))), nF = Math.max(2, Math.min(450, Math.round(dur * FPS)));
    // vertices the lines need (welded id -> original vertex)
    const need = new Set();
    for (const g of anim.parts) for (const l of g) for (const q of l) { const k = q.k; need.add(k[0]); need.add(k[1]); need.add(k[2]); }
    const wids = [...need], oids = wids.map(w => mesh.orig[w]);
    const raw = new Float32Array(mesh.src.length), W = new Float64Array(mesh.V.length), { c, s } = mesh.xf, fz = mesh.fz;
    const out = [], sums = anim.plans.map(pl => new Float32Array(pl.M / 2 + 1));
    const flat = anim.parts.map(g => g.flat()); let t0 = performance.now();
    for (let f = 0; f < nF; f++) {
      if (my.cancel) return;
      poseVerts(model, motion, motionTime(f), oids, raw);
      for (let i = 0; i < wids.length; i++) {
        const w = wids[i], o = oids[i];
        W[3 * w] = (raw[3 * o] - c[0]) * s; W[3 * w + 1] = (raw[3 * o + 1] - c[1]) * s; W[3 * w + 2] = (raw[3 * o + 2] * fz - c[2]) * s;
      }
      const at = (q, x) => { const k = q.k, a = W[3 * k[0] + x]; return a + (W[3 * k[1] + x] - a) * k[3] + (W[3 * k[2] + x] - a) * k[4]; };
      out.push(flat.map((P3, gi) => {
        const pl = anim.plans[gi], M = pl.M, o = [0, 1, 2].map(() => new Float32Array(M));
        for (let m = 0; m < M; m++) { const a = P3[pl.at[m]], b = P3[(pl.at[m] + 1) % pl.n], u = pl.fr[m]; for (let x = 0; x < 3; x++) { const p = at(a, x); o[x][m] = p + (at(b, x) - p) * u; } }
        const cv = { X: o[0], Y: o[1], Z: o[2], jump: pl.jump, C: pl.C, M };
        if (f % 4 === 0) { const mg = fourier3(cv, NOKS).mag, q = sums[gi]; for (let k = 1; k < q.length; k++) q[k] += mg[k]; }
        return cv;
      }));
      if (f === 2) { anim.ks = sums.map(bySize); posed.clear(); anim.frames = out; } // start playing early
      if (performance.now() - t0 > 14) { anim.prog = Math.round((f + 1) / nF * 100); await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); }
    }
    if (my.cancel) return;
    // final order: by average size over the whole motion
    anim.ks = sums.map(bySize); posed.clear();
    anim.frames = out; anim.job = null;
    if (!quiet) toast(T('m3Moving'), true);
  }
  const NOKS = new Int32Array(0); let quiet = false;
  function syncMotionUI() {
    const box = $('m3mot'), sel = $('s-3mot');
    const rig = !!(mesh && mesh.model);
    box.hidden = !rig || !!(mesh.model.motions && !mesh.model.motions.length);
    if (!rig) return;
    const opts = [['', T('motNone')], ...(mesh.model.motions || MOTIONS).map(k => [k, T('mot_' + k)])];
    if (anim.vmd) opts.push(['vmd', T('motVmd') + (anim.vmdName ? ': ' + anim.vmdName : '')]);
    (mesh.model.anims || []).forEach((a, i) => opts.push(['a' + i, a.name]));
    const cur = anim.motion == null ? '' : anim.motion === 'vmd' ? 'vmd' : typeof anim.motion === 'number' ? 'a' + anim.motion : anim.motion;
    sel.innerHTML = opts.map(([v, t]) => `<option value="${v}">${t.replace(/[<>&"]/g, '')}</option>`).join('');
    sel.value = cur;
    $('b-vmd').hidden = !(mesh.model.rig && mesh.model.rig.bones);
  }
  function setMotion(v) {
    anim.motion = v === '' ? null : v === 'vmd' ? 'vmd' : v[0] === 'a' && /^a\d+$/.test(v) ? +v.slice(1) : v;
    startAnim();
  }

  /** Built-in model: it brings its own best settings (kind of line, density, groups, view, motion). */
  let fetching = null;
  async function loadSample(name) {
    if (!SAMPLES[name]) name = FIRST;
    if (fetching) { fetching.abort(); fetching = null; }
    const q = SAMPLES[name], st = q.set, small = api.isMobile(), mark = (n) => document.querySelectorAll(PICS).forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.s === n)); b.classList.remove('busy'); });
    let model;
    if (q.make) model = q.make(small ? .75 : 1);
    else { // a character from the net: say so, show how far it is, keep the present model until it has arrived
      const me = fetching = new AbortController(), b = document.querySelector(`.pics [data-s="${name}"]`), at = Date.now(); let last = -1;
      mark(lastName); if (b) { b.classList.add('busy'); b.style.setProperty('--p', 0); }
      try {
        model = q.load ? await q.load(small) : await character(name, (p) => { if (fetching !== me) return; if (b) b.style.setProperty('--p', p.toFixed(3)); const n = Math.floor(p * 20) * 5; if (n !== last && Date.now() - at > 250) { last = n; toast(`${T('m3Fetch')} ${n}%`); } }, me.signal);
      } catch (e) { if (fetching === me) { fetching = null; mark(lastName); if (!me.signal.aborted) { console.warn(e); toast(T('m3FetchErr')); } } return; }
      if (fetching !== me) return; fetching = null;
    }
    lastName = name; anim.vmd = null; anim.motion = st.motion || null;
    P.method = st.method || 'wrap'; P.slices = small ? Math.min(90, st.slices || 40) : st.slices || 40; P.groups = st.groups || 12; P.pts = Math.min(st.pts || 4096, small ? (q.make ? 4096 : 8192) : 16384);
    yaw = st.yaw || 0; pitch = st.pitch ?? .15; zoom = (st.zoom || 1) * (q.flat ? Math.max(1, Math.min(1.2, api.W / api.H)) : 1); vy = vp = 0; home = { yaw, pitch, zoom }; setTog('b-3rot', 'rot', st.rot !== false); setShow(st.show || 'soft');
    syncUI(); $('s-3m').querySelector('[value=wrap]').hidden = !q.make; $('s-3m').querySelector('[value=level]').hidden = !model.contour; srcFile = weldIdx(model); quiet = true; api.lendN(st.n); build(srcFile); mark(name); if (q.credit) toast(T(q.credit));
  }
  function syncUI() {
    for (const v of ['wrap', 'level']) $('s-3m').querySelector(`[value=${v}]`).hidden = false; $('s-3m').value = P.method; $('s-3pts').value = P.pts;
    for (const [id, k] of [['r-3sl', 'slices'], ['r-3grp', 'groups']]) { const r = $(id); r.value = P[k]; $('o-' + id.slice(2)).value = r.value; api.fill(r); }
  }
  let srcFile = null;
  async function loadFiles(files) {
    if (files.length === 1 && /\.vmd$/i.test(files[0].name) && mesh && mesh.model && mesh.model.rig && mesh.model.rig.bones) return loadVMD(files[0]); // a motion for the model on the board
    if (fetching) { fetching.abort(); fetching = null; document.querySelectorAll('.pics .busy').forEach(b => b.classList.remove('busy')); }
    try {
      toast(T('m3Loading'));
      const { model, motion, motionName } = await readModel(files);
      if (model.col) await model.col.load();
      anim.vmd = null; anim.vmdName = '';
      if (model.pos) {
        if (model.pos.length < 9) throw new Error('empty');
        anim.motion = null; srcFile = weld(model.pos);
      } else {
        if (model.F.length < 3) throw new Error('empty');
        srcFile = weldIdx(model);
        if (motion) { anim.vmd = motion; anim.vmdName = (files.find(f => /\.vmd$/i.test(f.name)) || {}).name || motionName || ''; anim.motion = 'vmd'; }
        else if (model.anims && model.anims.length) anim.motion = 0;
        else anim.motion = model.rig ? 'idle' : null;
      }
      quiet = false; lastName = ''; document.querySelectorAll(PICS).forEach(b => b.setAttribute('aria-pressed', 'false'));
      if (P.method === 'wrap' || P.method === 'level') P.method = 'y';
      syncUI(); for (const v of ['wrap', 'level']) $('s-3m').querySelector(`[value=${v}]`).hidden = true;
      home = { yaw: model.rig ? 0 : .6, pitch: model.rig ? 0 : -.25, zoom: 1 }; ({ yaw, pitch, zoom } = home); build(srcFile);
      toast(model.rig ? T('m3Rigged') : T('m3Loaded'), true);
      api.closeSheet();
    } catch (e) {
      console.warn(e);
      const k = { draco: 'm3Draco', unsupported: 'm3Unsup', vmdonly: 'm3VmdOnly', zip: 'm3Zip', gltfbuf: 'm3Missing' }[e.message] || 'm3Err';
      toast(T(k));
    }
  }
  async function loadVMD(f) {
    try {
      if (!mesh || !mesh.model) return;
      anim.vmd = parseVMD(await f.arrayBuffer()); anim.vmdName = f.name; anim.motion = 'vmd';
      startAnim();
    } catch (e) { console.error(e); toast(T('m3VmdErr')); }
  }

  // ---------- UI
  $('b-mdl').onclick = () => $('f-mdl').click();
  $('f-mdl').onchange = (e) => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) loadFiles(fs); };
  $('b-vmd').onclick = () => $('f-vmd').click();
  $('f-vmd').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) loadVMD(f); };
  $('s-3mot').onchange = (e) => setMotion(e.target.value);
  $('m3s').innerHTML = Object.keys(SHOWN).map((k, i) => `<button type="button" data-s="${k}" aria-pressed="false"><i class="th" style="${api.thumb(8 + i)}"></i><span data-i="s3${k}"></span></button>`).join('');
  $('m3t').innerHTML = Object.keys(MAPS).map((k, i) => `<button type="button" data-s="${k}" aria-pressed="false"><i class="th" style="--x:${i % 4 / 3 * 100}%;--y:${(i >> 2) * 50}%"></i><span data-i="tm_${k}"></span></button>`).join('');
  document.querySelectorAll('#m3kind button').forEach(b => { b.onclick = () => { for (const o of document.querySelectorAll('#m3kind button')) { o.setAttribute('aria-pressed', String(o === b)); $('m3-' + o.dataset.v).hidden = o !== b; } }; });
  document.querySelectorAll(PICS).forEach(b => { b.onclick = () => { loadSample(b.dataset.s); if (api.isMobile()) api.closeSheet(); }; });
  $('s-3m').onchange = (e) => { P.method = e.target.value; if (srcFile) build(srcFile); else if (mesh) build(mesh); };
  $('s-3pts').onchange = (e) => { P.pts = +e.target.value; if (mesh) build(mesh); };
  const r = $('r-3sl'), o = $('o-3sl');
  const ur = () => { api.fill(r); o.value = r.value; };
  r.addEventListener('input', ur); r.addEventListener('change', () => { P.slices = +r.value; if (mesh && P.method !== 'edge') build(mesh); }); ur();
  const rg = $('r-3grp'), og = $('o-3grp');
  const ug = () => { api.fill(rg); og.value = rg.value; };
  rg.addEventListener('input', ug); rg.addEventListener('change', () => { P.groups = +rg.value; if (mesh) build(mesh); }); ug();
  const setTog = (id, k, v) => { P[k] = v; $(id).setAttribute('aria-pressed', String(v)); $(id).classList.toggle('on', v); };
  for (const [id, k] of [['b-3rot', 'rot'], ['b-3hide', 'hide']]) $(id).onclick = () => setTog(id, k, !P[k]);
  const setShow = (v) => { P.show = v; document.querySelectorAll('#m3show button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === v))); };
  document.querySelectorAll('#m3show button').forEach(b => { b.onclick = () => setShow(b.dataset.v); });
  let home = { yaw: 0, pitch: 0, zoom: 1 };
  api.cv.addEventListener('dblclick', () => { if (api.active('3d')) { ({ yaw, pitch, zoom } = home); vy = vp = 0; } });
  { const hook = () => { window.FouriTre.view3d = (y, p, r, z) => { if (y != null) yaw = y; if (p != null) pitch = p; if (r != null) P.rot = r; if (z != null) zoom = z; }; window.FouriTre.sample3d = (n) => loadSample(n); window.FouriTre.anim3d = () => ({ prog: anim.job ? anim.prog || 0 : 100, frames: anim.frames.length, groups: groups.length, set t(v) { anim.t = v; } }); }; window.FouriTre ? hook() : setTimeout(hook, 0); }

  // ---------- drawing
  function proj(W, H) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), D = 4.2, f = Math.min(W, H - 10) * .38 * zoom * D, cxp = W / 2, cyp = H / 2;
    const pr = (x, y, z) => {
      const x1 = cy * x + sy * z, z1 = -sy * x + cy * z, y2 = cp * y - sp * z1, z2 = sp * y + cp * z1, w = f / (D + z2);
      return [cxp + x1 * w, cyp - y2 * w, z2];
    };
    pr.view = { yaw, pitch, f, x: cxp, y: cyp, D };
    return pr;
  }
  let fa = 0, fb = 0, ft = 0, next = null; // pose now, pose after it, how far between them
  function draw(ctx, fdt, opts = {}) {
    const W = api.W, H = api.H;
    api.drawBg(ctx, W, H, opts);
    if (!groups.length) return;
    if (!drag && !pinch) { // a flick keeps turning and slows down; otherwise the slow turntable
      const e = Math.exp(-3.2 * fdt); yaw += vy * fdt; pitch = clampP(pitch + vp * fdt); vy *= e; vp *= e;
      if (P.rot && S.playing) yaw += (SAMPLES[lastName] && SAMPLES[lastName].spin || .35) * fdt * (1 - Math.min(1, Math.abs(vy) / 2));
    }
    const moving = animOn();
    if (moving) {
      if (S.playing) anim.t += fdt;
      const nF = anim.frames.length, x = anim.t * FPS, i = Math.floor(x) % nF;
      fa = i; fb = (i + 1) % nF; ft = x - Math.floor(x);
      if (anim.job && fb === 0) { fb = fa; ft = 0; } // still being computed: wait at the last pose
      groups = poseAt(fa); next = fb !== fa ? poseAt(fb) : null;
    } else { next = null; ft = 0; }
    if (S.playing) {
      if (api.revealing || moving) { done = false; tm = (tm + TAU * fdt / S.dur) % TAU; }
      else if (!done) { tm += TAU * fdt / S.dur; if (tm >= TAU) { tm = TAU; done = true; pause = 1; } }
      else if (S.fx.loop || S.fx.circles || S.fx.dots) { pause -= fdt; if (S.fx.loop && pause <= 0) { done = false; tm = 0; } }
    }
    if (S.basis === 'laplace') lapWork();
    const pr = proj(W, H), cs = groups.map((g, i) => curveOf(g, next && next[i])), view = drawGL(ctx, pr, W, H, moving, cs);
    if (!view) { if (P.show !== 'off') drawModel(ctx, pr, W, H, moving); cs.forEach(c => drawCurve(ctx, c, pr)); }
    // circles: only the biggest chains, so that they can be read; every group shows its moving dot
    const big = groups.length > 8 ? new Set(groups.map((g, i) => [g.fr.mag[g.fr.ks[0]], i]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1])) : null;
    cs.forEach((c, i) => drawChain(ctx, c, pr, !big || big.has(i)));
  }
  const clampP = (v) => Math.max(-1.45, Math.min(1.45, v));
  // ---------- the original model under the lines, posed like the lines when a motion plays.
  // WebGL draws every face with its texture; without WebGL the canvas version below draws the largest faces.
  let gl = null, glTried = false, glFor = null, glM = null;
  const lin = (v) => Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2);
  function glMesh() {
    const { c, s } = mesh.xf, fz = mesh.fz || 1, C = mesh.col, Fo = mesh.Fo;
    if (!Fo) return { P0: Float32Array.from(mesh.V), F: mesh.F, parts: [{ start: 0, count: mesh.F.length, img: -1 }] };
    // vertices in use, faces grouped by material
    const nt = Fo.length / 3, loc = new Int32Array(mesh.src.length / 3).fill(-1), ids = [], by = new Map();
    for (let t = 0; t < nt; t++) { const k = C && C.mat ? C.mat[Fo[3 * t]] : -1; if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
    const F = new Uint32Array(Fo.length), parts = []; let o = 0;
    for (const [k, ts] of by) {
      const M = C && C.mats && C.mats[k], start = o, img = M && M.img >= 0 && C.imgs[M.img] ? M.img : -1;
      for (const t of ts) for (let e = 0; e < 3; e++) { const v = Fo[3 * t + e]; if (loc[v] < 0) { loc[v] = ids.length; ids.push(v); } F[o++] = loc[v]; }
      parts.push({ start, count: o - start, img, col: !M ? null : C.linear ? M.f.map(lin) : img >= 0 ? [1, 1, 1] : M.f.map(v => Math.min(1, v)), sc: M && M.sc, off: M && M.off });
    }
    const P0 = new Float32Array(ids.length * 3), uv = new Float32Array(ids.length * 2);
    ids.forEach((v, j) => { P0[3 * j] = (mesh.src[3 * v] - c[0]) * s; P0[3 * j + 1] = (mesh.src[3 * v + 1] - c[1]) * s; P0[3 * j + 2] = (mesh.src[3 * v + 2] * fz - c[2]) * s; if (C && C.uv) { uv[2 * j] = C.uv[2 * v]; uv[2 * j + 1] = C.uv[2 * v + 1]; } });
    let vc = null; if (C && C.vc) { vc = new Float32Array(ids.length * 3); ids.forEach((v, j) => { for (let x = 0; x < 3; x++) vc[3 * j + x] = C.vc[3 * v + x]; }); }
    return { P0, F, uv, vc, parts, imgs: C ? Object.assign([], C.imgs) : [], ids };
  }
  let lbuf = null;
  /** Lines of all groups as one buffer for the graphics card: x y z + rgba per point, alpha 0 = no segment to the next point. */
  function packLines(cs) {
    const n = cs.reduce((a, c) => a + c.M + 1, 0), bytes = (n + 1) * 16;
    if (!lbuf || lbuf.byteLength < bytes) lbuf = new ArrayBuffer(bytes * 1.25 >> 4 << 4);
    const f = new Float32Array(lbuf), b = new Uint8Array(lbuf), dk = P.show === 'full' ? .62 : 1, ink = P.show === 'full' && mesh.col && !mesh.col.vc ? 185 : 255; let o = 0; // on the coloured model the lines are drawn darker, like ink
    for (const { g, rec, M, CC, col, kEnd } of cs) {
      const [X, Y, Z] = rec, jump = g.curve.jump, q = CC ? null : api.rgb(col), rain = S.fx.rain;
      for (let m = 0; m <= M; m++, o++) {
        const i = m === M ? 0 : m; f[4 * o] = X[i]; f[4 * o + 1] = Y[i]; f[4 * o + 2] = Z[i];
        const k = 16 * o + 12;
        if (rain) { const c = RB[Math.floor((m / M + g.gi * .13) * 64) & 63]; b[k] = c[0]; b[k + 1] = c[1]; b[k + 2] = c[2]; }
        else if (CC) { b[k] = CC[3 * i] * dk; b[k + 1] = CC[3 * i + 1] * dk; b[k + 2] = CC[3 * i + 2] * dk; }
        else { b[k] = q[0]; b[k + 1] = q[1]; b[k + 2] = q[2]; }
        b[k + 3] = m >= kEnd || m === M || jump[i] ? 0 : q ? Math.round(255 * q[3]) : ink;
      }
    }
    return { data: lbuf, n: o };
  }
  const RB = Array.from({ length: 64 }, (_, i) => { const f = (n) => { const k = (n + i / 64 * 12) % 12; return Math.round(255 * (.64 - .32 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; });
  /** How closely the circles in use follow the surface: with few circles nothing may hide, the rough shape cuts through the model. */
  function closeness(cs) {
    let e = 0; for (const { g, n } of cs) { const fr = g.fr; let q = 0; for (let i = n; i < fr.len; i++) q += fr.mag[fr.ks[i]] ** 2; e += Math.sqrt(q / 2) / cs.length; }
    return Math.max(0, Math.min(1, (.05 - e) / .035));
  }
  function drawGL(ctx, pr, W, H, moving, cs) {
    if (!glTried) { glTried = true; try { gl = createGL(); } catch (e) { gl = null; } }
    if (!gl || gl.lost) return false;
    if (glFor !== mesh) {
      try { glM = glMesh(); gl.setMesh(glM); } catch (e) { console.warn(e); gl = null; return false; }
      glM.raw = mesh.model ? new Float32Array(mesh.src.length) : null; glM.Pt = new Float32Array(glM.P0.length); glFor = mesh;
    }
    const compute = (key) => {
      if (key === 'rest' || !glM.ids) return glM.P0;
      const { c, s } = mesh.xf, fz = mesh.fz, raw = glM.raw, Pt = glM.Pt;
      poseVerts(mesh.model, anim.motion === 'vmd' ? anim.vmd : anim.motion, motionTime(+key.split(':')[1]), glM.ids, raw);
      glM.ids.forEach((v, j) => { Pt[3 * j] = (raw[3 * v] - c[0]) * s; Pt[3 * j + 1] = (raw[3 * v + 1] - c[1]) * s; Pt[3 * j + 2] = (raw[3 * v + 2] * fz - c[2]) * s; });
      return Pt;
    };
    const mk = (f) => (moving ? `${anim.motion}:${f}:${anim.vmdName || ''}` : 'rest'), q = api.rgb(S.col.ci), show = P.show !== 'off';
    const hide = P.hide ? closeness(cs) : 0, L = packLines(cs);
    const im = gl.draw(ctx.canvas.width, ctx.canvas.height, W, H, pr.view,
      show || hide > 0 ? { a: mk(fa), b: mk(moving ? fb : 0), t: moving ? ft : 0, compute, plain: [0, 1, 2].map(i => (q[i] * .35 + 235 * .65) / 255), alpha: P.show === 'full' ? .96 : show ? .42 : 0 } : null,
      { data: L.data, n: L.n, lw: Math.max(1, S.lw * (groups.length > 8 ? .75 : .85)), back: 1 - .93 * hide, glow: S.fx.glow });
    if (!im) return false;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(im, 0, 0); ctx.restore();
    return true;
  }
  const VIEW_MAX = 5000, SHADES = 8;
  let viewKey = -1, viewCv = null;
  function modelView() {
    if (mesh.view) return mesh.view;
    const V = mesh.V, F = mesh.F, nf = F.length / 3;
    let ids = Array.from({ length: nf }, (_, i) => i);
    if (nf > VIEW_MAX) { // keep the largest faces: the silhouette stays whole, only tiny details drop out
      const area = new Float64Array(nf);
      for (let i = 0; i < nf; i++) {
        const a = 3 * F[3 * i], b = 3 * F[3 * i + 1], c = 3 * F[3 * i + 2];
        const u = [V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]], v = [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]];
        area[i] = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
      }
      ids.sort((x, y) => area[y] - area[x]); ids = ids.slice(0, VIEW_MAX);
    }
    const n = ids.length, tri = new Uint32Array(3 * n), col = new Uint8Array(3 * n), vmap = new Map(), wids = [];
    const loc = (w) => { let j = vmap.get(w); if (j === undefined) { j = wids.length; vmap.set(w, j); wids.push(w); } return j; };
    for (let t = 0; t < n; t++) {
      const i = ids[t];
      for (let k = 0; k < 3; k++) tri[3 * t + k] = loc(F[3 * i + k]);
      const c = mesh.col && colorAt(mesh, [F[3 * i], F[3 * i + 1], F[3 * i + 2], 1 / 3, 1 / 3]);
      const rgb = c ? hexRgb(c) : [150, 165, 210];
      col[3 * t] = rgb[0]; col[3 * t + 1] = rgb[1]; col[3 * t + 2] = rgb[2];
    }
    const P0 = new Float64Array(3 * wids.length);
    wids.forEach((w, j) => { P0[3 * j] = V[3 * w]; P0[3 * j + 1] = V[3 * w + 1]; P0[3 * j + 2] = V[3 * w + 2]; });
    return (mesh.view = { tri, col, wids, oids: mesh.orig ? wids.map(w => mesh.orig[w]) : null, P0, Pt: new Float64Array(P0.length), raw: null, css: new Array(n * SHADES) });
  }
  function hexRgb(c) {
    if (Array.isArray(c)) return c;
    const m = /^#?([0-9a-f]{6})/i.exec(String(c)); if (m) { const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
    const r = /(\d+)\D+(\d+)\D+(\d+)/.exec(String(c)); return r ? [+r[1], +r[2], +r[3]] : [150, 165, 210];
  }
  /** vertex positions of the view at the current motion frame (same time base as the baked lines) */
  function viewPose(v, moving) {
    if (!moving || !mesh.model || !v.oids) return v.P0;
    const f = fa;
    if (f === viewKey) return v.Pt;
    viewKey = f;
    const model = mesh.model, motion = anim.motion === 'vmd' ? anim.vmd : anim.motion, { c, s } = mesh.xf, fz = mesh.fz;
    if (!v.raw) v.raw = new Float32Array(model.V.length);
    poseVerts(model, motion, motionTime(f), v.oids, v.raw);
    for (let j = 0; j < v.oids.length; j++) {
      const o = v.oids[j];
      v.Pt[3 * j] = (v.raw[3 * o] - c[0]) * s; v.Pt[3 * j + 1] = (v.raw[3 * o + 1] - c[1]) * s; v.Pt[3 * j + 2] = (v.raw[3 * o + 2] * fz - c[2]) * s;
    }
    return v.Pt;
  }
  // flat-shade levels share one colour string, so neighbouring faces of one material fill as a single path
  const shadeCss = (col, t, sh) => { const k = .4 + .6 * sh / (SHADES - 1); return `rgb(${col[3 * t] * k | 0},${col[3 * t + 1] * k | 0},${col[3 * t + 2] * k | 0})`; };
  function drawModel(ctx, pr, W, H, moving) {
    const v = modelView(), Pp = viewPose(v, moving), nv = Pp.length / 3, n = v.tri.length / 3;
    const X = new Float32Array(nv), Y = new Float32Array(nv), Z = new Float32Array(nv);
    for (let j = 0; j < nv; j++) { const q = pr(Pp[3 * j], Pp[3 * j + 1], Pp[3 * j + 2]); X[j] = q[0]; Y[j] = q[1]; Z[j] = q[2]; }
    // far to near (painter's order), flat shading from the face normal
    const order = new Uint32Array(n), depth = new Float32Array(n);
    for (let t = 0; t < n; t++) { order[t] = t; depth[t] = Z[v.tri[3 * t]] + Z[v.tri[3 * t + 1]] + Z[v.tri[3 * t + 2]]; }
    order.sort((a, b) => depth[b] - depth[a]);
    let cur = null;
    if (!viewCv || viewCv.width !== ctx.canvas.width || viewCv.height !== ctx.canvas.height) { viewCv = document.createElement('canvas'); viewCv.width = ctx.canvas.width; viewCv.height = ctx.canvas.height; }
    const g = viewCv.getContext('2d'), tf = ctx.getTransform();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, viewCv.width, viewCv.height); g.setTransform(tf);
    for (let k = 0; k < n; k++) {
      const t = order[k], a = v.tri[3 * t], b = v.tri[3 * t + 1], c = v.tri[3 * t + 2];
      const ux = X[b] - X[a], uy = Y[b] - Y[a], uz = Z[b] - Z[a], wx = X[c] - X[a], wy = Y[c] - Y[a], wz = Z[c] - Z[a];
      // screen-space normal: light from the viewer and a little from above
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, L = Math.hypot(nx, ny, nz) || 1;
      const sh = Math.min(SHADES - 1, Math.round((SHADES - 1) * Math.min(1, Math.abs(nz / L) * .85 + Math.max(0, -ny / L) * .3)));
      const st = v.css[t * SHADES + sh] || (v.css[t * SHADES + sh] = shadeCss(v.col, t, sh));
      if (st !== cur) { if (cur) g.fill(); g.fillStyle = cur = st; g.beginPath(); }
      // one winding for every triangle: overlapping faces in a shared path must not cancel out (nonzero rule)
      if (nz >= 0) { g.moveTo(X[a], Y[a]); g.lineTo(X[b], Y[b]); g.lineTo(X[c], Y[c]); } else { g.moveTo(X[a], Y[a]); g.lineTo(X[c], Y[c]); g.lineTo(X[b], Y[b]); }
      g.closePath();
    }
    if (cur) g.fill();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = P.show === 'full' ? .9 : .42; ctx.drawImage(viewCv, 0, 0); ctx.restore();
  }
  // ---------- Laplace: damped ellipses e^{σu}(A cos 2πku + B sin 2πku), fitted a few groups per frame
  const lapK = () => Math.min(S.N, api.LAPMAX);
  const useLap = (g) => S.basis === 'laplace' && g.lp && g.lp.K === lapK();
  let lapLeft = 0;
  function fitLap(g) {
    const K = lapK(), c = g.curve, M = c.M, N = Math.min(256, M), st = M / N;
    const X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N);
    for (let i = 0; i < N; i++) { X[i] = c.X[i * st]; Y[i] = c.Y[i * st]; Z[i] = c.Z[i * st]; }
    const ks = Array.from(g.fr.ks.slice(0, K)).filter(k => k < N / 2);
    g.lp = { K, fit: laplaceFit3(X, Y, Z, ks, 6), recK: -1, rec: null };
  }
  function lapWork() {
    const t0 = performance.now(), K = lapK(); lapLeft = 0;
    for (const g of groups) {
      if (g.lp && g.lp.K === K) continue;
      if (performance.now() - t0 > 14) { lapLeft++; continue; }
      fitLap(g);
    }
  }
  function lapRec(g, n) {
    const L = g.lp, M = g.fr.M, k = Math.min(n, L.fit.terms.length);
    if (L.recK === k) return L.rec;
    const out = [new Float32Array(M), new Float32Array(M), new Float32Array(M)], T3 = L.fit.terms, c0 = L.fit.c0;
    for (let m = 0; m < M; m++) {
      const u = m / M; let x = c0[0], y = c0[1], z = c0[2];
      for (let i = 0; i < k; i++) {
        const q = T3[i], e = Math.exp(q.sg * u), a = TAU * q.k * u, co = Math.cos(a) * e, si = Math.sin(a) * e;
        x += q.A[0] * co + q.B[0] * si; y += q.A[1] * co + q.B[1] * si; z += q.A[2] * co + q.B[2] * si;
      }
      out[0][m] = x; out[1][m] = y; out[2][m] = z;
    }
    L.rec = out; L.recK = k;
    return out;
  }
  const lerpBuf = [];
  function recAt(g, n, lap) { if (lap) return lapRec(g, n); if (g.recN !== n) { g.rec = rebuild3(g, n); g.recN = n; } return g.rec; }
  /** The curve of one group right now: blended between two poses, with its colours. */
  function curveOf(g, g2) {
    const fr = g.fr, curve = g.curve, M = fr.M, lap = useLap(g);
    if (g2 && (g2.fr.M !== M || useLap(g2) !== lap)) g2 = null;
    const n = lap ? Math.min(api.effN(), g.lp.fit.terms.length) : Math.min(api.effN(), fr.len);
    let rec = recAt(g, n, lap);
    if (g2 && ft > 0) {
      const a = rec, b = recAt(g2, n, lap); rec = lerpBuf[g.gi]; if (!rec || rec[0].length !== M) rec = lerpBuf[g.gi] = [0, 1, 2].map(() => new Float32Array(M));
      for (let k = 0; k < 3; k++) { const p = a[k], q = b[k], o = rec[k]; for (let m = 0; m < M; m++) o[m] = p[m] + (q[m] - p[m]) * ft; }
    }
    // line colour: the model's own colours ('src'), one colour ('mono') or one colour per circle group ('multi')
    const mode = S.lineCol, col = mode === 'mono' ? S.col.tr : mode === 'multi' ? api.PAL[g.gi % api.PAL.length] : g.color || S.col.tr;
    return { g, g2, rec, n, M, lap, mode, col, CC: mode === 'src' && curve.C ? curve.C : null, kEnd: done || api.revealing || animOn() ? M : Math.floor(tm / TAU * M) };
  }
  /** Canvas version of the lines, for browsers without WebGL. */
  function drawCurve(ctx, { g, rec, M, mode, col, CC, kEnd }, pr) {
    const curve = g.curve, B = CC && !S.fx.rain ? 4 : 8, Q = new Float32Array((kEnd + 1) * 3), bins = new Map();
    for (let m = 0; m <= kEnd; m++) { const q = pr(rec[0][m % M], rec[1][m % M], rec[2][m % M]); Q[3 * m] = q[0]; Q[3 * m + 1] = q[1]; Q[3 * m + 2] = q[2]; }
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, S.lw * .85);
    if (S.fx.glow) { ctx.shadowBlur = 10; ctx.shadowColor = col; }
    for (let m = 0; m < kEnd; m++) {
      if (curve.jump[m]) continue;
      const z = (Q[3 * m + 2] + Q[3 * m + 5]) / 2, b = Math.max(0, Math.min(B - 1, Math.floor((z + 1.2) / 2.4 * B)));
      const kk = (CC && !S.fx.rain ? ((CC[3 * m] >> 4) << 8) | ((CC[3 * m + 1] >> 4) << 4) | (CC[3 * m + 2] >> 4) : 0) * 8 + b;
      let pth = bins.get(kk); if (!pth) bins.set(kk, pth = new Path2D());
      pth.moveTo(Q[3 * m], Q[3 * m + 1]); pth.lineTo(Q[3 * m + 3], Q[3 * m + 4]);
    }
    for (const [kk, pth] of [...bins.entries()].sort((x, y) => (y[0] & 7) - (x[0] & 7))) {
      const key = kk >> 3, b = kk & 7, a = 1 - b / B * .65;
      ctx.strokeStyle = S.fx.rain ? `hsla(${b * 40 + 20},85%,62%,${a})` : CC ? `rgba(${(key >> 8) * 16 + 8},${((key >> 4) & 15) * 16 + 8},${(key & 15) * 16 + 8},${a})` : api.rgba(col, a);
      ctx.stroke(pth);
    }
    ctx.shadowBlur = 0;
  }
  /** Ellipse chain: the biggest few drawn boldly, some more folded into one thin line that ends at the pen. full = false: just the pen. */
  function drawChain(ctx, { g, g2, rec, n, M, lap, mode, col, CC }, pr, full) {
    if (!((!done || api.hi >= 0) && (S.fx.circles || S.fx.dots))) return;
    const x = tm / TAU * M, m0 = Math.floor(x) % M, m1 = (m0 + 1) % M, xf = x - Math.floor(x), tp = pr(...rec.map(a => a[m0] + (a[m1] - a[m0]) * xf));
    // circles: the set circle colour ('mono'), else the colour of what this group is drawing right now
    let cc = api.rgb(S.col.ci); const ca = cc[3] * (mode === 'mono' ? 1 : .85);
    if (CC) cc = [CC[3 * m0], CC[3 * m0 + 1], CC[3 * m0 + 2], cc[3]];
    else if (mode !== 'mono') { const q = api.rgb(col); cc = [q[0], q[1], q[2], cc[3]]; }
    const arm = api.lighten(cc, mode === 'mono' ? .4 : .2);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (full) {
      const fr = g.fr, term = (q, i) => (lap ? q.lp.fit.terms[i] : q.fr.term(i)), u = tm / TAU, mix = g2 && ft > 0;
      const K = Math.max(1, Math.min(n, Math.round(S.cshow * (groups.length > 8 ? .6 : groups.length > 4 ? .7 : 1)))), nT = Math.min(n, K + 40);
      let c = (lap ? g.lp.fit.c0 : fr.c0).slice(), hot = null;
      if (mix) { const c1 = lap ? g2.lp.fit.c0 : g2.fr.c0; c = c.map((v, a) => v + (c1[a] - v) * ft); }
      const tail = K < n ? new Path2D() : null, NB = api.NB;
      const cp = [], ap = [], dp = []; for (let q = 0; q < NB; q++) { cp.push(new Path2D()); ap.push(new Path2D()); dp.push(new Path2D()); }
      for (let i = 0; i < Math.max(nT, Math.min(n, api.hi + 1)); i++) {
        let tr = term(g, i);
        if (mix) { const q = term(g2, i); if (q && q.k === tr.k) tr = { k: tr.k, sg: tr.sg, mag: tr.mag, A: tr.A.map((v, a) => v + (q.A[a] - v) * ft), B: tr.B.map((v, a) => v + (q.B[a] - v) * ft) }; }
        const e = lap ? Math.exp(tr.sg * u) : 1, co = Math.cos(tr.k * tm), si = Math.sin(tr.k * tm);
        const nx = [0, 1, 2].map(a => c[a] + (tr.A[a] * co + tr.B[a] * si) * e);
        const p0 = pr(c[0], c[1], c[2]), p1 = pr(nx[0], nx[1], nx[2]);
        if (i === api.hi) hot = [c, nx, tr, e];
        if (i < K) {
          const bb = api.bOf(i, K);
          if (S.fx.circles) { ap[bb].moveTo(p0[0], p0[1]); ap[bb].lineTo(p1[0], p1[1]); }
          if (S.fx.dots) { dp[bb].moveTo(p0[0] + 2, p0[1]); dp[bb].arc(p0[0], p0[1], api.bStyle(bb, K).dr, 0, TAU); }
          if (S.fx.circles && tr.mag * e > .004) {
            for (let s = 0; s <= 32; s++) {
              const th = s / 32 * TAU, ct = Math.cos(th) * e, st2 = Math.sin(th) * e;
              const q = pr(c[0] + tr.A[0] * ct + tr.B[0] * st2, c[1] + tr.A[1] * ct + tr.B[1] * st2, c[2] + tr.A[2] * ct + tr.B[2] * st2);
              if (s) cp[bb].lineTo(q[0], q[1]); else cp[bb].moveTo(q[0], q[1]);
            }
          }
        } else if (tail && i < nT) { if (i === K) tail.moveTo(p0[0], p0[1]); tail.lineTo(p1[0], p1[1]); }
        c = nx;
      }
      if (tail) tail.lineTo(tp[0], tp[1]);
      for (let q = 0; q < NB; q++) { const st = api.bStyle(q, K); ctx.lineWidth = st.cw; ctx.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${st.ca * ca})`; ctx.stroke(cp[q]); }
      if (tail && S.fx.circles) { ctx.lineWidth = .9; ctx.strokeStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.4 * ca})`; ctx.stroke(tail); }
      for (let q = 0; q < NB; q++) {
        const st = api.bStyle(q, K), cs = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},`;
        ctx.lineWidth = st.aw; ctx.strokeStyle = cs + st.aa * ca + ')'; ctx.stroke(ap[q]); ctx.fillStyle = cs + .9 * ca + ')'; ctx.fill(dp[q]);
      }
      if (hot) { // the circle being pointed at in the strip
        const [c0, c2, tr, e] = hot; ctx.beginPath();
        for (let s = 0; s <= 48; s++) { const th = s / 48 * TAU, ct = Math.cos(th) * e, st = Math.sin(th) * e, q = pr(...[0, 1, 2].map(a => c0[a] + tr.A[a] * ct + tr.B[a] * st)); if (s) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.fillStyle = api.rgba(S.col.tr, .13); ctx.fill(); ctx.strokeStyle = S.col.tr; ctx.lineWidth = 3; ctx.stroke();
        const a = pr(...c0), b = pr(...c2); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineWidth = 4.5; ctx.stroke();
      }
    }
    if (S.fx.dots) {
      const quiet = !full && groups.length > 16; // many pens at once: only the drawn chains get the bright one
      if (quiet) { ctx.beginPath(); ctx.arc(tp[0], tp[1], 1.8, 0, TAU); ctx.fillStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.8 * ca})`; ctx.fill(); ctx.restore(); return; }
      ctx.beginPath(); ctx.arc(tp[0], tp[1], full ? 8 : 5, 0, TAU); ctx.fillStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.16 * ca})`; ctx.fill();
      ctx.beginPath(); ctx.arc(tp[0], tp[1], full ? 3.6 : 2.2, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    }
    ctx.restore();
  }

  // ---------- export: the drawn curve as vector art (SVG, current view) or as 3D lines (OBJ)
  function recOfGroup(g) { const lap = useLap(g); return recAt(g, lap ? Math.min(api.effN(), g.lp.fit.terms.length) : Math.min(api.effN(), g.fr.len), lap); }
  /** Depth picture of the model in this view (on the processor), to leave out hidden lines in vector files. */
  function depthMap(pr, W, H) {
    const w = Math.ceil(W), h = Math.ceil(H), D = new Float32Array(w * h).fill(1e9), F = mesh.F, V = mesh.V, n = V.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    let P3 = V;
    if (animOn()) {
      const ids = Array.from(mesh.orig), raw = new Float32Array(mesh.src.length), { c, s } = mesh.xf; poseVerts(mesh.model, anim.motion === 'vmd' ? anim.vmd : anim.motion, motionTime(fa), ids, raw);
      P3 = new Float32Array(3 * n); ids.forEach((o, j) => { P3[3 * j] = (raw[3 * o] - c[0]) * s; P3[3 * j + 1] = (raw[3 * o + 1] - c[1]) * s; P3[3 * j + 2] = (raw[3 * o + 2] * mesh.fz - c[2]) * s; });
    }
    for (let i = 0; i < n; i++) { const q = pr(P3[3 * i], P3[3 * i + 1], P3[3 * i + 2]); X[i] = q[0]; Y[i] = q[1]; Z[i] = q[2]; }
    for (let t = 0; t < F.length; t += 3) {
      const a = F[t], b = F[t + 1], c = F[t + 2], ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (Math.abs(ar) < 1e-6) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]))), x1 = Math.min(w - 1, Math.floor(Math.max(X[a], X[b], X[c]))), y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]))), y1 = Math.min(h - 1, Math.floor(Math.max(Y[a], Y[b], Y[c])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((X[b] - x) * (Y[c] - y) - (X[c] - x) * (Y[b] - y)) / ar, v = ((X[c] - x) * (Y[a] - y) - (X[a] - x) * (Y[c] - y)) / ar, k = 1 - u - v;
        if (u < 0 || v < 0 || k < 0) continue;
        const z = u * Z[a] + v * Z[b] + k * Z[c]; if (z < D[y * w + x]) D[y * w + x] = z;
      }
    }
    return (q) => { const x = Math.round(q[0]), y = Math.round(q[1]); return x >= 0 && y >= 0 && x < w && y < h && q[2] > D[y * w + x] + .045; };
  }
  function exportSvg() {
    if (!groups.length) return null;
    const W = api.W, H = api.H, pr = proj(W, H), f = x => Math.round(x * 10) / 10, out = [];
    const behind = P.hide && closeness(groups.map(g => ({ g, n: Math.min(api.effN(), g.fr.len) }))) > .5 ? depthMap(pr, W, H) : () => false;
    for (const g of groups) {
      const rec = recOfGroup(g), M = g.fr.M, curve = g.curve, bins = new Map();
      const mode = S.lineCol, CC = mode === 'src' && curve.C && !S.fx.rain ? curve.C : null, base = mode === 'mono' ? S.col.tr : mode === 'multi' ? api.PAL[g.gi % api.PAL.length] : g.color || S.col.tr;
      let prev = pr(rec[0][0], rec[1][0], rec[2][0]);
      for (let m = 0; m < M; m++) {
        const q = pr(rec[0][(m + 1) % M], rec[1][(m + 1) % M], rec[2][(m + 1) % M]);
        if (!curve.jump[m] && !behind([(prev[0] + q[0]) / 2, (prev[1] + q[1]) / 2, (prev[2] + q[2]) / 2])) {
          const key = CC ? `rgb(${(CC[3 * m] >> 4) * 16 + 8},${(CC[3 * m + 1] >> 4) * 16 + 8},${(CC[3 * m + 2] >> 4) * 16 + 8})` : base;
          let d = bins.get(key); if (!d) bins.set(key, d = []);
          d.push(`M${f(prev[0])} ${f(prev[1])}L${f(q[0])} ${f(q[1])}`);
        }
        prev = q;
      }
      for (const [c, d] of bins) out.push(`<path d="${d.join('')}" stroke="${c}"/>`);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W)}" height="${Math.round(H)}" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}"><rect width="100%" height="100%" fill="${S.col.bg}"/><g fill="none" stroke-width="${Math.max(1, S.lw * .85)}" stroke-linecap="round">${out.join('')}</g>${credit() ? `<text x="10" y="${Math.round(H) - 10}" font-family="sans-serif" font-size="${Math.min(16, (W - 20) / 38).toFixed(1)}" fill="${S.col.tr}">${credit()}</text>` : ''}</svg>`;
  }
  /** source line of the sample on the board, if its licence asks for one */
  const credit = () => { const q = SAMPLES[lastName]; return q && q.credit === 'm3city' ? T('m3city') : ''; };
  function exportObj() {
    if (!groups.length) return null;
    const L = ['# FouriTre: curve drawn by 3D Fourier series (polylines)'];
    if (credit()) L.push('# ' + credit() + ' https://www.mlit.go.jp/plateau/');
    let base = 0;
    groups.forEach((g, gi) => {
      const rec = recOfGroup(g), M = g.fr.M, jump = g.curve.jump, v = [], ls = [];
      for (let m = 0; m < M; m++) v.push(`v ${rec[0][m].toFixed(5)} ${rec[1][m].toFixed(5)} ${rec[2][m].toFixed(5)}`);
      L.push(`o group${gi + 1}`, ...v);
      let run = [];
      for (let m = 0; m < M; m++) {
        run.push(base + m + 1);
        if (jump[m] || m === M - 1) { if (run.length > 1) ls.push('l ' + run.join(' ')); run = []; }
      }
      L.push(...ls); base += M;
    });
    return L.join('\n') + '\n';
  }

  /** the biggest chain, for the strip of circles under the board */
  function chain() {
    if (!groups.length) return null;
    const top = (g) => g.fr.mag[g.fr.ks[0]];
    let g = groups[0]; for (const q of groups) if (top(q) > top(g)) g = q;
    if (useLap(g)) { const t3 = g.lp.fit.terms; return { n: t3.length, amp: i => t3[i].mag, ang: i => t3[i].k * tm, k: i => t3[i].k }; }
    const { ks, mag, len } = g.fr;
    return { n: len, amp: i => mag[ks[i]], ang: i => ks[i] * tm, k: i => ks[i] };
  }
  /** the biggest four chains as sound (x left, y right) */
  function voices() {
    const n = api.effN(), gs = groups.slice().sort((a, b) => b.fr.mag[b.fr.ks[0]] - a.fr.mag[a.fr.ks[0]]).slice(0, 4);
    return { sig: `${n}|${groups.length}|${animOn() ? Math.floor(anim.t * 8) : 0}|${lastName}`, list: gs.map(g => ({ n: Math.min(n, g.fr.len), term: (i) => { const t = g.fr.term(i); return [t.k, t.A[0], t.B[0], t.A[1], t.B[1]]; } })) };
  }
  // ---------- pointer: orbit and pinch
  return {
    draw, exportSvg, exportObj, chain, voices, credit, relang: syncMotionUI,
    activate() { api.heroVisible(false); api.cv.style.cursor = 'grab'; if (!loaded) loadSample(FIRST); },
    deactivate() { ptrs.clear(); drag = pinch = null; },
    setN() { for (const g of groups) g.recN = -1; },
    restart() { tm = 0; done = false; anim.t = 0; },
    canReveal() { return !!groups.length; },
    revealStart() { tm = 0; done = false; },
    revealEnd() { done = true; pause = 1; },
    seconds() { return animOn() ? Math.min(30, Math.max(S.dur, anim.frames.length / FPS)) : S.dur + 1.5; },
    down(e, p) {
      api.cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, p);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom }; drag = null; }
      else drag = { x: p.x, y: p.y, t: performance.now() };
      vy = vp = 0;
      api.cv.style.cursor = 'grabbing';
    },
    move(e, p) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, p);
      if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; zoom = Math.max(.3, Math.min(4, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); return; }
      if (drag) {
        const dx = (drag.x - p.x) * .01, dy = (drag.y - p.y) * .01, now = performance.now(), dt = Math.max(8, now - drag.t) / 1000;
        yaw += dx; pitch = clampP(pitch + dy); vy = vy * .6 + dx / dt * .4; vp = vp * .6 + dy / dt * .4; drag = { x: p.x, y: p.y, t: now };
      }
    },
    up(e) { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { if (drag && performance.now() - drag.t > 80) vy = vp = 0; drag = null; api.cv.style.cursor = 'grab'; } },
    wheel(e) { zoom = Math.max(.3, Math.min(4, zoom * Math.exp(-e.deltaY * .0012))); },
    status() {
      if (!groups.length) return '';
      const lap = S.basis === 'laplace', n = lap ? Math.min(api.effN(), lapK()) : Math.min(api.effN(), Math.max(...groups.map(g => g.fr.len)));
      const bk = anim.job ? ' · ' + T('m3Baking', { p: anim.prog || 0 }) : '';
      return `${mesh ? mesh.F.length / 3 : 0} ${T('stTris')} · ${groups.length} ${T('stGroups')} · ${n} ${T(lap ? 'stSpirals' : 'stEll')}${lap && lapLeft ? ' · ' + T('stLapCalc', { n: lapLeft }) : ''}${bk}`;
    },
  };
}
