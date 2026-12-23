// 3D model files: OBJ, STL, glTF / GLB / VRM, FBX, MMD (PMX / PMD) and VMD motions, also inside ZIP.
// Textures and materials that come with a model are accepted and ignored (only the shape is drawn).
// Rigged models (MMD, skinned glTF / VRM) keep their bones so they can be posed and animated.

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- small math (quaternions [x, y, z, w])
export const Q = {
  id: () => [0, 0, 0, 1],
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  inv: (q) => [-q[0], -q[1], -q[2], q[3]],
  norm: (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  axis: (a, t) => { const l = Math.hypot(a[0], a[1], a[2]) || 1, s = Math.sin(t / 2) / l; return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; },
  rot: (q, v) => {
    const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
  },
  slerp: (a, b, t) => {
    let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], bb = b;
    if (c < 0) { c = -c; bb = [-b[0], -b[1], -b[2], -b[3]]; }
    if (c > .9995) return Q.norm(a.map((v, i) => v + (bb[i] - v) * t));
    const th = Math.acos(c), s = Math.sin(th), k0 = Math.sin((1 - t) * th) / s, k1 = Math.sin(t * th) / s;
    return a.map((v, i) => v * k0 + bb[i] * k1);
  },
  // Euler XYZ (same convention as three.js) for joint limits
  toEuler: (q) => {
    const [x, y, z, w] = q, m11 = 1 - 2 * (y * y + z * z), m12 = 2 * (x * y - w * z), m13 = 2 * (x * z + w * y);
    const m22 = 1 - 2 * (x * x + z * z), m23 = 2 * (y * z - w * x), m32 = 2 * (y * z + w * x), m33 = 1 - 2 * (x * x + y * y);
    const ey = Math.asin(Math.max(-1, Math.min(1, m13)));
    return Math.abs(m13) < .9999999 ? [Math.atan2(-m23, m33), ey, Math.atan2(-m12, m11)] : [Math.atan2(m32, m22), ey, 0];
  },
  fromEuler: ([x, y, z]) => {
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3];
  },
  // rotation part of a column-major 4x4 matrix (scale removed)
  fromMat: (m) => {
    const sx = Math.hypot(m[0], m[1], m[2]) || 1, sy = Math.hypot(m[4], m[5], m[6]) || 1, sz = Math.hypot(m[8], m[9], m[10]) || 1;
    const a = m[0] / sx, b = m[4] / sy, c = m[8] / sz, d = m[1] / sx, e = m[5] / sy, f = m[9] / sz, g = m[2] / sx, h = m[6] / sy, k = m[10] / sz;
    const tr = a + e + k; let q;
    if (tr > 0) { const s = .5 / Math.sqrt(tr + 1); q = [(h - f) * s, (c - g) * s, (d - b) * s, .25 / s]; }
    else if (a > e && a > k) { const s = 2 * Math.sqrt(1 + a - e - k); q = [.25 * s, (b + d) / s, (c + g) / s, (h - f) / s]; }
    else if (e > k) { const s = 2 * Math.sqrt(1 + e - a - k); q = [(b + d) / s, .25 * s, (f + h) / s, (c - g) / s]; }
    else { const s = 2 * Math.sqrt(1 + k - a - e); q = [(c + g) / s, (f + h) / s, .25 * s, (d - b) / s]; }
    return Q.norm(q);
  },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// column-major 4x4
const M4 = {
  I: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul: (a, b) => { const o = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  trs: (t, q, s) => {
    const [x, y, z, w] = q, [sx, sy, sz] = s;
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, t[0], t[1], t[2], 1];
  },
  app: (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]],
};

// ---------------------------------------------------------------- binary reading
const sjis = (() => { try { return new TextDecoder('shift_jis'); } catch (e) { return new TextDecoder(); } })();
function reader(buf) {
  const dv = new DataView(buf); let o = 0;
  const r = {
    get o() { return o; }, set o(v) { o = v; }, dv, left: () => buf.byteLength - o,
    u8: () => dv.getUint8(o++), i8: () => dv.getInt8(o++),
    u16: () => { const v = dv.getUint16(o, true); o += 2; return v; }, i16: () => { const v = dv.getInt16(o, true); o += 2; return v; },
    u32: () => { const v = dv.getUint32(o, true); o += 4; return v; }, i32: () => { const v = dv.getInt32(o, true); o += 4; return v; },
    f32: () => { const v = dv.getFloat32(o, true); o += 4; return v; },
    f3: () => [r.f32(), r.f32(), r.f32()],
    bytes: (n) => { const v = new Uint8Array(buf, o, n); o += n; return v; },
    skip: (n) => { o += n; },
    // fixed-size, zero-terminated Shift_JIS text (PMD / VMD)
    sj: (n) => { const b = r.bytes(n); let e = b.indexOf(0); if (e < 0) e = n; return sjis.decode(b.subarray(0, e)); },
  };
  return r;
}

// ---------------------------------------------------------------- ZIP (stored / deflate)
async function inflateRaw(bytes) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
  return new Uint8Array(await res.arrayBuffer());
}
async function inflateZ(bytes) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')));
  return new Uint8Array(await res.arrayBuffer());
}
export function unzip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  const out = [];
  for (let k = 0; k < n && dv.getUint32(p, true) === 0x02014b50; k++) {
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const nb = u8.subarray(p + 46, p + 46 + nl);
    const name = flags & 0x800 ? new TextDecoder().decode(nb) : sjis.decode(nb);
    p += 46 + nl + xl + cl;
    if (name.endsWith('/')) continue;
    const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    const data = u8.subarray(start, start + csize);
    out.push({ name, size: dv.getUint32(p - (46 + nl + xl + cl) + 24, true), read: async () => (method === 8 ? inflateRaw(data) : method === 0 ? data.slice() : Promise.reject(new Error('zipmethod'))) });
  }
  return out;
}

// ---------------------------------------------------------------- static formats -> triangle soup (pos)
export function parseOBJ(text) {
  const v = [], idx = [];
  for (const line of text.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') v.push(+p[1], +p[2], +p[3]);
    else if (p[0] === 'f') {
      const n = v.length / 3, ids = p.slice(1).map(s => { const k = parseInt(s, 10); return k < 0 ? n + k : k - 1; });
      for (let i = 1; i + 1 < ids.length; i++) idx.push(ids[0], ids[i], ids[i + 1]);
    }
  }
  const pos = [];
  for (const i of idx) pos.push(v[3 * i], v[3 * i + 1], v[3 * i + 2]);
  return pos;
}
export function parseSTL(buf) {
  const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0, pos = [];
  if (n && 84 + n * 50 === buf.byteLength) {
    for (let i = 0; i < n; i++) { const o = 84 + i * 50 + 12; for (let k = 0; k < 9; k++) pos.push(dv.getFloat32(o + k * 4, true)); }
  } else {
    const txt = new TextDecoder().decode(buf), re = /vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g;
    let m; while ((m = re.exec(txt))) pos.push(+m[1], +m[2], +m[3]);
  }
  // STL files are usually Z-up: turn into Y-up
  for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]; pos[i + 1] = pos[i + 2]; pos[i + 2] = -y; }
  return pos;
}

