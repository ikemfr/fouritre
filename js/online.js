// Characters that are not part of this repository: official sample avatars of VRoid Studio, released as CC0 (the licence is written inside each file).
// They are fetched from a public collection only when somebody picks one, and only the parts that are drawn
// (shape, skeleton, base textures), which is about half of each file. They stay in the browser's cache.
import { parseGLB } from './meshio.js';

const BASE = 'https://raw.githubusercontent.com/madjin/vrm-samples/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/beta/', STORE = 'fouritre-models-1';
export const SOURCE = 'https://github.com/madjin/vrm-samples';
const FILES = { victoria: 'Victoria_Rubin.vrm', vivi: 'Vivi.vrm', shino: 'Sendagaya_Shino.vrm', neko: 'HairSample_Female.vrm' };

/** Byte ranges [from, to) of the binary part that are needed, close ones joined. */
function ranges(j, bin) {
  const want = new Set(), acc = (i) => { if (i != null) want.add(j.accessors[i].bufferView); };
  for (const m of j.meshes) for (const p of m.primitives) { acc(p.indices); for (const k of ['POSITION', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']) acc(p.attributes[k]); }
  for (const s of j.skins || []) acc(s.inverseBindMatrices);
  for (const m of j.materials || []) { const t = (m.pbrMetallicRoughness || {}).baseColorTexture; if (t) want.add(j.images[j.textures[t.index].source].bufferView); }
  const out = [];
  for (const v of [...want].map(i => j.bufferViews[i]).sort((a, b) => (a.byteOffset || 0) - (b.byteOffset || 0))) {
    const a = bin + (v.byteOffset || 0), b = a + v.byteLength, l = out[out.length - 1];
    if (l && a - l[1] < 150000) l[1] = Math.max(l[1], b); else out.push([a, b]);
  }
  return out;
}
async function pull(res, into, at, tick) {
  if (!res.body) { const u = new Uint8Array(await res.arrayBuffer()); into.set(u, at); tick(u.length); return; }
  const rd = res.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) return; into.set(value, at); at += value.length; tick(value.length); }
}
async function download(url, progress, signal) {
  const part = (a, b) => fetch(url, { headers: { Range: `bytes=${a}-${b - 1}` }, signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  let head = null; try { head = await part(0, 262144); } catch (e) { if (signal && signal.aborted) throw e; }
  if (head && head.status === 206) {
    const h = new Uint8Array(await head.arrayBuffer()), d = new DataView(h.buffer), n = d.getUint32(12, true), all = d.getUint32(8, true);
    if (d.getUint32(0, true) === 0x46546C67 && 20 + n <= h.length) {
      const j = JSON.parse(new TextDecoder().decode(h.subarray(20, 20 + n))), rs = ranges(j, 28 + n), tot = rs.reduce((a, [x, y]) => a + y - x, 0), buf = new Uint8Array(all); let got = 0;
      buf.set(h.subarray(0, Math.min(h.length, all)));
      await Promise.all(rs.map(async ([a, b]) => { const r = await part(a, b); if (r.status !== 206) throw new Error('net'); await pull(r, buf, a, (k) => { got += k; progress(got / tot, tot); }); }));
      return buf;
    }
  }
  // no partial downloads here: take the whole file
  const r = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('net');
  const tot = +r.headers.get('content-length') || 16e6, bits = []; let got = 0, rd = r.body && r.body.getReader();
  if (!rd) return new Uint8Array(await r.arrayBuffer());
  for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); got += value.length; progress(Math.min(1, got / tot), tot); }
  const buf = new Uint8Array(got); let o = 0; for (const b of bits) { buf.set(b, o); o += b.length; } return buf;
}
const ready = new Map();
/** The model `name`, ready to pose, with its colours. progress(share, bytes) is called while it downloads. */
export function character(name, progress = () => {}, signal) {
  if (ready.has(name)) return ready.get(name);
  const go = (async () => {
    const url = BASE + FILES[name]; let store = null, buf = null;
    try { store = await caches.open(STORE); const hit = await store.match(url); if (hit) buf = new Uint8Array(await hit.arrayBuffer()); } catch (e) { store = null; }
    if (!buf) { buf = await download(url, progress, signal); if (store) store.put(url, new Response(buf.slice().buffer)).catch(() => {}); }
    const model = await parseGLB(buf.buffer, { find: () => null }); if (model.col) await model.col.load();
    model.file = FILES[name]; return model;
  })();
  ready.set(name, go); go.catch(() => ready.delete(name)); while (ready.size > 2) ready.delete(ready.keys().next().value);
  return go;
}

const set = (o = {}) => ({ method: 'y', slices: 110, groups: 40, pts: 16384, motion: 'idol', yaw: 0, pitch: -.04, zoom: 1.02, rot: false, show: 'full', ...o });
export const CHARACTERS = { victoria: { set: set() }, vivi: { set: set() }, shino: { set: set() }, neko: { set: set() } };
