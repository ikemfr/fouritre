// Sharing: a link that carries the drawing itself (compressed into the # part, never sent to a server),
// the system share sheet (image / GIF files), and plain links for social sites.

const b64u = {
  enc(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(str) { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; },
};
async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}
/** JSON -> short URL-safe text. "z" = deflate, "j" = plain (old browsers). */
export async function pack(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (window.CompressionStream) {
    try { return 'z' + b64u.enc(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { /* fall through */ }
  }
  return 'j' + b64u.enc(raw);
}
export async function unpack(str, limit = 8e6) {
  const kind = str[0], bytes = b64u.dec(str.slice(1)); let raw = bytes;
  if (kind === 'z') { // a few hundred bytes can unfold into gigabytes: stop at the limit
    const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), bits = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); if ((n += value.length) > limit) { rd.cancel().catch(() => {}); throw new Error('too large'); } }
    raw = new Uint8Array(await new Blob(bits).arrayBuffer());
  }
  return JSON.parse(new TextDecoder().decode(raw));
}

/**
 * Compact form of the drawing for a link: points as whole pixels, delta-coded; long drawings are
 * thinned so the link stays short enough for chat apps.
 */
export function compact(layers, budget = 5000) {
  let total = 0;
  for (const l of layers) for (const c of l.cons) total += c.pts.length;
  const k = Math.min(1, budget / Math.max(1, total));
  return layers.map(l => l.cons.map(c => {
    const n = Math.max(8, Math.round(c.pts.length * k)), st = c.pts.length / n, d = [];
    let px = 0, py = 0;
    for (let i = 0; i < Math.min(n, c.pts.length); i++) {
      const p = c.pts[Math.floor(i * st)], x = Math.round(p.x), y = Math.round(p.y);
      d.push(x - px, y - py); px = x; py = y;
    }
    // close the loop exactly if the original was closed
    const a = c.pts[0], z = c.pts[c.pts.length - 1];
    if (Math.hypot(a.x - z.x, a.y - z.y) < 1 && (d.length > 2)) d.push(Math.round(a.x) - px, Math.round(a.y) - py);
    const ed = c.ed ? Object.entries(c.ed).map(([f, v]) => [+f, ...v.map(q => Math.round(q * 100) / 100)]) : null; // circles changed by hand
    return ed ? [c.color, Math.round(c.dx || 0), Math.round(c.dy || 0), d, ed] : [c.color, Math.round(c.dx || 0), Math.round(c.dy || 0), d];
  }));
}
export function expand(L) {
  return L.map(l => ({
    cons: l.map(([color, dx, dy, d, ed]) => {
      const pts = []; let x = 0, y = 0;
      for (let i = 0; i + 1 < d.length; i += 2) { x += d[i]; y += d[i + 1]; pts.push({ x, y }); }
      return { color, dx, dy, pts, ...(Array.isArray(ed) ? { ed: Object.fromEntries(ed.map(([f, a, b]) => [f, [a, b]])) } : {}) };
    }),
  }));
}

/** Share a file with the system sheet when possible; otherwise download it. Returns 'shared' | 'saved' | 'cancel'. */
export async function shareFile(blob, name, text, url, download) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.share) {
    try {
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'FouriTre', text }); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  download(blob, name);
  return 'saved';
}

export function snsLinks(url, text) {
  const u = encodeURIComponent(url), t = encodeURIComponent(text);
  return {
    x: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
    line: `https://social-plugins.line.me/lineit/share?url=${u}`,
    fb: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    bsky: `https://bsky.app/intent/compose?text=${encodeURIComponent(text + ' ' + url)}`,
    reddit: `https://www.reddit.com/submit?url=${u}&title=${t}`,
    mail: `mailto:?subject=${encodeURIComponent('FouriTre')}&body=${encodeURIComponent(text + '\n' + url)}`,
  };
}