// ---------------------------------------------------------------- FBX (binary and ASCII), geometry + node transforms
async function parseFBX(buf) {
  const head = new Uint8Array(buf, 0, Math.min(buf.byteLength, 20));
  if (new TextDecoder().decode(head) !== 'Kaydara FBX Binary  ') return parseFBXText(new TextDecoder().decode(buf));
  const r = reader(buf), ver = r.dv.getUint32(23, true), big = ver >= 7500;
  r.o = 27;
  const node = async () => {
    const end = big ? Number(r.dv.getBigUint64(r.o, true)) : r.dv.getUint32(r.o, true);
    const np = big ? Number(r.dv.getBigUint64(r.o + 8, true)) : r.dv.getUint32(r.o + 4, true);
    r.o += big ? 24 : 12;
    const nl = r.u8(), name = new TextDecoder().decode(r.bytes(nl));
    if (end === 0) return null;
    const props = [];
    for (let i = 0; i < np; i++) {
      const t = String.fromCharCode(r.u8());
      if (t === 'Y') props.push(r.i16()); else if (t === 'C') props.push(!!r.u8()); else if (t === 'I') props.push(r.i32());
      else if (t === 'F') props.push(r.f32()); else if (t === 'D') { props.push(r.dv.getFloat64(r.o, true)); r.o += 8; }
      else if (t === 'L') { props.push(Number(r.dv.getBigInt64(r.o, true))); r.o += 8; }
      else if (t === 'S' || t === 'R') { const n = r.u32(); const b = r.bytes(n); props.push(t === 'S' ? new TextDecoder().decode(b) : b); }
      else if ('fdlib'.includes(t)) {
        const len = r.u32(), enc = r.u32(), cl = r.u32();
        let b = r.bytes(cl);
        if (enc === 1) b = await inflateZ(b); else b = b.slice();
        const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
        props.push(t === 'f' ? new Float32Array(ab, 0, len) : t === 'd' ? new Float64Array(ab, 0, len) : t === 'i' ? new Int32Array(ab, 0, len) : t === 'l' ? Array.from(new BigInt64Array(ab, 0, len), Number) : new Uint8Array(ab, 0, len));
      } else throw new Error('fbx');
    }
    const kids = [];
    while (r.o < end) { const k = await node(); if (!k) break; kids.push(k); }
    r.o = end;
    return { name, props, kids };
  };
  const top = [];
  while (r.left() > 160) { const n = await node(); if (!n) break; top.push(n); }
  const find = (n, name) => n.kids.find(k => k.name === name);
  const objects = top.find(n => n.name === 'Objects'), conns = top.find(n => n.name === 'Connections');
  if (!objects) throw new Error('fbx');
  const models = new Map(), parentOf = new Map(), geoModel = new Map();
  for (const o of objects.kids) if (o.name === 'Model') {
    const p70 = find(o, 'Properties70'), tr = { t: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], pre: [0, 0, 0] };
    if (p70) for (const p of p70.kids) {
      const k = p.props[0], v = p.props.slice(4, 7);
      if (k === 'Lcl Translation') tr.t = v; else if (k === 'Lcl Rotation') tr.r = v; else if (k === 'Lcl Scaling') tr.s = v; else if (k === 'PreRotation') tr.pre = v;
    }
    models.set(o.props[0], tr);
  }
  if (conns) for (const c of conns.kids) if (c.props[0] === 'OO') {
    const [, child, par] = c.props;
    if (models.has(child)) parentOf.set(child, par);
    else geoModel.set(child, par);
  }
  const eul = (d) => { const r = d.map(v => v * Math.PI / 180); return Q.mul(Q.mul(Q.axis([0, 0, 1], r[2]), Q.axis([0, 1, 0], r[1])), Q.axis([1, 0, 0], r[0])); };
  const world = (id, depth = 0) => {
    const m = models.get(id); if (!m || depth > 64) return M4.I();
    const loc = M4.trs(m.t, Q.mul(eul(m.pre), eul(m.r)), m.s);
    return M4.mul(world(parentOf.get(id), depth + 1), loc);
  };
  const pos = [];
  for (const o of objects.kids) if (o.name === 'Geometry') {
    const vn = find(o, 'Vertices'), ix = find(o, 'PolygonVertexIndex');
    if (!vn || !ix) continue;
    const V = vn.props[0], I = ix.props[0], M = world(geoModel.get(o.props[0]));
    let poly = [];
    for (let i = 0; i < I.length; i++) {
      let k = I[i], last = false; if (k < 0) { k = ~k; last = true; }
      poly.push(k);
      if (last) {
        for (let j = 1; j + 1 < poly.length; j++) for (const q of [poly[0], poly[j], poly[j + 1]]) pos.push(...M4.app(M, V[3 * q], V[3 * q + 1], V[3 * q + 2]));
        poly = [];
      }
    }
  }
  return pos;
}
function parseFBXText(txt) {
  const pos = [], re = /Vertices:\s*\*\d+\s*\{\s*a:\s*([^}]*)\}[\s\S]*?PolygonVertexIndex:\s*\*\d+\s*\{\s*a:\s*([^}]*)\}/g;
  let m;
  while ((m = re.exec(txt))) {
    const V = m[1].split(',').map(Number), I = m[2].split(',').map(Number);
    let poly = [];
    for (let k of I) {
      let last = false; if (k < 0) { k = ~k; last = true; }
      poly.push(k);
      if (last) { for (let j = 1; j + 1 < poly.length; j++) for (const q of [poly[0], poly[j], poly[j + 1]]) pos.push(V[3 * q], V[3 * q + 1], V[3 * q + 2]); poly = []; }
    }
  }
  return pos;
}

// ---------------------------------------------------------------- rigs
/**
 * MMD-style rig: bones have rest positions only (no rest rotation). Linear blend skinning,
 * "append" (付与) rotation / translation and CCD IK with joint limits.
 */
