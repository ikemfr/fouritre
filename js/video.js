// Video mode: each frame's outlines -> one closed path -> Fourier series. N is adjustable live.
import { TAU, spectrum, rebuild } from './fourier.js';
import { canny, trace, chain, joinResample } from './edges.js';
import { smooth } from './fourier.js';

export function create(api) {
  const { S, T, toast } = api;
  const $ = (id) => document.getElementById(id);
  const P = { fps: 12, sec: 10, thr: 50, pts: 1024, speed: 1, showSrc: true };
  let frames = [], thumbs = [], aw = 0, ah = 0, fps = 12, t = 0, playing = true, job = null, source = null, cache = { i: -1, n: -1, rec: null };
  let everLoaded = false;

  // ---------- sources
  function sampleSource() {
    const dur = 6;
    return {
      w: 480, h: 300, dur,
      async draw(time, ctx, w, h) {
        const k = h / 300;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#000'; ctx.fillStyle = '#000'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // bouncing ball
        const by = 70 + 150 * (1 - Math.abs(Math.sin(Math.PI * time * 1.2)));
        ctx.beginPath(); ctx.arc(80 * k, by * k, 26 * k, 0, TAU); ctx.fill();
        // walking figure
        const cxp = (150 + ((time * 40) % 180)) * k, sw = Math.sin(time * TAU * 1.1);
        ctx.lineWidth = 9 * k;
        ctx.beginPath(); ctx.arc(cxp, 95 * k, 20 * k, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cxp, 117 * k); ctx.lineTo(cxp, 190 * k);
        ctx.moveTo(cxp, 190 * k); ctx.lineTo(cxp + 32 * sw * k, 262 * k);
        ctx.moveTo(cxp, 190 * k); ctx.lineTo(cxp - 32 * sw * k, 262 * k);
        ctx.moveTo(cxp, 140 * k); ctx.lineTo(cxp - 34 * sw * k, 185 * k);
        ctx.moveTo(cxp, 140 * k); ctx.lineTo(cxp + 34 * sw * k, 185 * k);
        ctx.stroke();
        // spinning star with breathing points
        const n = 5, r1 = 62 + 10 * Math.sin(time * 3), r2 = 26, rot = time * 1.3;
        ctx.beginPath();
        for (let i = 0; i <= 2 * n; i++) { const a = rot + Math.PI * i / n, r = (i % 2 ? r2 : r1) * k; ctx[i ? 'lineTo' : 'moveTo'](395 * k + r * Math.cos(a), 150 * k + r * Math.sin(a)); }
        ctx.fill();
        ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(10 * k, 285 * k); ctx.lineTo(470 * k, 285 * k); ctx.stroke();
      },
    };
  }
  function seek(v, time) {
    return new Promise((res) => {
      let done = false;
      const fin = () => { if (done) return; done = true; v.removeEventListener('seeked', fin); res(); };
      v.addEventListener('seeked', fin); setTimeout(fin, 2000);
      v.currentTime = time;
    });
  }
  async function fileSource(file) {
    const url = URL.createObjectURL(file), v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('video')); setTimeout(() => rej(new Error('timeout')), 15000); });
    if (!v.videoWidth) throw new Error('size');
    let dur = v.duration;
    if (!isFinite(dur)) { v.currentTime = 1e6; await seek(v, 1e6); dur = isFinite(v.duration) ? v.duration : 10; }
    return { w: v.videoWidth, h: v.videoHeight, dur, url, async draw(time, ctx, w, h) { await seek(v, Math.min(time, Math.max(0, dur - .05))); ctx.drawImage(v, 0, 0, w, h); } };
  }

  // ---------- analysis
  async function analyse(src) {
    if (job) job.cancel = true;
    const my = job = { cancel: false };
    fps = P.fps;
    const scale = Math.min(1, (P.pts >= 2048 ? 400 : P.pts >= 1024 ? 320 : 240) / src.w, 260 / src.h);
    aw = Math.max(32, Math.round(src.w * scale)); ah = Math.max(32, Math.round(src.h * scale));
    const n = Math.max(1, Math.min(Math.floor(Math.min(src.dur, P.sec) * fps), 720));
    const c = document.createElement('canvas'); c.width = aw; c.height = ah;
    const x = c.getContext('2d', { willReadFrequently: true });
    const out = [], th = [], keepThumbs = n <= 360;
    $('vProg').hidden = false; $('b-vRe').disabled = true;
    for (let i = 0; i < n; i++) {
      if (my.cancel) break;
      await src.draw(i / fps, x, aw, ah);
      const d = x.getImageData(0, 0, aw, ah).data;
      let paths = trace(canny(d, aw, ah, P.thr), aw, ah, 6);
      if (paths.length > 600) paths = paths.slice(0, 600);
      paths = paths.map(q => smooth(q, 2));
      let fr = null;
      if (paths.length) {
        const jr = joinResample(chain(paths).order, P.pts);
        if (jr) {
          let mx = 0, mY = 0; for (let m = 0; m < P.pts; m++) { mx += jr.xs[m]; mY += jr.ys[m]; }
          mx /= P.pts; mY /= P.pts;
          for (let m = 0; m < P.pts; m++) { jr.xs[m] -= mx; jr.ys[m] -= mY; }
          fr = { sp: spectrum(jr.xs, jr.ys), jump: jr.jump, mx, my: mY };
        }
      }
      out.push(fr);
      if (keepThumbs) { const tc = document.createElement('canvas'); tc.width = Math.round(aw / 2); tc.height = Math.round(ah / 2); tc.getContext('2d').drawImage(c, 0, 0, tc.width, tc.height); th.push(tc); }
      $('vProgBar').style.width = ((i + 1) / n * 100) + '%';
      $('vProgTxt').textContent = T('vAnalyzing', { i: i + 1, n });
      if (i === 0 || i % 2 === 1) await new Promise(r => setTimeout(r, 0));
      if (i === 0 && api.active('video')) { frames = out; thumbs = th; cache.i = -1; }
    }
    if (job === my) job = null;
    $('vProg').hidden = true; $('b-vRe').disabled = false;
    if (my.cancel && !out.length) return;
    frames = out; thumbs = th; t = 0; cache.i = -1; everLoaded = true;
    setupBar();
    if (!my.cancel) toast(T('vReady'), true);
  }
  async function run(src) {
    source = src;
    try { await analyse(src); }
    catch (e) { console.error(e); $('vProg').hidden = true; toast(T('vErr')); }
  }

  // ---------- UI
  function setupBar() {
    const bar = $('vbar');
    bar.hidden = !(api.active('video') && frames.length);
    $('vSeek').max = Math.max(0, frames.length - 1);
  }
  function setPlay(v) {
    playing = v;
    const b = $('vPlay'), k = v ? 'pause' : 'play';
    b.querySelector('use').setAttribute('href', '#i-' + k); b.dataset.iAria = k; b.setAttribute('aria-label', T(k));
  }
  $('b-vid').onclick = () => $('f-vid').click();
  $('f-vid').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const src = await fileSource(f); if (source && source.url) URL.revokeObjectURL(source.url); await run(src); }
    catch (err) { console.error(err); toast(T('vErr')); }
  };
  $('b-vidSample').onclick = () => run(sampleSource());
  $('vCancel').onclick = () => { if (job) job.cancel = true; };
  $('b-vRe').onclick = () => { if (source) run(source); };
  $('v-showVid').onclick = () => { P.showSrc = !P.showSrc; $('v-showVid').setAttribute('aria-pressed', String(P.showSrc)); $('v-showVid').classList.toggle('on', P.showSrc); };
  $('vPlay').onclick = () => api.setPlaying(!playing);
  $('vSeek').oninput = () => { t = +$('vSeek').value / fps + .001; api.fill($('vSeek')); };
  const bind = (id, k, fmt) => { const r = $(id), o = $('o-' + id.slice(2)); const u = () => { api.fill(r); if (o) o.value = fmt ? fmt(+r.value) : r.value; }; r.addEventListener('input', () => { P[k] = +r.value; u(); }); u(); };
  bind('r-vfps', 'fps'); bind('r-vsec', 'sec'); bind('r-vth', 'thr'); bind('r-vspd', 'speed', v => v.toFixed(1) + '×');
  $('s-vpts').onchange = (e) => { P.pts = +e.target.value; };

  // ---------- drawing
  function draw(ctx, fdt, opts = {}) {
    const W = api.W, H = api.H;
    api.drawBg(ctx, W, H, opts);
    if (!frames.length) return;
    if (playing) t += fdt * P.speed;
    const total = frames.length / fps;
    if (t >= total) t %= total;
    const i = Math.min(frames.length - 1, Math.floor(t * fps));
    const s = Math.min(W * .94 / aw, (H - 130) * .94 / ah), ox = W / 2 - aw * s / 2, oy = (H - 90) / 2 - ah * s / 2;
    if (P.showSrc && thumbs[i] && opts.bg !== false) { ctx.save(); ctx.globalAlpha = .2; ctx.filter = 'invert(1)'; ctx.drawImage(thumbs[i], ox, oy, aw * s, ah * s); ctx.restore(); }
    const fr = frames[i];
    if (fr) {
      const n = Math.min(S.N, fr.sp.M);
      if (cache.i !== i || cache.n !== n) { cache = { i, n, rec: rebuild(fr.sp, n) }; }
      const r = cache.rec, M = fr.sp.M, X = ox + fr.mx * s, Y = oy + fr.my * s;
      ctx.lineWidth = Math.max(1, S.lw * .8); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const segs = S.fx.rain ? 24 : 1;
      for (let g = 0; g < segs; g++) {
        const a = Math.floor(M * g / segs), b = Math.floor(M * (g + 1) / segs);
        ctx.beginPath(); ctx.moveTo(X + r[2 * a] * s, Y + r[2 * a + 1] * s);
        for (let m = a; m < b; m++) {
          const q = ((m + 1) % M) * 2;
          if (fr.jump[m]) ctx.moveTo(X + r[q] * s, Y + r[q + 1] * s); else ctx.lineTo(X + r[q] * s, Y + r[q + 1] * s);
        }
        ctx.strokeStyle = S.fx.rain ? `hsl(${(g / segs * 360 + i * 4) % 360},85%,62%)` : S.col.tr;
        ctx.stroke();
      }
      if (S.fx.circles) {
        const ph = ((t * fps) % 1) * TAU, sp = fr.sp, nd = Math.min(n, 160), c = S.col.ci;
        let x = X, y = Y;
        const circ = new Path2D(), arms = new Path2D();
        for (let k = 0; k < n; k++) {
          const a = sp.F[k] * ph, co = Math.cos(a), si = Math.sin(a);
          const nx = x + (sp.R[k] * co - sp.I[k] * si) * s, ny = y + (sp.R[k] * si + sp.I[k] * co) * s;
          if (k < nd && sp.A[k] * s > .6) { circ.moveTo(x + sp.A[k] * s, y); circ.arc(x, y, sp.A[k] * s, 0, TAU); arms.moveTo(x, y); arms.lineTo(nx, ny); }
          x = nx; y = ny;
        }
        ctx.globalAlpha = .18; ctx.strokeStyle = c; ctx.lineWidth = .7; ctx.stroke(circ);
        ctx.globalAlpha = .5; ctx.stroke(arms); ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fillStyle = S.col.tr; ctx.fill();
      }
    }
    if (!$('vbar').hidden && document.activeElement !== $('vSeek')) {
      const sk = $('vSeek'); if (+sk.value !== i) { sk.value = i; api.fill(sk); }
      const tt = `${(i / fps).toFixed(1)} / ${total.toFixed(1)}s`;
      if ($('vTime').textContent !== tt) $('vTime').textContent = tt;
    }
  }

  return {
    draw,
    activate() { setupBar(); api.heroVisible(false); if (!everLoaded && !job) run(sampleSource()); },
    deactivate() { $('vbar').hidden = true; },
    setN() { cache.i = -1; },
    setPlaying: setPlay,
    restart() { t = 0; },
    seconds() { return frames.length ? Math.min(30, frames.length / fps / P.speed) : 3; },
    down() { if (frames.length) api.setPlaying(!playing); },
    status() { return frames.length ? `${frames.length} ${T('stFrames')} · ${P.pts} ${T('stPts')} · ${S.N} ${T('stCircles')}` : ''; },
  };
}
