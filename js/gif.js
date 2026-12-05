// Small animated GIF encoder: frames are captured as 15-bit colour, a 256-colour palette is
// built with median cut over all frames, then each frame is LZW-compressed.

export class GifRecorder {
  constructor(w, h) { this.w = w; this.h = h; this.frames = []; this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d', { willReadFrequently: true }); }
  add(src) {
    this.x.drawImage(src, 0, 0, this.w, this.h);
    const d = this.x.getImageData(0, 0, this.w, this.h).data, n = this.w * this.h, f = new Uint16Array(n);
    for (let i = 0, j = 0; j < n; i += 4, j++) f[j] = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
    this.frames.push(f);
  }
  async encode(delayMs, onProgress) {
    const { w, h, frames } = this, n = w * h;
    const hist = new Uint32Array(32768);
    for (const f of frames) for (let j = 0; j < n; j++) hist[f[j]]++;
    const { pal, lut } = medianCut(hist);
    const out = new ByteOut();
    out.str('GIF89a'); out.u16(w); out.u16(h); out.u8(0xF7); out.u8(0); out.u8(0);
    for (let i = 0; i < 256; i++) { const c = pal[i] || [0, 0, 0]; out.u8(c[0]); out.u8(c[1]); out.u8(c[2]); }
    out.bytes([0x21, 0xFF, 0x0B]); out.str('NETSCAPE2.0'); out.bytes([3, 1, 0, 0, 0]);
    const delay = Math.max(2, Math.round(delayMs / 10)), idx = new Uint8Array(n);
    for (let k = 0; k < frames.length; k++) {
      const f = frames[k];
      for (let j = 0; j < n; j++) idx[j] = lut[f[j]];
      out.bytes([0x21, 0xF9, 4, 0x04, delay & 255, delay >> 8, 0, 0]);
      out.u8(0x2C); out.u16(0); out.u16(0); out.u16(w); out.u16(h); out.u8(0);
      lzw(out, idx, 8);
      if (onProgress) onProgress((k + 1) / frames.length);
      if (k % 4 === 3) await new Promise(r => setTimeout(r, 0));
    }
    out.u8(0x3B);
    return new Blob([out.result()], { type: 'image/gif' });
  }
}

class ByteOut {
  constructor() { this.buf = new Uint8Array(1 << 20); this.p = 0; }
  grow(k) { if (this.p + k <= this.buf.length) return; let s = this.buf.length * 2; while (s < this.p + k) s *= 2; const b = new Uint8Array(s); b.set(this.buf.subarray(0, this.p)); this.buf = b; }
  u8(v) { this.grow(1); this.buf[this.p++] = v; }
  u16(v) { this.u8(v & 255); this.u8((v >> 8) & 255); }
  bytes(a) { for (const v of a) this.u8(v); }
  str(s) { for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i)); }
  result() { return this.buf.subarray(0, this.p); }
}

function medianCut(hist) {
  const cols = [];
  for (let c = 0; c < 32768; c++) if (hist[c]) cols.push(c);
  const ch = (c, k) => k === 0 ? c >> 10 : k === 1 ? (c >> 5) & 31 : c & 31;
  let boxes = [cols];
  while (boxes.length < 256) {
    let bi = -1, bs = 0, bk = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let k = 0; k < 3; k++) {
        let lo = 31, hi = 0, wsum = 0;
        for (const c of b) { const v = ch(c, k); if (v < lo) lo = v; if (v > hi) hi = v; wsum += hist[c]; }
        const score = (hi - lo) * Math.sqrt(wsum);
        if (score > bs) { bs = score; bi = i; bk = k; }
      }
    });
    if (bi < 0) break;
    const b = boxes[bi].sort((a, c) => ch(a, bk) - ch(c, bk));
    let tot = 0; for (const c of b) tot += hist[c];
    let acc = 0, cut = 1;
    for (let i = 0; i < b.length - 1; i++) { acc += hist[b[i]]; if (acc >= tot / 2) { cut = i + 1; break; } }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }
  const pal = [], lut = new Uint8Array(32768);
  boxes.forEach((b, i) => {
    let r = 0, g = 0, bl = 0, wsum = 0;
    for (const c of b) { const wt = hist[c]; r += ch(c, 0) * wt; g += ch(c, 1) * wt; bl += ch(c, 2) * wt; wsum += wt; lut[c] = i; }
    wsum = wsum || 1;
    pal.push([Math.round(r / wsum * 8.226), Math.round(g / wsum * 8.226), Math.round(bl / wsum * 8.226)]);
  });
  return { pal, lut };
}

function lzw(out, idx, min) {
  out.u8(min);
  const clear = 1 << min, eoi = clear + 1, table = new Int16Array(4096 * 256);
  let next, size, cur = 0, bits = 0, block = [];
  const flushBlock = () => { if (block.length) { out.u8(block.length); out.bytes(block); block = []; } };
  const emit = (code) => {
    cur |= code << bits; bits += size;
    while (bits >= 8) { block.push(cur & 255); cur >>>= 8; bits -= 8; if (block.length === 255) flushBlock(); }
  };
  const reset = () => { table.fill(-1); next = eoi + 1; size = min + 1; };
  reset();
  emit(clear);
  let prefix = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = (prefix << 8) | k, code = table[key];
    if (code >= 0) { prefix = code; continue; }
    emit(prefix);
    if (next === 4096) { emit(clear); reset(); }
    else { if (next >= (1 << size)) size++; table[key] = next++; }
    prefix = k;
  }
  emit(prefix); emit(eoi);
  if (bits > 0) { block.push(cur & 255); if (block.length === 255) flushBlock(); }
  flushBlock();
  out.u8(0);
}