export class BoneRig {
  constructor(bones, skI, skW, nv) {
    this.bones = bones; this.skI = skI; this.skW = skW; this.nv = nv;
    this.order = bones.map((b, i) => i).sort((a, b) => (bones[a].layer || 0) - (bones[b].layer || 0) || a - b);
  }
  globals(lr, lt) {
    const B = this.bones, n = B.length, G = new Array(n), P = new Array(n), seen = new Uint8Array(n);
    const go = (i) => {
      if (seen[i]) return; seen[i] = 1;
      const b = B[i], p = b.parent;
      if (p >= 0 && p < n && p !== i) { go(p); G[i] = Q.mul(G[p], lr[i]); P[i] = add(P[p], Q.rot(G[p], add(sub(b.pos, B[p].pos), lt[i]))); }
      else { G[i] = lr[i]; P[i] = add(b.pos, lt[i]); }
    };
    for (const i of this.order) go(i);
    return { G, P };
  }
  /** spec: { rot: Map(bone -> quat), tr: Map(bone -> vec3), ik: bool } -> { G, P } */
  pose(spec) {
    const B = this.bones, n = B.length, lr = new Array(n), lt = new Array(n);
    for (let i = 0; i < n; i++) { lr[i] = (spec.rot && spec.rot.get(i)) || Q.id(); lt[i] = (spec.tr && spec.tr.get(i)) || [0, 0, 0]; }
    // append (付与): follow another bone's rotation / move by a ratio
    for (const i of this.order) {
      const a = B[i].append; if (!a || a.parent < 0 || a.parent >= n) continue;
      if (a.rot) lr[i] = Q.mul(lr[i], Q.slerp(Q.id(), lr[a.parent], a.ratio));
      if (a.tr) lt[i] = add(lt[i], lt[a.parent].map(v => v * a.ratio));
    }
    let g = this.globals(lr, lt);
    if (spec.ik) for (const k of this.order) {
      const ik = B[k].ik; if (!ik || ik.target < 0 || ik.target >= n) continue;
      const tg = g.P[k];
      for (let it = 0; it < Math.min(ik.loops || 20, 40); it++) {
        let moved = false;
        for (const ln of ik.links) {
          const L = ln.bone; if (L < 0 || L >= n) continue;
          const e = g.P[ik.target];
          if (Math.hypot(...sub(e, tg)) < 1e-5) break;
          const iq = Q.inv(g.G[L]), v1 = nrm(Q.rot(iq, sub(e, g.P[L]))), v2 = nrm(Q.rot(iq, sub(tg, g.P[L])));
          let ang = Math.acos(Math.max(-1, Math.min(1, dot(v1, v2))));
          if (ang < 1e-5) continue;
          if (ik.limit > 0) ang = Math.min(ang, ik.limit * 4);
          const ax = cross(v1, v2); if (Math.hypot(...ax) < 1e-9) continue;
          lr[L] = Q.mul(lr[L], Q.axis(ax, ang));
          if (ln.lo) { const e3 = Q.toEuler(lr[L]); for (let a = 0; a < 3; a++) e3[a] = Math.max(ln.lo[a], Math.min(ln.hi[a], e3[a])); lr[L] = Q.fromEuler(e3); }
          g = this.globals(lr, lt); moved = true;
        }
        if (!moved) break;
      }
    }
    return g;
  }
  /** posed positions of the vertices in `ids` (others left untouched) */
  skin(g, ids, out) {
    const B = this.bones, I = this.skI, W = this.skW, R = this.restV;
    for (const v of ids) {
      let x = 0, y = 0, z = 0, ws = 0;
      const p = [R[3 * v], R[3 * v + 1], R[3 * v + 2]];
      for (let k = 0; k < 4; k++) {
        const w = W[4 * v + k], b = I[4 * v + k]; if (!w || b < 0 || b >= B.length) continue;
        const q = Q.rot(g.G[b], sub(p, B[b].pos));
        x += w * (q[0] + g.P[b][0]); y += w * (q[1] + g.P[b][1]); z += w * (q[2] + g.P[b][2]); ws += w;
      }
      if (ws > 0) { out[3 * v] = x / ws; out[3 * v + 1] = y / ws; out[3 * v + 2] = z / ws; } else { out[3 * v] = p[0]; out[3 * v + 1] = p[1]; out[3 * v + 2] = p[2]; }
    }
  }
  /** model-space rotations (about rest axes) for named bones -> pose spec */
  specFromWorld(rots) { const rot = new Map(); for (const [b, q] of rots) rot.set(b, Q.mul(rot.get(b) || Q.id(), q)); return { rot, ik: false }; }
  restOf(b) { return this.bones[b].pos; }
}

/** glTF node hierarchy rig (skins + node animation). */
class NodeRig {
  constructor(json, getAcc, prims, nv) {
    this.json = json; this.acc = getAcc; this.prims = prims; this.nv = nv;
    const N = json.nodes || [];
    this.rest = N.map(n => {
      if (n.matrix) { const m = n.matrix, q = Q.fromMat(m); return { t: [m[12], m[13], m[14]], r: q, s: [Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])] }; }
      return { t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] };
    });
    this.parent = new Int32Array(N.length).fill(-1);
    N.forEach((n, i) => (n.children || []).forEach(c => { this.parent[c] = i; }));
    this.skins = (json.skins || []).map(s => ({ joints: s.joints, ibm: s.inverseBindMatrices != null ? getAcc(s.inverseBindMatrices) : null }));
    this.restG = this.globalsFrom(this.rest);
    this.restQ = this.restG.map(m => Q.fromMat(m));
    this.anims = (json.animations || []).map((a, i) => {
      const ch = a.channels.map(c => {
        const s = a.samplers[c.sampler];
        return { node: c.target.node, path: c.target.path, t: getAcc(s.input), v: getAcc(s.output), interp: s.interpolation || 'LINEAR' };
      }).filter(c => c.node != null && ['translation', 'rotation', 'scale'].includes(c.path));
      let dur = 0; for (const c of ch) dur = Math.max(dur, c.t[c.t.length - 1] || 0);
      return { name: a.name || 'animation ' + (i + 1), ch, dur };
    }).filter(a => a.ch.length && a.dur > 0);
  }
  globalsFrom(trs) {
    const n = trs.length, G = new Array(n);
    const go = (i) => { if (G[i]) return G[i]; const l = M4.trs(trs[i].t, trs[i].r, trs[i].s), p = this.parent[i]; G[i] = p >= 0 ? M4.mul(go(p), l) : l; return G[i]; };
    for (let i = 0; i < n; i++) go(i);
    return G;
  }
  sample(anim, time) {
    const trs = this.rest.map(r => ({ t: r.t, r: r.r, s: r.s }));
    for (const c of anim.ch) {
      const T = c.t, n = T.length, w = c.path === 'rotation' ? 4 : 3, cub = c.interp === 'CUBICSPLINE';
      const val = (k) => { const o = cub ? (3 * k + 1) * w : k * w; return Array.from(c.v.slice(o, o + w)); };
      let k = 0; while (k < n - 1 && T[k + 1] <= time) k++;
      let v;
      if (time <= T[0] || n === 1) v = val(0);
      else if (k >= n - 1) v = val(n - 1);
      else {
        const f = c.interp === 'STEP' ? 0 : (time - T[k]) / (T[k + 1] - T[k] || 1), a = val(k), b = val(k + 1);
        v = c.path === 'rotation' ? Q.slerp(Q.norm(a), Q.norm(b), f) : a.map((x, i) => x + (b[i] - x) * f);
      }
      const o = trs[c.node]; if (!o) continue;
      if (c.path === 'translation') o.t = v; else if (c.path === 'rotation') o.r = Q.norm(v); else o.s = v;
    }
    return trs;
  }
  pose(spec) {
    let trs;
    if (spec.anim) trs = this.sample(spec.anim, spec.time);
    else {
      trs = this.rest.map(r => ({ t: r.t, r: r.r, s: r.s }));
      if (spec.world) for (const [b, W] of spec.world) {
        const G0 = this.restQ[b];
        trs[b] = { ...trs[b], r: Q.norm(Q.mul(trs[b].r, Q.mul(Q.inv(G0), Q.mul(W, G0)))) };
      }
    }
    const G = this.globalsFrom(trs);
    const J = this.skins.map(s => s.joints.map((j, k) => s.ibm ? M4.mul(G[j], Array.from(s.ibm.slice(16 * k, 16 * k + 16))) : G[j]));
    return { G, J };
  }
  skin(g, ids, out) {
    for (const pr of this.prims) {
      const { base, n, P, node, skin, jt, wt } = pr;
      for (const v of ids) {
        const i = v - base; if (i < 0 || i >= n) continue;
        const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
        let r;
        if (skin != null && jt) {
          const Js = g.J[skin]; let sx = 0, sy = 0, sz = 0, ws = 0;
          for (let k = 0; k < 4; k++) { const w = wt[4 * i + k], m = Js[jt[4 * i + k]]; if (!w || !m) continue; const q = M4.app(m, x, y, z); sx += w * q[0]; sy += w * q[1]; sz += w * q[2]; ws += w; }
          r = ws > 0 ? [sx / ws, sy / ws, sz / ws] : M4.app(g.G[node], x, y, z);
        } else r = M4.app(g.G[node], x, y, z);
        out[3 * v] = r[0]; out[3 * v + 1] = r[1]; out[3 * v + 2] = r[2];
      }
    }
  }
  specFromWorld(rots) { return { world: rots }; }
  restOf(b) { const m = this.restG[b]; return [m[12], m[13], m[14]]; }
}

