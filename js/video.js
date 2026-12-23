// Video mode: each frame's outlines are split into several groups, and every group is drawn by
// its own chain of circles (Fourier series). The sound plays in sync and drives the clock.
import { TAU, spectrum, rebuild, smooth } from './fourier.js';
import { canny, trace, chain, joinResample } from './edges.js';
import { evalLap, lapFitPath } from './laplace.js';

export function create(api) {
  const { S, T, toast } = api;
  const $ = (id) => document.getElementById(id);
  const P = { fps: 12, sec: 10, thr: 50, pts: 1024, speed: 1, groups: 6, bg: 'orig', sound: true };
  const AMB_W = 48;
  let frames = [], thumbs = [], amb = [], aw = 0, ah = 0, ambH = 30, fps = 12, t = 0, playing = true, job = null, source = null;
  let everLoaded = false, gen = 0;
  // sound: a media element for real videos, synthesized effects for the sample
  let au = null, ac = null, lastT = 0, warned = false;
  const ambC = document.createElement('canvas'), ambX = ambC.getContext('2d');

  // ---------- sources
  function sampleSource() {
    const dur = 6;
    return {
      w: 480, h: 300, dur, sample: true,
      async draw(time, ctx, w, h) {
        const k = h / 300;
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe9c7'); g.addColorStop(1, '#bfe3ff');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // bouncing ball
        const by = 70 + 150 * (1 - Math.abs(Math.sin(Math.PI * time * 1.2)));
        ctx.fillStyle = '#e2365b'; ctx.beginPath(); ctx.arc(80 * k, by * k, 26 * k, 0, TAU); ctx.fill();
        // walking figure
        const cxp = (150 + ((time * 40) % 180)) * k, sw = Math.sin(time * TAU * 1.1);
        ctx.strokeStyle = '#1d3f8f'; ctx.lineWidth = 9 * k;
        ctx.beginPath(); ctx.arc(cxp, 95 * k, 20 * k, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cxp, 117 * k); ctx.lineTo(cxp, 190 * k);
        ctx.moveTo(cxp, 190 * k); ctx.lineTo(cxp + 32 * sw * k, 262 * k);
        ctx.moveTo(cxp, 190 * k); ctx.lineTo(cxp - 32 * sw * k, 262 * k);
        ctx.moveTo(cxp, 140 * k); ctx.lineTo(cxp - 34 * sw * k, 185 * k);
        ctx.moveTo(cxp, 140 * k); ctx.lineTo(cxp + 34 * sw * k, 185 * k);
        ctx.stroke();
        // spinning star with breathing points
        const n = 5, r1 = 62 + 10 * Math.sin(time * 3), r2 = 26, rot = time * 1.3;
        ctx.fillStyle = '#f2a20c'; ctx.beginPath();
        for (let i = 0; i <= 2 * n; i++) { const a = rot + Math.PI * i / n, r = (i % 2 ? r2 : r1) * k; ctx[i ? 'lineTo' : 'moveTo'](395 * k + r * Math.cos(a), 150 * k + r * Math.sin(a)); }
        ctx.fill();
        ctx.strokeStyle = '#2f7a3b'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(10 * k, 285 * k); ctx.lineTo(470 * k, 285 * k); ctx.stroke();
      },
      // sound events (seconds): ball hits the floor, feet touch the ground
      events: (a, b) => {
        const out = [];
        for (let k = Math.ceil(a * 1.2); k / 1.2 <= b; k++) if (k / 1.2 > a) out.push(['boing', k / 1.2]);
        for (let k = Math.ceil(a * 2.2); k / 2.2 <= b; k++) if (k / 2.2 > a) out.push(['step', k / 2.2]);
        return out;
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
  /** Is the video HEVC (H.265)? iPhones record it by default ("High Efficiency"). */
  async function isHevc(file) {
    const look = async (a, b) => { const u = new Uint8Array(await file.slice(a, b).arrayBuffer()); for (let i = 0; i + 3 < u.length; i++) if (u[i] === 0x68 && (u[i + 1] === 0x76 || u[i + 1] === 0x65) && (u[i + 2] === 0x63 || u[i + 2] === 0x76) && (u[i + 3] === 0x31 || u[i + 3] === 0x43)) { const t = String.fromCharCode(u[i], u[i + 1], u[i + 2], u[i + 3]); if (t === 'hvc1' || t === 'hev1' || t === 'hvcC') return true; } return false; };
    try { return (await look(0, 4 << 20)) || (file.size > 4 << 20 && await look(Math.max(0, file.size - (4 << 20)), file.size)); } catch (e) { return false; }
  }
  /** Open one blob in a hidden <video> and wait until a frame can be drawn. */
  function openVideo(blob) {
    const url = URL.createObjectURL(blob), v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.preload = 'auto';
    return new Promise((res, rej) => {
      let done = false;
      const fail = (why) => { if (done) return; done = true; clearTimeout(tm); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); rej(new Error(why)); };
      const ok = () => {
        if (done || !v.videoWidth || v.readyState < 2) return;
        done = true; clearTimeout(tm); v.pause(); res({ v, url });
      };
      v.addEventListener('loadeddata', ok); v.addEventListener('canplay', ok);
      v.addEventListener('loadedmetadata', () => {
        if (!v.videoWidth) { setTimeout(() => { if (!v.videoWidth) fail('size'); }, 1500); return; }
        // iOS Safari does not decode a frame until the video is played once
        const pr = v.play(); if (pr && pr.then) pr.then(() => { v.pause(); ok(); }).catch(() => {});
        if (v.currentTime === 0) v.currentTime = 0.001;
      });
      v.addEventListener('seeked', ok);
      v.addEventListener('error', () => fail('video'));
      const tm = setTimeout(() => fail('timeout'), 20000);
      v.src = url; v.load();
    });
  }
  async function fileSource(file) {
    const mov = /quicktime/i.test(file.type) || /\.(mov|qt)$/i.test(file.name);
    let r = null, err = null;
    // MOV (iPhone) is the same family as MP4: some browsers only play it when it is labelled MP4
    const tries = mov ? [new Blob([file], { type: 'video/mp4' }), file] : [file, new Blob([file], { type: 'video/mp4' })];
    for (const b of tries) { try { r = await openVideo(b); break; } catch (e) { err = e; } }
    if (!r) { if (await isHevc(file)) throw new Error('hevc'); throw err || new Error('video'); }
    const { v, url } = r;
    let dur = v.duration;
    if (!isFinite(dur)) { await seek(v, 1e6); dur = isFinite(v.duration) ? v.duration : 10; }
    return { w: v.videoWidth, h: v.videoHeight, dur, url, async draw(time, ctx, w, h) { await seek(v, Math.min(time, Math.max(0, dur - .05))); ctx.drawImage(v, 0, 0, w, h); } };
  }

  // ---------- analysis
  /** Split chained paths into k groups at the widest gaps (keeps the paths, so jumps stay hidden). */
  function split(paths, k) {
    const { order, gaps } = chain(paths);
    if (!order.length || k <= 1) return [order];
    const cut = new Set(gaps.map((g, i) => [g, i]).sort((a, b) => b[0] - a[0]).slice(0, k - 1).map(x => x[1]));
    const out = [[order[0]]];
    for (let i = 1; i < order.length; i++) { if (cut.has(i - 1)) out.push([]); out[out.length - 1].push(order[i]); }
    // fewer outlines than groups: cut the longest runs in two until there are enough
    const size = (g) => g.reduce((s, p) => s + p.length, 0);
    while (out.length < k) {
      let bi = 0; out.forEach((g, i) => { if (size(g) > size(out[bi])) bi = i; });
      const g = out[bi], tot = size(g);
      if (tot < 48) break;
      let a, b;
      if (g.length > 1) {
        let acc = 0, j = 0; while (j < g.length - 1 && acc + g[j].length < tot / 2) acc += g[j++].length;
        a = g.slice(0, Math.max(1, j)); b = g.slice(Math.max(1, j));
      } else {
        const p = g[0], h = p.length >> 1;
        a = [p.slice(0, h + 1)]; b = [p.slice(h)];
      }
      out.splice(bi, 1, a, b);
    }
    return out;
  }
  function vivid(r, g, b) {
    // average colour of the outline -> bright enough to read on a dark background
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const s0 = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return `hsl(${Math.round(h * 60)},${Math.round(Math.max(.55, s0) * 100)}%,${Math.round(Math.min(.75, Math.max(.6, l)) * 100)}%)`;
  }
  /** per-point colour of a traced outline: sample the frame, smooth along the line, lift to read on dark, pack into a 6x6x6 bin id (0..215) */
  const NQ = 6;
  function pointBins(d, xs, ys, M) {
    const R = new Float32Array(M), G = new Float32Array(M), B = new Float32Array(M);
    for (let m = 0; m < M; m++) {
      const cx = Math.round(xs[m]), cy = Math.round(ys[m]); let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const px = Math.min(aw - 1, Math.max(0, cx + dx)), py = Math.min(ah - 1, Math.max(0, cy + dy)), o = (py * aw + px) * 4;
        r += d[o]; g += d[o + 1]; b += d[o + 2]; n++;
      }
      R[m] = r / n; G[m] = g / n; B[m] = b / n;
    }
    const out = new Uint8Array(M), W = 4;
    for (let m = 0; m < M; m++) {
      let r = 0, g = 0, b = 0;
      for (let k = -W; k <= W; k++) { const j = (m + k + M) % M; r += R[j]; g += G[j]; b += B[j]; }
      r /= 2 * W + 1; g /= 2 * W + 1; b /= 2 * W + 1;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, dd = (mx - mn) / 255;
      const s = dd ? dd / (1 - Math.abs(2 * l - 1) + 1e-6) : 0, s2 = Math.min(1, s * 1.35), l2 = Math.min(.8, Math.max(.55, l));
      const c = (1 - Math.abs(2 * l2 - 1)) * s2, h = dd ? (mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4) : 0, x2 = c * (1 - Math.abs(h % 2 - 1)), mm = l2 - c / 2;
      const q = [[c, x2, 0], [x2, c, 0], [0, c, x2], [0, x2, c], [x2, 0, c], [c, 0, x2]][Math.min(5, Math.floor(h))];
      const f = v => Math.min(NQ - 1, Math.max(0, Math.round((v + mm) * (NQ - 1))));
      out[m] = f(q[0]) * NQ * NQ + f(q[1]) * NQ + f(q[2]);
    }
    return out;
  }
  const binRgb = b => { const f = v => Math.round(v / (NQ - 1) * 255); return [f(Math.floor(b / (NQ * NQ))), f(Math.floor(b / NQ) % NQ), f(b % NQ)]; };
  const binCss = b => { const f = v => Math.round(v / (NQ - 1) * 255); return `rgb(${f(Math.floor(b / (NQ * NQ)))},${f(Math.floor(b / NQ) % NQ)},${f(b % NQ)})`; };
  async function analyse(src) {
    if (job) job.cancel = true;
    const my = job = { cancel: false };
    fps = P.fps;
    const scale = Math.min(1, (P.pts >= 2048 ? 400 : P.pts >= 1024 ? 320 : 240) / src.w, 260 / src.h);
    aw = Math.max(32, Math.round(src.w * scale)); ah = Math.max(32, Math.round(src.h * scale));
    ambH = Math.max(8, Math.round(AMB_W * ah / aw)); ambC.width = AMB_W; ambC.height = ambH;
    const n = Math.max(1, Math.min(Math.floor(Math.min(src.dur, P.sec) * fps), 720));
    const c = document.createElement('canvas'); c.width = aw; c.height = ah;
    const x = c.getContext('2d', { willReadFrequently: true });
    const out = [], th = [], am = [], tk = n <= 360 ? 2 : 3;
    $('vProg').hidden = false; $('b-vRe').disabled = true;
    for (let i = 0; i < n; i++) {
      if (my.cancel) break;
      await src.draw(i / fps, x, aw, ah);
      const d = x.getImageData(0, 0, aw, ah).data;
      let paths = trace(canny(d, aw, ah, P.thr), aw, ah, 6);
      if (paths.length > 600) paths = paths.slice(0, 600);
      paths = paths.map(q => smooth(q, 2));
      const groups = [];
      if (paths.length) {
        const parts = split(paths, P.groups), lens = parts.map(g => g.reduce((s, p) => s + p.length, 0)), tot = lens.reduce((a, b) => a + b, 0);
        parts.forEach((g, gi) => {
          // points for this group: its share of the budget, rounded down to a power of two
          let M = 64; while (M * 2 <= P.pts * 1.5 * lens[gi] / tot && M * 2 <= P.pts) M *= 2;
          const jr = joinResample(g, M);
          if (!jr) return;
          let mx = 0, mY = 0, cr = 0, cg = 0, cb = 0;
          for (let m = 0; m < M; m++) {
            mx += jr.xs[m]; mY += jr.ys[m];
            const o = (Math.min(ah - 1, Math.max(0, Math.round(jr.ys[m]))) * aw + Math.min(aw - 1, Math.max(0, Math.round(jr.xs[m])))) * 4;
            cr += d[o]; cg += d[o + 1]; cb += d[o + 2];
          }
          mx /= M; mY /= M;
          const bins = pointBins(d, jr.xs, jr.ys, M);
          for (let m = 0; m < M; m++) { jr.xs[m] -= mx; jr.ys[m] -= mY; }
          groups.push({ sp: spectrum(jr.xs, jr.ys), jump: jr.jump, mx, my: mY, col: vivid(cr / M, cg / M, cb / M), bins, rec: null, recN: -1, lp: null });
        });
      }
      out.push(groups);
      { const tc = document.createElement('canvas'); tc.width = Math.round(aw / tk); tc.height = Math.round(ah / tk); tc.getContext('2d').drawImage(c, 0, 0, tc.width, tc.height); th.push(tc); }
      ambX.drawImage(c, 0, 0, AMB_W, ambH); am.push(ambX.getImageData(0, 0, AMB_W, ambH));
      $('vProgBar').style.width = ((i + 1) / n * 100) + '%';
      $('vProgTxt').textContent = T('vAnalyzing', { i: i + 1, n });
      if (i === 0 || i % 2 === 1) await new Promise(r => setTimeout(r, 0));
      if (i === 0 && api.active('video')) { frames = out; thumbs = th; amb = am; gen++; }
    }
    if (job === my) job = null;
    $('vProg').hidden = true; $('b-vRe').disabled = false;
    if (my.cancel && !out.length) return;
    frames = out; thumbs = th; amb = am; t = 0; gen++; pending.clear(); everLoaded = true;
    setupBar(); setupAudio();
    if (!my.cancel && api.active('video')) toast(T('vReady'), true);
  }
  async function run(src) {
    source = src;
    stopAudio();
    try { await analyse(src); }
    catch (e) { console.error(e); $('vProg').hidden = true; toast(T('vErr')); }
  }

  // ---------- sound
  function setupAudio() {
    stopAudio();
    if (source && source.url) {
      au = document.createElement('video'); au.src = source.url; au.preload = 'auto'; au.playsInline = true;
      au.style.display = 'none'; document.body.appendChild(au);
      au.muted = !P.sound;
    }
  }
  function stopAudio() { if (au) { au.pause(); au.remove(); au.removeAttribute('src'); au = null; } }
  function actx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } return ac; }
  function sfx(kind, when) {
    const a = actx(); if (!a || a.state !== 'running') return;
    const t0 = a.currentTime + Math.max(0, when), g = a.createGain();
    g.connect(a.destination);
    if (kind === 'boing') {
      const o = a.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(420, t0); o.frequency.exponentialRampToValueAtTime(110, t0 + .18);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.35, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + .22);
      o.connect(g); o.start(t0); o.stop(t0 + .25);
    } else {
      const n = Math.floor(a.sampleRate * .05), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * .18));
      const s = a.createBufferSource(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      s.buffer = b; g.gain.value = .5; s.connect(f).connect(g); s.start(t0);
    }
  }
  function syncAudio(i, total) {
    if (!au) return false;
    au.muted = !P.sound;
    const rate = Math.max(.25, Math.min(4, P.speed));
    if (Math.abs(au.playbackRate - rate) > .01) au.playbackRate = rate;
    if (!playing || !api.active('video')) { if (!au.paused) au.pause(); return false; }
    if (au.paused) {
      if (Math.abs(au.currentTime - t) > .05) au.currentTime = t;
      const pr = au.play();
      if (pr && pr.catch) pr.catch(() => { if (!warned && P.sound) { warned = true; toast(T('vSndTap')); } });
      return false;
    }
    if (au.seeking) return true;
    // the sound is the master clock while it plays
    const at = au.currentTime;
    if (at >= total || au.ended) { au.currentTime = 0; t = 0; return true; }
    if (Math.abs(at - t) < 1) t = at; else au.currentTime = t;
    return true;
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
    if (v) { const a = actx(); if (a && a.state === 'suspended') a.resume(); }
    if (!v && au) au.pause();
  }
  function setSound(v) {
    P.sound = v;
    for (const id of ['v-snd', 'vMute']) { const b = $(id); b.setAttribute('aria-pressed', String(id === 'vMute' ? !v : v)); b.classList.toggle('on', id === 'v-snd' && v); }
    $('vMute').querySelector('use').setAttribute('href', v ? '#i-sound' : '#i-mute');
    if (au) au.muted = !v;
    if (v) { const a = actx(); if (a && a.state === 'suspended') a.resume(); }
  }
  const segPick = (id, k) => document.querySelectorAll(`#${id} button`).forEach(b => {
    b.onclick = () => { P[k] = b.dataset.v; document.querySelectorAll(`#${id} button`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
  });
  $('b-vid').onclick = () => $('f-vid').click();
  $('f-vid').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    actx(); // the file pick is a user gesture: unlock audio for later
    try { const src = await fileSource(f); if (source && source.url) URL.revokeObjectURL(source.url); await run(src); }
    catch (err) { console.warn(err); toast(T(err && err.message === 'hevc' ? 'vErrHevc' : 'vErr')); }
  };
  $('b-vidSample').onclick = () => { const a = actx(); if (a) a.resume(); run(sampleSource()); };
  $('vCancel').onclick = () => { if (job) job.cancel = true; };
  $('b-vRe').onclick = () => { if (source) run(source); };
  $('vPlay').onclick = () => api.setPlaying(!playing);
  $('vMute').onclick = () => setSound(!P.sound);
  $('v-snd').onclick = () => setSound(!P.sound);
  segPick('vBg', 'bg');
  $('vSeek').oninput = () => { t = +$('vSeek').value / fps + .001; api.fill($('vSeek')); if (au) au.currentTime = t; };
  const bind = (id, k, fmt, live) => {
    const r = $(id), o = $('o-' + id.slice(2));
    const u = () => { api.fill(r); if (o) o.value = fmt ? fmt(+r.value) : r.value; };
    r.addEventListener('input', () => { P[k] = +r.value; u(); });
    if (live) r.addEventListener('change', rerun);
    u();
  };
  // analysis settings take effect right away (a short pause lets several changes land together)
  let rt = 0;
  function rerun() { clearTimeout(rt); rt = setTimeout(() => { if (source) run(source); }, 350); }
  bind('r-vfps', 'fps', null, true); bind('r-vsec', 'sec', null, true); bind('r-vth', 'thr', null, true); bind('r-vspd', 'speed', v => v.toFixed(1) + '×'); bind('r-vgrp', 'groups', null, true);
  $('s-vpts').onchange = (e) => { P.pts = +e.target.value; rerun(); };

  // ---------- Laplace: fitted in a worker, frame by frame from the one on screen
  const pending = new Set();
  let worker = null, noWorker = false, inflight = 0;
  const lapK = () => Math.min(S.N, api.LAPMAX);
  function samples(g) {
    const M = g.sp.M, full = rebuild(g.sp, M), n = Math.min(128, M), st = M / n, xs = new Float64Array(n), ys = new Float64Array(n);
    for (let i = 0; i < n; i++) { xs[i] = full[2 * i * st]; ys[i] = full[2 * i * st + 1]; }
    return { xs, ys };
  }
  function store(r) {
    const g = frames[r.f] && frames[r.f][r.g];
    pending.delete(r.f + ':' + r.g);
    if (g && r.K === lapK()) g.lp = { K: r.K, fit: r.fit, mx: r.mx, my: r.my, recK: -1, rec: null };
  }
  function lapPump(i0) {
    const K = lapK();
    if (!worker && !noWorker) {
      try {
        worker = new Worker(new URL('./lapworker.js', import.meta.url), { type: 'module' });
        worker.onmessage = (e) => { inflight--; if (e.data.gen === gen) for (const r of e.data.out) store(r); };
        worker.onerror = () => { worker = null; noWorker = true; inflight = 0; pending.clear(); };
      } catch (e) { noWorker = true; }
    }
    if (inflight > 1) return;
    const jobs = [], F = frames.length, want = worker ? 8 : 1, t0 = performance.now();
    for (let d = 0; d < F && jobs.length < want; d++) {
      const f = (i0 + d) % F;
      frames[f].forEach((g, gi) => {
        if (jobs.length >= want || (g.lp && g.lp.K === K) || pending.has(f + ':' + gi)) return;
        jobs.push({ f, g: gi, K, ...samples(g) });
      });
    }
    if (!jobs.length) return;
    if (worker) { for (const j of jobs) pending.add(j.f + ':' + j.g); inflight++; worker.postMessage({ gen, jobs }); return; }
    for (const j of jobs) { if (performance.now() - t0 > 12) break; const { fit, mx, my } = lapFitPath((k) => [j.xs[k], j.ys[k]], j.xs.length, K, 128, 4); store({ f: j.f, g: j.g, K, fit, mx, my }); }
  }
  function lapLeft() {
    const K = lapK(); let n = 0;
    for (const f of frames) for (const g of f) if (!g.lp || g.lp.K !== K) n++;
    return n;
  }

  // ---------- drawing
  function drawAmbient(ctx, W, H, i) {
    const im = amb[i]; if (!im) return;
    ambX.putImageData(im, 0, 0);
    const s = Math.max(W / AMB_W, H / ambH);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = .9; ctx.drawImage(ambC, W / 2 - AMB_W * s / 2, H / 2 - ambH * s / 2, AMB_W * s, ambH * s);
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(4,6,14,.62)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  function draw(ctx, fdt, opts = {}) {
    const W = api.W, H = api.H;
    const total = frames.length / fps;
    if (frames.length && playing) {
      const synced = syncAudio(0, total);
      if (!synced) t += fdt * P.speed;
      if (t >= total) { t %= total; if (au) au.currentTime = t; }
      if (source && source.sample && P.sound && api.active('video')) {
        const a = lastT, b = t;
        const evs = b >= a ? source.events(a, b) : source.events(a, total).concat(source.events(-1e-9, b));
        if (b - a < .5) for (const [k] of evs) sfx(k, 0);
      }
    } else if (au && !au.paused) au.pause();
    lastT = t;
    const i = frames.length ? Math.min(frames.length - 1, Math.floor(t * fps)) : 0;
    if (opts.bg !== false && P.bg === 'amb' && amb.length) drawAmbient(ctx, W, H, i);
    else api.drawBg(ctx, W, H, opts);
    if (!frames.length) return;
    const s = Math.min(W * .94 / aw, (H - 76) * .96 / ah), ox = W / 2 - aw * s / 2, oy = (H - 60) / 2 - ah * s / 2;
    if (P.bg === 'orig' && thumbs[i] && opts.bg !== false) { ctx.save(); ctx.globalAlpha = .45; ctx.drawImage(thumbs[i], ox, oy, aw * s, ah * s); ctx.restore(); }
    const fr = frames[i], lapOn = S.basis === 'laplace', K = lapK(), N = api.effN();
    if (lapOn) lapPump(i);
    ctx.lineWidth = Math.max(1, S.lw * .8); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ph = ((t * fps) % 1) * TAU, glow = S.fx.glow;
    fr.forEach((g, gi) => {
      const M = g.sp.M, L = lapOn && g.lp && g.lp.K === K ? g.lp : null;
      const n = L ? Math.min(N, L.fit.terms.length) : Math.min(N, M);
      let r;
      if (L) {
        if (L.recK !== n || !L.rec || L.rec.length !== 2 * M) {
          L.rec = evalLap(L.fit, M, n);
          for (let m = 0; m < M; m++) { L.rec[2 * m] += L.mx; L.rec[2 * m + 1] += L.my; }
          L.recK = n;
        }
        r = L.rec;
      } else {
        if (g.recN !== n || !g.rec) { g.rec = rebuild(g.sp, n); g.recN = n; }
        r = g.rec;
      }
      const X = ox + g.mx * s, Y = oy + g.my * s;
      const mode = S.lineCol, col = mode === 'src' ? g.col : mode === 'multi' ? api.PAL[gi % api.PAL.length] : S.col.tr;
      if (glow) { ctx.shadowBlur = 12; ctx.shadowColor = col; }
      const segs = S.fx.rain ? 12 : 1;
      if (mode === 'src' && g.bins && !S.fx.rain) {
        // colour follows the picture: one batched path per colour bin
        const paths = new Map();
        for (let m = 0; m < M; m++) {
          if (g.jump[m]) continue;
          const k = ((m + 1) % M) * 2, b = g.bins[m];
          let p = paths.get(b); if (!p) paths.set(b, p = new Path2D());
          p.moveTo(X + r[2 * m] * s, Y + r[2 * m + 1] * s); p.lineTo(X + r[k] * s, Y + r[k + 1] * s);
        }
        for (const [b, p] of paths) { ctx.strokeStyle = binCss(b); ctx.stroke(p); }
      } else
      for (let q = 0; q < segs; q++) {
        const a = Math.floor(M * q / segs), b = Math.floor(M * (q + 1) / segs);
        ctx.beginPath(); ctx.moveTo(X + r[2 * a] * s, Y + r[2 * a + 1] * s);
        for (let m = a; m < b; m++) {
          const k = ((m + 1) % M) * 2;
          if (g.jump[m]) ctx.moveTo(X + r[k] * s, Y + r[k + 1] * s); else ctx.lineTo(X + r[k] * s, Y + r[k + 1] * s);
        }
        ctx.strokeStyle = S.fx.rain ? `hsl(${(q / segs * 360 + gi * 40 + i * 4) % 360},85%,62%)` : col;
        ctx.stroke();
      }
      if (glow) ctx.shadowBlur = 0;
      if (S.fx.circles || S.fx.dots) {
        const sp = g.sp, K = Math.max(1, Math.min(n, Math.round(S.cshow * (fr.length > 16 ? .2 : fr.length > 6 ? .45 : 1)))), u = ph / TAU;
        // circles: the set circle colour ('mono'), else the colour of what this chain is drawing right now
        let cc = api.rgb(S.col.ci);
        if (mode === 'src' && g.bins) { const q = binRgb(g.bins[Math.floor(ph / TAU * M) % M]); cc = [q[0], q[1], q[2], cc[3]]; }
        else if (mode === 'multi') { const q = api.rgb(col); cc = [q[0], q[1], q[2], cc[3]]; }
        const ca = cc[3], arm = api.lighten(cc, mode === 'mono' ? .4 : .2);
        let x = X, y = Y;
        if (L) { x += L.mx * s; y += L.my * s; }
        let hot = null; const jx = [], jy = [], jr = [], tail = K < n ? new Path2D() : null; let sx = 0, sy = 0;
        for (let k = 0; k < n; k++) {
          let nx, ny, rad;
          if (L) {
            const q = L.fit.terms[k], e = Math.exp(q.sr * u), a = q.si * u, co = Math.cos(a) * e, si = Math.sin(a) * e;
            nx = x + (q.cr * co - q.ci * si) * s; ny = y + (q.cr * si + q.ci * co) * s; rad = q.amp * e * s;
          } else {
            const a = sp.F[k] * ph, co = Math.cos(a), si = Math.sin(a);
            nx = x + (sp.R[k] * co - sp.I[k] * si) * s; ny = y + (sp.R[k] * si + sp.I[k] * co) * s; rad = sp.A[k] * s;
          }
          if (k === api.hi) hot = [x, y, nx, ny, rad];
          if (k < K) { jx.push(x); jy.push(y); jr.push(rad); }
          else if (tail) { if (k === K) { tail.moveTo(x, y); sx = x; sy = y; } tail.lineTo(nx, ny); }
          x = nx; y = ny;
        }
        ctx.save(); ctx.lineCap = 'round';
        const cp = [], ap = [], dp = []; for (let q = 0; q < api.NB; q++) { cp.push(new Path2D()); ap.push(new Path2D()); dp.push(new Path2D()); }
        for (let k = 0; k < K; k++) {
          const bb = api.bOf(k, K), ex = k + 1 < K ? jx[k + 1] : K < n ? sx : x, ey = k + 1 < K ? jy[k + 1] : K < n ? sy : y;
          if (S.fx.circles && jr[k] >= 1.6) { cp[bb].moveTo(jx[k] + jr[k], jy[k]); cp[bb].arc(jx[k], jy[k], jr[k], 0, TAU); }
          if (S.fx.circles) { ap[bb].moveTo(jx[k], jy[k]); ap[bb].lineTo(ex, ey); }
          if (S.fx.dots) { dp[bb].moveTo(jx[k] + 2, jy[k]); dp[bb].arc(jx[k], jy[k], api.bStyle(bb, K).dr, 0, TAU); }
        }
        for (let q = 0; q < api.NB; q++) { const st = api.bStyle(q, K); ctx.lineWidth = st.cw; ctx.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${st.ca * ca})`; ctx.stroke(cp[q]); }
        if (tail && S.fx.circles) { ctx.lineWidth = .9; ctx.strokeStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.4 * ca})`; ctx.stroke(tail); }
        for (let q = 0; q < api.NB; q++) {
          const st = api.bStyle(q, K), col = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},`;
          ctx.lineWidth = st.aw; ctx.strokeStyle = col + st.aa * ca + ')'; ctx.stroke(ap[q]); ctx.fillStyle = col + .9 * ca + ')'; ctx.fill(dp[q]);
        }
        if (S.fx.dots) {
          ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fillStyle = `rgba(${arm[0] | 0},${arm[1] | 0},${arm[2] | 0},${.16 * ca})`; ctx.fill();
          ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
        }
        ctx.restore();
        if (hot) api.drawHot(ctx, hot);
      }
    });
    if (!$('vbar').hidden && document.activeElement !== $('vSeek')) {
      const sk = $('vSeek'); if (+sk.value !== i) { sk.value = i; api.fill(sk); }
      const tt = `${(i / fps).toFixed(1)} / ${total.toFixed(1)}s`;
      if ($('vTime').textContent !== tt) $('vTime').textContent = tt;
    }
  }

  /** the biggest chain of the frame on screen, for the strip of circles */
  function bigChain() {
    if (!frames.length) return null;
    const fr = frames[Math.min(frames.length - 1, Math.floor(t * fps))]; if (!fr || !fr.length) return null;
    let g = fr[0]; for (const q of fr) if (q.sp.A[0] > g.sp.A[0]) g = q;
    const ph = ((t * fps) % 1) * TAU, sp = g.sp, L = S.basis === 'laplace' && g.lp && g.lp.K === lapK() ? g.lp.fit.terms : null;
    if (L) return { n: L.length, amp: i => L[i].amp, ang: i => Math.atan2(L[i].ci, L[i].cr) + L[i].si * ph / TAU, k: i => L[i].si / TAU };
    return { n: sp.M, amp: i => sp.A[i], ang: i => Math.atan2(sp.I[i], sp.R[i]) + sp.F[i] * ph, k: i => sp.F[i] };
  }
  function exportSvg() {
    if (!frames.length) return null;
    const W = api.W, H = api.H, i = Math.min(frames.length - 1, Math.floor(lastT * fps)), s = Math.min(W * .94 / aw, (H - 76) * .96 / ah), ox = W / 2 - aw * s / 2, oy = (H - 60) / 2 - ah * s / 2, N = api.effN(), f = x => Math.round(x * 10) / 10, out = [];
    frames[i].forEach((g, gi) => {
      const M = g.sp.M, n = Math.min(N, M); if (g.recN !== n || !g.rec) { g.rec = rebuild(g.sp, n); g.recN = n; }
      const r = g.rec, X = ox + g.mx * s, Y = oy + g.my * s, bins = new Map(), mode = S.lineCol, base = mode === 'src' ? g.col : mode === 'multi' ? api.PAL[gi % api.PAL.length] : S.col.tr;
      for (let m = 0; m < M; m++) {
        if (g.jump[m]) continue;
        const k = ((m + 1) % M) * 2, key = mode === 'src' && g.bins ? binCss(g.bins[m]) : base;
        let d = bins.get(key); if (!d) bins.set(key, d = []);
        d.push(`M${f(X + r[2 * m] * s)} ${f(Y + r[2 * m + 1] * s)}L${f(X + r[k] * s)} ${f(Y + r[k + 1] * s)}`);
      }
      for (const [c, d] of bins) out.push(`<path d="${d.join('')}" stroke="${c}"/>`);
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W)}" height="${Math.round(H)}" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}"><rect width="100%" height="100%" fill="${S.col.bg}"/><g fill="none" stroke-width="${Math.max(1, S.lw * .8)}" stroke-linecap="round">${out.join('')}</g></svg>`;
  }

  return {
    draw, exportSvg, chain: bigChain,
    activate() { setupBar(); api.heroVisible(false); const a = actx(); if (a && a.state === 'suspended') a.resume().catch(() => {}); if (!everLoaded && !job) run(sampleSource()); },
    deactivate() { $('vbar').hidden = true; if (au) au.pause(); },
    setN() { pending.clear(); gen++; },
    canReveal() { return !!frames.length; },
    setPlaying: setPlay,
    restart() { t = 0; lastT = 0; if (au) au.currentTime = 0; },
    seconds() { return frames.length ? Math.min(30, frames.length / fps / P.speed) : 3; },
    down() { if (frames.length) api.setPlaying(!playing); },
    status() {
      if (!frames.length) return '';
      const f = frames[Math.min(frames.length - 1, Math.floor(t * fps))] || [];
      if (S.basis === 'laplace') { const left = lapLeft(); return `${frames.length} ${T('stFrames')} · ${f.length} ${T('stGroups')} · ${Math.min(api.effN(), lapK())} ${T('stSpirals')}${left ? ' · ' + T('stLapCalc', { n: left }) : ''}`; }
      return `${frames.length} ${T('stFrames')} · ${f.length} ${T('stGroups')} · ${api.effN()} ${T('stCircles')}`;
    },
  };
}