// ---------------------------------------------------------------- glTF / GLB / VRM
function parseGLTFDoc(json, buffers, lib) {
  const req = (json.extensionsRequired || []).concat(json.extensionsUsed || []);
  if (req.some(e => /draco|meshopt/i.test(e))) throw new Error('draco');
  const CS = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const accCache = new Map();
  const acc = (i) => {
    if (accCache.has(i)) return accCache.get(i);
    const a = json.accessors[i], comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type] || 1, out = new Float32Array(a.count * comps);
    if (a.bufferView != null) {
      const bv = json.bufferViews[a.bufferView], buf = buffers[bv.buffer || 0];
      if (!buf) throw new Error('gltfbuf');
      const csz = CS[a.componentType], stride = bv.byteStride || csz * comps, base = (bv.byteOffset || 0) + (a.byteOffset || 0);
      const d = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), ct = a.componentType;
      const rd = ct === 5126 ? (o) => d.getFloat32(o, true) : ct === 5125 ? (o) => d.getUint32(o, true) : ct === 5123 ? (o) => d.getUint16(o, true) : ct === 5122 ? (o) => d.getInt16(o, true) : ct === 5120 ? (o) => d.getInt8(o) : (o) => d.getUint8(o);
      const nz = a.normalized && ct !== 5126 ? { 5121: 255, 5123: 65535, 5120: 127, 5122: 32767 }[ct] : 1;
      for (let k = 0; k < a.count; k++) for (let c = 0; c < comps; c++) out[k * comps + c] = rd(base + k * stride + c * csz) / nz;
    }
    accCache.set(i, out);
    return out;
  };
  // collect primitives (every node that has a mesh), with skin data when present
  const prims = [], F = [], uvPart = []; let nv = 0;
  (json.nodes || []).forEach((n, ni) => {
    if (n.mesh == null) return;
    for (const pr of json.meshes[n.mesh].primitives) {
      if ((pr.mode != null && pr.mode !== 4) || pr.attributes.POSITION == null) continue;
      let P = acc(pr.attributes.POSITION), cnt = P.length / 3, ix = pr.indices != null ? acc(pr.indices) : null, pick = (a) => a;
      if (ix && ix.length < cnt * 5) { // several materials often share one big list of points: keep only the points this one uses
        const to = new Int32Array(cnt).fill(-1), from = []; for (let i = 0; i < ix.length; i++) if (to[ix[i]] < 0) { to[ix[i]] = from.length; from.push(ix[i]); }
        if (from.length < cnt) { const old = cnt; ix = Uint32Array.from(ix, v => to[v]); cnt = from.length; pick = (a) => { const q = a.length / old, o = new Float32Array(cnt * q); for (let i = 0; i < cnt; i++) for (let c = 0; c < q; c++) o[i * q + c] = a[from[i] * q + c]; return o; }; P = pick(P); }
      }
      for (let i = 0; i < (ix ? ix.length : cnt); i++) F.push(nv + (ix ? ix[i] : i));
      const sk = n.skin != null && pr.attributes.JOINTS_0 != null && pr.attributes.WEIGHTS_0 != null;
      uvPart.push({ base: nv, n: cnt, UV: pr.attributes.TEXCOORD_0 != null ? pick(acc(pr.attributes.TEXCOORD_0)) : null, mat: pr.material != null ? pr.material : -1 });
      prims.push({ base: nv, n: cnt, P, node: ni, skin: sk ? n.skin : null, jt: sk ? pick(acc(pr.attributes.JOINTS_0)) : null, wt: sk ? pick(acc(pr.attributes.WEIGHTS_0)) : null });
      nv += cnt;
    }
  });
  if (!nv) throw new Error('empty');
  const rig = new NodeRig(json, acc, prims, nv);
  const V = new Float32Array(nv * 3), all = Array.from({ length: nv }, (_, i) => i);
  rig.skin(rig.pose({}), all, V);
  // humanoid bones (VRM 0.x / 1.0) or names
  const roles = {};
  const ext = json.extensions || {};
  const vrm0 = ext.VRM && ext.VRM.humanoid && ext.VRM.humanoid.humanBones, vrm1 = ext.VRMC_vrm && ext.VRMC_vrm.humanoid && ext.VRMC_vrm.humanoid.humanBones;
  const H = { spine: 'upper', chest: 'upper', neck: 'neck', head: 'head', leftUpperArm: 'armL', rightUpperArm: 'armR', leftLowerArm: 'elbowL', rightLowerArm: 'elbowR', leftUpperLeg: 'legL', rightUpperLeg: 'legR', leftLowerLeg: 'kneeL', rightLowerLeg: 'kneeR' };
  if (vrm0) for (const b of vrm0) { if (H[b.bone] && (roles[H[b.bone]] == null || b.bone === 'chest')) roles[H[b.bone]] = b.node; }
  else if (vrm1) for (const k in vrm1) { if (H[k] && (roles[H[k]] == null || k === 'chest')) roles[H[k]] = vrm1[k].node; }
  const hasBones = prims.some(p => p.skin != null) || rig.anims.length;
  const col = buildColor(json, buffers, lib, uvPart, nv);
  return {
    V, F: new Uint32Array(F), col, rig: hasBones ? rig : null, flipZ: false,
    front: vrm0 ? -1 : 1, roles: Object.keys(roles).length ? roles : null,
    names: (json.nodes || []).map(n => n.name || ''), anims: rig.anims,
  };
}
/** Per-vertex UV + material, and a loader that decodes the base-colour textures (used to colour the lines). */
function buildColor(json, buffers, lib, parts, nv) {
  if (!(json.materials || []).length) return null;
  const uv = new Float32Array(nv * 2), mat = new Int32Array(nv).fill(-1);
  for (const p of parts) for (let i = 0; i < p.n; i++) { mat[p.base + i] = p.mat; if (p.UV) { uv[2 * (p.base + i)] = p.UV[2 * i]; uv[2 * (p.base + i) + 1] = p.UV[2 * i + 1]; } }
  const mats = json.materials.map(m => {
    const pb = m.pbrMetallicRoughness || {}, bt = pb.baseColorTexture, tt = bt && bt.extensions && bt.extensions.KHR_texture_transform;
    const t = bt && json.textures && json.textures[bt.index];
    return { f: (pb.baseColorFactor || [1, 1, 1, 1]).slice(0, 3), img: t && t.source != null ? t.source : -1, off: (tt && tt.offset) || [0, 0], sc: (tt && tt.scale) || [1, 1] };
  });
  const readImg = async (i) => {
    const im = json.images[i]; let bytes, type = im.mimeType || 'image/png';
    if (im.bufferView != null) { const bv = json.bufferViews[im.bufferView], b = buffers[bv.buffer || 0]; if (!b) return null; bytes = b.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength); }
    else if (/^data:/.test(im.uri || '')) { const sx = atob(im.uri.split(',')[1]); bytes = new Uint8Array(sx.length); for (let k = 0; k < sx.length; k++) bytes[k] = sx.charCodeAt(k); }
    else { const f = lib && im.uri && lib.find(decodeURIComponent(im.uri)); if (!f) return null; bytes = new Uint8Array(await f.read()); return decodeImage(bytes, im.uri); }
    return decodeImage(bytes, '', type);
  };
  return makeCol(uv, mat, mats, readImg, true);
}
/** Colour lookup shared by all formats: per-vertex uv + material; materials have a colour and maybe a texture. */
function makeCol(uv, mat, mats, readImg, linear) {
  const C = { uv, mat, mats, imgs: {}, ready: false, linear };
  C.load = async () => {
    const used = new Set(mats.filter((m, i) => m.img >= 0 && mat.includes(i)).map(m => m.img));
    for (const i of used) { try { C.imgs[i] = await readImg(i); } catch (e) { C.imgs[i] = null; } }
    C.ready = true;
  };
  return C;
}
/** Decode a texture (PNG / JPEG / BMP / GIF / WebP by the browser, TGA here) to small RGBA pixels. */
async function decodeImage(bytes, name = '', type = '') {
  let src;
  if (/\.tga$/i.test(name) || type === 'image/x-tga') { const t = decodeTGA(bytes); if (!t) return null; src = await createImageBitmap(new ImageData(t.d, t.w, t.h)); }
  else {
    if (/\.dds$/i.test(name)) return null;
    if (!type) type = /jpe?g$/i.test(name) ? 'image/jpeg' : /bmp$/i.test(name) ? 'image/bmp' : /gif$/i.test(name) ? 'image/gif' : /webp$/i.test(name) ? 'image/webp' : 'image/png';
    src = await createImageBitmap(new Blob([bytes], { type }));
  }
  const k = Math.min(1, 1024 / Math.max(src.width, src.height)), w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, w, h);
  return { w, h, d: x.getImageData(0, 0, w, h).data };
}
/** TGA (true-colour / grey, raw or RLE), common for MMD textures. */
function decodeTGA(b) {
  if (b.length < 18) return null;
  const idLen = b[0], cmT = b[1], it = b[2], cmLen = b[5] | b[6] << 8, cmBits = b[7], w = b[12] | b[13] << 8, h = b[14] | b[15] << 8, bpp = b[16], top = !!(b[17] & 32);
  if (![2, 3, 10, 11].includes(it) || !w || !h) return null;
  const px = bpp >> 3, grey = it === 3 || it === 11, out = new Uint8ClampedArray(w * h * 4);
  let o = 18 + idLen + (cmT ? cmLen * ((cmBits + 7) >> 3) : 0), n = 0;
  const put = (i) => {
    const y = Math.floor(n / w), x = n % w, row = top ? y : h - 1 - y, d = (row * w + x) * 4;
    if (grey) { out[d] = out[d + 1] = out[d + 2] = b[i]; out[d + 3] = 255; }
    else if (px === 2) { const v = b[i] | b[i + 1] << 8; out[d] = (v >> 10 & 31) * 8.2; out[d + 1] = (v >> 5 & 31) * 8.2; out[d + 2] = (v & 31) * 8.2; out[d + 3] = 255; }
    else { out[d] = b[i + 2]; out[d + 1] = b[i + 1]; out[d + 2] = b[i]; out[d + 3] = px === 4 ? b[i + 3] : 255; }
    n++;
  };
  const N = w * h;
  if (it < 9) { while (n < N && o + px <= b.length) { put(o); o += px; } }
  else while (n < N && o < b.length) {
    const c = b[o++], k = (c & 127) + 1;
    if (c & 128) { for (let j = 0; j < k && n < N; j++) put(o); o += px; }
    else for (let j = 0; j < k && n < N; j++) { put(o); o += px; }
  }
  return { w, h, d: out };
}
/** MMD materials -> colour lookup (texture if it can be read, else the diffuse colour). */
function mmdColor(nv, uv, F, mats, texNames, lib) {
  if (!mats.length) return null;
  const mat = new Int32Array(nv).fill(-1);
  let f0 = 0;
  mats.forEach((m, i) => { for (let k = f0; k < f0 + m.n && k < F.length; k++) if (mat[F[k]] < 0) mat[F[k]] = i; f0 += m.n; });
  const M = mats.map(m => ({ f: m.d, img: m.tex, off: [0, 0], sc: [1, 1] }));
  const readImg = async (i) => { const nm = texNames[i]; const f = nm && lib && lib.find(nm); if (!f) return null; return decodeImage(new Uint8Array(await f.read()), nm); };
  return makeCol(uv, mat, M, readImg, false);
}
export async function parseGLB(buf, files) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('glb');
  let off = 12, json = null, bin = null;
  while (off + 8 <= buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
    else if (type === 0x004E4942) bin = new Uint8Array(buf, off + 8, len);
    off += 8 + len;
  }
  const buffers = await loadBuffers(json, files, bin);
  return parseGLTFDoc(json, buffers, files);
}
async function loadBuffers(json, files, bin) {
  const out = [];
  for (const [i, b] of (json.buffers || []).entries()) {
    if (b.uri == null) { out[i] = bin; continue; }
    if (/^data:/.test(b.uri)) { const s = atob(b.uri.split(',')[1]); const u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); out[i] = u; continue; }
    const f = files.find(decodeURIComponent(b.uri));
    if (!f) throw new Error('gltfbuf');
    out[i] = new Uint8Array(await f.read());
  }
  return out;
}

// ---------------------------------------------------------------- MMD: PMX / PMD
function parsePMX(buf, lib) {
  const r = reader(buf);
  if (new TextDecoder().decode(r.bytes(4)) !== 'PMX ') throw new Error('pmx');
  r.f32();
  const gn = r.u8(), gl = Array.from(r.bytes(gn));
  const [enc, addUV, vSz, tSz, mSz, bSz] = gl;
  const dec = new TextDecoder(enc === 0 ? 'utf-16le' : 'utf-8');
  const txt = () => { const n = r.i32(); return dec.decode(r.bytes(n)); };
  const idx = (sz, unsigned) => sz === 1 ? (unsigned ? r.u8() : r.i8()) : sz === 2 ? (unsigned ? r.u16() : r.i16()) : r.i32();
  txt(); txt(); txt(); txt();
  const nv = r.i32(), V = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), skI = new Int32Array(nv * 4).fill(-1), skW = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    const p = r.f3(); V[3 * i] = p[0]; V[3 * i + 1] = p[1]; V[3 * i + 2] = p[2];
    r.skip(12); UV[2 * i] = r.f32(); UV[2 * i + 1] = r.f32(); r.skip(16 * addUV);
    const t = r.u8();
    if (t === 0) { skI[4 * i] = idx(bSz); skW[4 * i] = 1; }
    else if (t === 1 || t === 3) { skI[4 * i] = idx(bSz); skI[4 * i + 1] = idx(bSz); const w = r.f32(); skW[4 * i] = w; skW[4 * i + 1] = 1 - w; if (t === 3) r.skip(36); }
    else { for (let k = 0; k < 4; k++) skI[4 * i + k] = idx(bSz); for (let k = 0; k < 4; k++) skW[4 * i + k] = r.f32(); }
    r.f32();
  }
  const nf = r.i32(), F = new Uint32Array(nf);
  for (let i = 0; i < nf; i++) F[i] = idx(vSz, true);
  // faces are clockwise in MMD; the order does not matter for lines
  const nt = r.i32(), texNames = []; for (let i = 0; i < nt; i++) texNames.push(txt());
  const nm = r.i32(), mats = [];
  for (let i = 0; i < nm; i++) {
    txt(); txt(); const d = [r.f32(), r.f32(), r.f32()]; r.skip(4 + 12 + 4 + 12 + 1 + 16 + 4); const tex = idx(tSz); idx(tSz); r.u8();
    const toon = r.u8(); if (toon === 0) idx(tSz); else r.u8();
    txt(); mats.push({ d, tex: tex >= 0 && tex < nt ? tex : -1, n: r.i32() });
  }
  const nb = r.i32(), bones = [];
  for (let i = 0; i < nb; i++) {
    const name = txt(); txt();
    const b = { name, pos: r.f3(), parent: idx(bSz), layer: r.i32() };
    const fl = r.u16();
    if (fl & 1) idx(bSz); else r.skip(12);
    if (fl & 0x300) b.append = { parent: idx(bSz), ratio: r.f32(), rot: !!(fl & 0x100), tr: !!(fl & 0x200) };
    if (fl & 0x400) r.skip(12);
    if (fl & 0x800) r.skip(24);
    if (fl & 0x2000) r.skip(4);
    if (fl & 0x20) {
      const ik = { target: idx(bSz), loops: r.i32(), limit: r.f32(), links: [] };
      const nl = r.i32();
      for (let k = 0; k < nl; k++) { const ln = { bone: idx(bSz) }; if (r.u8()) { ln.lo = r.f3(); ln.hi = r.f3(); } ik.links.push(ln); }
      b.ik = ik;
    }
    bones.push(b);
  }
  const model = mmdModel(V, F, bones, skI, skW);
  model.col = mmdColor(nv, UV, F, mats, texNames, lib);
  return model;
}
function parsePMD(buf, lib) {
  const r = reader(buf);
  if (new TextDecoder().decode(r.bytes(3)) !== 'Pmd') throw new Error('pmd');
  r.f32(); r.skip(20 + 256);
  const nv = r.u32(), V = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), skI = new Int32Array(nv * 4).fill(-1), skW = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    const p = r.f3(); V[3 * i] = p[0]; V[3 * i + 1] = p[1]; V[3 * i + 2] = p[2];
    r.skip(12); UV[2 * i] = r.f32(); UV[2 * i + 1] = r.f32();
    skI[4 * i] = r.u16(); skI[4 * i + 1] = r.u16(); const w = r.u8() / 100; skW[4 * i] = w; skW[4 * i + 1] = 1 - w; r.u8();
  }
  const nf = r.u32(), F = new Uint32Array(nf);
  for (let i = 0; i < nf; i++) F[i] = r.u16();
  const nm = r.u32(), mats = [], texNames = [];
  for (let i = 0; i < nm; i++) {
    const d = [r.f32(), r.f32(), r.f32()]; r.skip(4 + 4 + 12 + 12 + 1 + 1); const n = r.u32();
    // "tex.bmp*sphere.sph": keep the colour texture, not the sphere map
    const tn = r.sj(20).split('*').find(s => s && !/\.(sph|spa)$/i.test(s)) || '';
    let tex = -1; if (tn) { tex = texNames.indexOf(tn); if (tex < 0) { tex = texNames.length; texNames.push(tn); } }
    mats.push({ d, tex, n });
  }
  const nb = r.u16(), bones = [];
  for (let i = 0; i < nb; i++) {
    const name = r.sj(20), parent = r.u16(); r.u16(); r.u8(); r.u16();
    bones.push({ name, parent: parent === 0xFFFF ? -1 : parent, pos: r.f3() });
  }
  const ni = r.u16();
  for (let i = 0; i < ni; i++) {
    const ikb = r.u16(), target = r.u16(), nl = r.u8(), loops = r.u16(), limit = r.f32(), links = [];
    for (let k = 0; k < nl; k++) {
      const bone = r.u16(), ln = { bone };
      if (bones[bone] && /ひざ/.test(bones[bone].name)) { ln.lo = [-Math.PI, 0, 0]; ln.hi = [-.008, 0, 0]; }
      links.push(ln);
    }
    if (bones[ikb]) bones[ikb].ik = { target, loops, limit, links };
  }
  const model = mmdModel(V, F, bones, skI, skW);
  model.col = mmdColor(nv, UV, F, mats, texNames, lib);
  return model;
}
function mmdModel(V, F, bones, skI, skW) {
  const rig = new BoneRig(bones, skI, skW, V.length / 3);
  rig.restV = V;
  const find = (...names) => { for (const n of names) { const i = bones.findIndex(b => b.name === n); if (i >= 0) return i; } return null; };
  const roles = {
    upper: find('上半身', '上半身2'), neck: find('首'), head: find('頭'),
    armL: find('左腕'), armR: find('右腕'), elbowL: find('左ひじ'), elbowR: find('右ひじ'),
    legL: find('左足'), legR: find('右足'), kneeL: find('左ひざ'), kneeR: find('右ひざ'),
  };
  for (const k in roles) if (roles[k] == null) delete roles[k];
  return { V, F, rig: bones.length > 1 ? rig : null, flipZ: true, front: -1, roles, names: bones.map(b => b.name), anims: [] };
}

// ---------------------------------------------------------------- VMD motion
export function parseVMD(buf) {
  const r = reader(buf);
  const sig = new TextDecoder().decode(r.bytes(30));
  if (!/^Vocaloid Motion Data/.test(sig)) throw new Error('vmd');
  r.skip(sig.includes('0002') ? 20 : 10);
  const n = r.u32(), tracks = new Map();
  let last = 0;
  for (let i = 0; i < n && r.left() >= 111; i++) {
    const name = r.sj(15), f = r.u32(), t = r.f3(), q = [r.f32(), r.f32(), r.f32(), r.f32()], ip = Array.from(r.bytes(64));
    if (!tracks.has(name)) tracks.set(name, []);
    tracks.get(name).push({ f, t, q, ip });
    last = Math.max(last, f);
  }
  for (const k of tracks.values()) k.sort((a, b) => a.f - b.f);
  return { kind: 'vmd', tracks, dur: Math.max(last / 30, 1 / 30) };
}
function bez(x1, y1, x2, y2, s) {
  if (x1 === y1 && x2 === y2) return s;
  let lo = 0, hi = 1, t = s;
  for (let i = 0; i < 18; i++) {
    t = (lo + hi) / 2;
    const x = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
    if (x < s) lo = t; else hi = t;
  }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
}
/** VMD pose at `time` (seconds) for a BoneRig (bones matched by name). */
function vmdSpec(rig, vmd, time) {
  const f = time * 30, rot = new Map(), tr = new Map();
  rig.bones.forEach((b, i) => {
    const K = vmd.tracks.get(b.name); if (!K || !K.length) return;
    let k = 0; while (k < K.length - 1 && K[k + 1].f <= f) k++;
    const a = K[k], c = K[Math.min(k + 1, K.length - 1)];
    if (c === a || f <= a.f) { rot.set(i, Q.norm(a.q)); tr.set(i, a.t); return; }
    const s = (f - a.f) / (c.f - a.f), ip = c.ip.map(v => v / 127);
    const ch = (j) => bez(ip[j], ip[j + 4], ip[j + 8], ip[j + 12], s);
    tr.set(i, [0, 1, 2].map(j => a.t[j] + (c.t[j] - a.t[j]) * ch(j)));
    rot.set(i, Q.slerp(Q.norm(a.q), Q.norm(c.q), ch(3)));
  });
  return { rot, tr, ik: true };
}

// ---------------------------------------------------------------- built-in motions (work on any humanoid)
export const MOTIONS = ['idle', 'idol', 'dance', 'cheer', 'wave', 'sway', 'walk', 'bow', 'nod'];
const MDUR = { idol: 4.8, idle: 4, wave: 2.4, sway: 3.2, walk: 1.2, nod: 2, dance: 2.4, cheer: 2.6, bow: 3 };
/** Find humanoid bones by role (MMD names, VRM mapping, or common English names). */
function humanoid(model) {
  if (model.roles && model.roles.armL != null && model.roles.armR != null) return model.roles;
  const N = model.names.map(s => s.toLowerCase()), rig = model.rig, roles = {};
  const pick = (re, not) => N.map((n, i) => i).filter(i => re.test(N[i]) && !(not && not.test(N[i])));
  const side = (ids) => {
    const xs = ids.map(i => rig.restOf(i)[0]);
    if (ids.length < 2) return [null, null];
    const a = ids[xs.indexOf(Math.min(...xs))], b = ids[xs.indexOf(Math.max(...xs))];
    return a === b ? [null, null] : [a, b];
  };
  const one = (ids) => ids.length ? ids[0] : null;
  roles.upper = one(pick(/spine2|spine1|chest|spine/)); roles.neck = one(pick(/neck/)); roles.head = one(pick(/head/, /end|top|nub/));
  [roles.armL, roles.armR] = side(pick(/upperarm|(^|[^a-z])arm($|[^a-z])|arm_|arm\.|shoulder/, /fore|lower|twist|hand|clav|shoulder/).concat([]));
  [roles.elbowL, roles.elbowR] = side(pick(/forearm|lowerarm|elbow/, /twist|end/));
  [roles.legL, roles.legR] = side(pick(/upleg|thigh|upperleg/, /twist/));
  [roles.kneeL, roles.kneeR] = side(pick(/(^|[^p])leg($|[^a-z])|calf|shin|lowerleg|knee/, /up|twist|end/));
  for (const k in roles) if (roles[k] == null) delete roles[k];
  return roles;
}
/** Height of the head bone at rest (model space), or null. */
export function headHeight(model) {
  if (!model || !model.rig || !model.rig.bones && !model.rig.restOf) return null;
  try { const h = (model.hum || (model.hum = humanoid(model))).head; return h == null ? null : model.rig.restOf(h)[1]; } catch (e) { return null; }
}
// Gentle, "cute" motions. Every one starts from relaxed arms (not the stiff T-pose).
function motionWorld(model, name, time) {
  const rig = model.rig, R = model.hum || (model.hum = humanoid(model)), rots = new Map();
  const pos = (b) => rig.restOf(b), Y = [0, 1, 0], down = [0, -1, 0];
  const front = [0, 0, model.front || 1], back = [0, 0, -(model.front || 1)];
  const put = (b, axis, ang) => { if (b == null || !isFinite(ang)) return; rots.set(b, Q.mul(rots.get(b) || Q.id(), Q.axis(axis, ang))); };
  const toward = (v, w) => nrm(cross(v, w)); // rotating v about this axis moves it toward w
  const w = TAU * time / MDUR[name], s = Math.sin(w), c = Math.cos(w);
  const dirOf = (arm, elbow) => nrm(sub(pos(elbow), pos(arm)));
  // swing the upper arm so it points at elevation `up` (radians, 0 = horizontal, negative = down)
  const elev = (arm, elbow, up) => {
    if (arm == null || elbow == null) return null;
    const d = dirOf(arm, elbow), el = Math.asin(Math.max(-1, Math.min(1, d[1])));
    put(arm, toward(d, Y), up - el);
    return d;
  };
  // bend the elbow so the forearm rises (+) or drops (-) in the arm's plane
  const bend = (arm, elbow, ang) => { if (arm == null || elbow == null) return; put(elbow, toward(dirOf(arm, elbow), Y), ang); };
  // turn the hand so the palm faces the viewer (rest palm points down; twist the forearm about its own axis)
  const palm = (arm, elbow) => { if (arm == null || elbow == null) return; const d = dirOf(arm, elbow); put(elbow, d, -(model.front || 1) * Math.sign(d[0] || 1) * Math.PI / 2); };
  const REL = -1.25; // relaxed upper-arm elevation
  const relaxed = (k = 1) => { elev(R.armL, R.elbowL, REL * k + (k < 1 ? -.1 : 0)); elev(R.armR, R.elbowR, REL * k + (k < 1 ? -.1 : 0)); };
  const tilt = (b, a) => put(b, front, a);          // head / body tilt sideways
  const turn = (b, a) => put(b, Y, a);              // twist
  const nodAx = toward(Y, front);                    // forward bow
  if (name === 'idol') {
    // eight beats of an idol step: point right, point left, hands to the cheeks, both arms open
    const REST = [REL, 0, .15], HIP = [-.95, -.25, -.9], UP = [.95, .15, .35], CHEEK = [-1.0, .75, 2.35], OPEN = [.55, .1, .55], HEART = [.95, .15, 1.15];
    //          beat, left arm, right arm, body turn, head tilt
    const K = [[0, HIP, UP, .16, -.16], [1.55, HIP, UP, .16, -.16], [2, UP, HIP, -.16, .16], [3.55, UP, HIP, -.16, .16], [4, CHEEK, CHEEK, 0, .15], [4.6, CHEEK, CHEEK, 0, .15], [5, CHEEK, CHEEK, 0, -.15], [5.55, CHEEK, CHEEK, 0, -.15], [6, OPEN, OPEN, 0, 0], [6.6, HEART, HEART, 0, .1], [7.4, HEART, HEART, 0, -.1], [8, HIP, UP, .16, -.16]];
    const b = time / MDUR.idol * 8 % 8; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= b) i++;
    const A = K[i], B2 = K[i + 1], x = (b - A[0]) / (B2[0] - A[0]), e = x * x * x * (x * (6 * x - 15) + 10), mx = (p, q) => p + (q - p) * e;
    const arm = (a, el, p, q) => { if (a == null || el == null) return; const d = dirOf(a, el), up = mx(p[0], q[0]), fw = mx(p[1], q[1]), bn = mx(p[2], q[2]); bend(a, el, bn); palm(a, el); put(a, Y, -(model.front || 1) * Math.sign(d[0] || 1) * fw); elev(a, el, up); };
    const bob = Math.sin(TAU * b), step = Math.sin(TAU * b / 2), beat = .5 - .5 * Math.cos(TAU * b);
    arm(R.armL, R.elbowL, A[1], B2[1]); arm(R.armR, R.elbowR, A[2], B2[2]);
    turn(R.upper, mx(A[3], B2[3])); tilt(R.upper, .07 * step); put(R.upper, nodAx, .03 * bob); tilt(R.head, mx(A[4], B2[4]) - .05 * step); put(R.head, nodAx, .04 * beat);
    // knees give on every beat, the free foot kicks up behind
    const kl = Math.max(0, step), kr = Math.max(0, -step), dip = .16 * (1 - beat);
    put(R.legL, toward(down, front), dip + .1 * kl); put(R.legR, toward(down, front), dip + .1 * kr);
    put(R.kneeL, toward(down, back), 2 * dip + 1.05 * kl * kl); put(R.kneeR, toward(down, back), 2 * dip + 1.05 * kr * kr);
    if (R.center != null) { const h = pos(R.center)[1]; rots.tr = new Map([[R.center, [-.045 * h * step, h * (.035 * Math.max(0, bob) - .012 * (1 - beat)), 0]]]); }
  }
  if (name === 'idle') {
    relaxed();
    put(R.upper, nodAx, .025 * Math.sin(w * 2));      // breathing
    tilt(R.head, .09 * s); turn(R.head, .12 * Math.sin(w * .5)); tilt(R.upper, -.03 * s);
    put(R.armL, toward(dirOf(R.armL ?? 0, R.elbowL ?? 0), Y), 0);
  }
  if (name === 'wave') {
    // "hello": upper arm out, forearm up, open palm toward the viewer, the hand swings side to side
    const d = elev(R.armR, R.elbowR, .25);
    if (d) { bend(R.armR, R.elbowR, 1.15 + .35 * Math.sin(w * 3)); palm(R.armR, R.elbowR); }
    elev(R.armL, R.elbowL, REL);
    tilt(R.head, -.1); turn(R.head, -.1 * s); tilt(R.upper, .03 * s);
    put(R.upper, nodAx, .03 * Math.sin(w * 2));
  }
  if (name === 'sway') {
    relaxed();
    tilt(R.upper, .13 * s); tilt(R.head, -.17 * s); turn(R.upper, .1 * Math.sin(w + 1));
    elev(R.armL, R.elbowL, REL + .12 * s); elev(R.armR, R.elbowR, REL - .12 * s);
  }
  if (name === 'nod') {
    relaxed(); put(R.head != null ? R.head : R.neck, nodAx, .2 * Math.max(0, Math.sin(w)) + .04 * Math.sin(2 * w)); tilt(R.head, .05 * s);
  }
  if (name === 'walk') {
    relaxed(.9);
    const sw = .42;
    put(R.legL, toward(down, front), sw * s); put(R.legR, toward(down, front), -sw * s);
    put(R.kneeL, toward(down, back), .6 * Math.max(0, -c)); put(R.kneeR, toward(down, back), .6 * Math.max(0, c));
    put(R.armL, toward(down, front), -.32 * s); put(R.armR, toward(down, front), .32 * s);
    turn(R.upper, .1 * s); tilt(R.head, .03 * s);
  }
  if (name === 'cheer') {
    // both arms swing up over the head and come back, with a little knee bounce
    const k = (1 - c) / 2, up = REL + (1.35 - REL) * k;
    elev(R.armL, R.elbowL, up); elev(R.armR, R.elbowR, up);
    palm(R.armL, R.elbowL); palm(R.armR, R.elbowR);
    put(R.kneeL, toward(down, back), .12 * (1 - k)); put(R.kneeR, toward(down, back), .12 * (1 - k));
    put(R.upper, nodAx, -.05 * k); tilt(R.head, .06 * s);
  }
  if (name === 'bow') {
    relaxed();
    const k = Math.min(1, Math.max(0, Math.sin(w) * 1.6)); // quick down, hold, up
    put(R.upper, nodAx, .55 * k); put(R.head != null ? R.head : R.neck, nodAx, .18 * k);
  }
  if (name === 'dance') {
    // arms swing up and down in turn like a cheerful step, body leaning with them
    const kl = (1 + s) / 2, kr = (1 - s) / 2;
    elev(R.armL, R.elbowL, REL + (.75 - REL) * kl); elev(R.armR, R.elbowR, REL + (.75 - REL) * kr);
    tilt(R.upper, -.1 * s); tilt(R.head, .14 * s); turn(R.upper, .1 * s);
    const hop = Math.abs(s);
    put(R.kneeL, toward(down, back), .2 * hop); put(R.kneeR, toward(down, back), .2 * hop);
  }
  return rots;
}
/** Duration (s) of a motion: 'wave' etc., { kind: 'vmd' }, or a glTF animation index. */
export function motionDur(model, m) {
  if (model.own && model.own.dur[m]) return model.own.dur[m];
  if (typeof m === 'string') return MDUR[m] || 2;
  if (m && m.kind === 'vmd') return m.dur;
  if (typeof m === 'number' && model.anims[m]) return model.anims[m].dur;
  return 2;
}
/** Posed positions (model space, before normalising) of vertices `ids` at `time`. */
export function poseVerts(model, m, time, ids, out) {
  if (model.own && model.own.pose(m, time, ids, out)) return out; // built-in models move by their own rules
  const rig = model.rig;
  let spec;
  if (typeof m === 'string') { const w = motionWorld(model, m, time); spec = rig.specFromWorld(w); if (w.tr) spec.tr = w.tr; }
  else if (m && m.kind === 'vmd' && rig instanceof BoneRig) spec = vmdSpec(rig, m, time);
  else if (typeof m === 'number' && model.anims[m]) spec = { anim: model.anims[m], time };
  else spec = {};
  rig.skin(rig.pose(spec), ids, out);
  return out;
}

// ---------------------------------------------------------------- entry: pick the model (and motion) from what was chosen
const PRI = ['pmx', 'pmd', 'vrm', 'glb', 'gltf', 'fbx', 'obj', 'stl'];
/**
 * files: File[] (any mix: model + textures + .bin + .mtl + .vmd, or .zip).
 * Returns { model, motion } where model is either { pos } (static triangles) or a rigged model.
 */
export async function readModel(files) {
  const items = [];
  for (const f of files) {
    const ext = f.name.toLowerCase().split('.').pop();
    if (ext === 'zip') {
      try { for (const e of unzip(await f.arrayBuffer())) items.push({ name: e.name, size: e.size, read: async () => { const u = await e.read(); return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); } }); }
      catch (e) { throw new Error('zip'); }
    } else items.push({ name: f.name, size: f.size, read: () => f.arrayBuffer() });
  }
  const extOf = (it) => it.name.toLowerCase().split('.').pop();
  const base = (s) => s.replace(/\\/g, '/').split('/').pop().toLowerCase();
  const lib = { find: (uri) => items.find(it => base(it.name) === base(uri)) };
  let best = null;
  for (const it of items) {
    const p = PRI.indexOf(extOf(it)); if (p < 0) continue;
    // biggest file of the best kind (a ZIP may hold a stage and accessories)
    if (!best || p < best.p || (p === best.p && it.size > best.it.size)) best = { p, it };
  }
  const vmdItem = items.find(it => extOf(it) === 'vmd');
  if (!best) {
    if (items.some(it => ['usdz', 'usd', 'usdc', 'blend', 'max', 'ma', 'mb', '3ds', 'dae', 'x'].includes(extOf(it)))) throw new Error('unsupported');
    if (vmdItem) throw new Error('vmdonly');
    throw new Error('empty');
  }
  const ext = extOf(best.it), buf = await best.it.read();
  let model;
  if (ext === 'pmx') model = parsePMX(buf, lib);
  else if (ext === 'pmd') model = parsePMD(buf, lib);
  else if (ext === 'glb' || ext === 'vrm') model = await parseGLB(buf, lib);
  else if (ext === 'gltf') { const json = JSON.parse(new TextDecoder().decode(buf)); model = parseGLTFDoc(json, await loadBuffers(json, lib, null), lib); }
  else if (ext === 'fbx') model = { pos: await parseFBX(buf) };
  else if (ext === 'obj') model = { pos: parseOBJ(new TextDecoder().decode(buf)) };
  else model = { pos: parseSTL(buf) };
  model.file = best.it.name;
  let motion = null;
  if (vmdItem && model.rig) { try { motion = parseVMD(await vmdItem.read()); } catch (e) { /* ignore a broken motion */ } }
  return { model, motion, motionName: motion ? base(vmdItem.name) : '' };
}
