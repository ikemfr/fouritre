// Video mode: each frame's outlines are split into several groups, and every group is drawn by its own chain of circles
// (Fourier series). Frames are analysed by background workers; a group keeps its identity from frame to frame,
// so its circles go on turning calmly while the picture moves. The sound plays in sync and drives the clock.
import { TAU, rebuild } from './fourier.js';
import { evalLap, lapFitPath } from './laplace.js';
import { analyseFrame, follow, NQ } from './vframe.js';
import { createSound } from './vsound.js';

const SAMPLES = ['stage', 'run', 'aqua', 'hanabi', 'parade', 'clock', 'wave', 'shapes'], FIRST = 'run';

export function create(api) {
  const { S, T, toast } = api;
  const $ = (id) => document.getElementById(id);
  const P = { fps: 24, sec: 10, thr: 60, pts: api.isMobile() ? 4096 : 8192, speed: 1, groups: 32, bg: 'orig', sound: true };
  const AMB_W = 48;
  // frames: analysed so far, always without gaps from the start; plan: how many there will be
  let frames = [], thumbs = [], plan = 0, aw = 0, ah = 0, fps = 24, t = 0, ph = 0, playing = true, stalled = false, job = null, source = null;
  let everLoaded = false, gen = 0;
  let au = null, warned = false; // au: the media element of a real video
  const snd = createSound(), ambC = document.createElement('canvas'), ambX = ambC.getContext('2d', { willReadFrequently: false });
  const total = () => plan / fps;

  // ---------- sources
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
    return { w: v.videoWidth, h: v.videoHeight, dur, url, v, async draw(time, ctx, w, h) { await seek(v, Math.min(time, Math.max(0, dur - .05))); ctx.drawImage(v, 0, 0, w, h); } };
  }

  // ---------- analysis
  const POOL = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
  let crew = null, noCrew = false, agen = 0;
  const waitingFor = new Map(); // key -> { ok, no }
  function workers() {
    if (crew || noCrew) return crew;
    try {
      crew = Array.from({ length: POOL }, () => {
        const w = new Worker(new URL('./vidworker.js', import.meta.url), { type: 'module' }); w.load = 0;
        w.onmessage = ({ data }) => { w.load--; const k = data.gen + ':' + data.i, q = waitingFor.get(k); if (q) { waitingFor.delete(k); q.ok(data.groups); } };
        w.onerror = () => { crew = null; noCrew = true; for (const q of waitingFor.values()) q.redo(); waitingFor.clear(); };
        return w;
      });
    } catch (e) { noCrew = true; crew = null; }
    return crew;
  }
  const options = () => ({ thr: P.thr, pts: P.pts, groups: P.groups });
  /** Outline groups of one picture (ImageData), found in a worker if possible. */
  function groupsOf(im, i, opt) {
    const ws = workers(), here = () => analyseFrame(im.data, im.width, im.height, opt);
    if (!ws) return new Promise(r => setTimeout(() => r(here()), 0));
    const w = ws.reduce((a, b) => (b.load < a.load ? b : a)), g = agen; w.load++;
    return new Promise((ok) => {
      const px = im.data.slice().buffer; waitingFor.set(g + ':' + i, { ok, redo: () => ok(here()) });
      w.postMessage({ gen: g, i, px, w: im.width, h: im.height, opt }, [px]);
    });
  }
  const sizeFor = (w, h) => { const s = Math.min((P.pts >= 4096 ? 640 : P.pts >= 2048 ? 520 : P.pts >= 1024 ? 400 : 280) / w, 480 / h, 1); return [Math.max(32, Math.round(w * s)), Math.max(32, Math.round(h * s))]; };
  /** Go through a real video once at double speed and hand over every frame that is shown; the few that were missed are looked up afterwards. */
  async function playThrough(v, n, step, grab, my, room) {
    const got = new Uint8Array(n);
    if (v.requestVideoFrameCallback && n > 10) {
      await seek(v, 0); v.muted = true; v.playbackRate = 2;
      await new Promise((res) => {
        let last = -1, beat = performance.now(), over = false; const fin = () => { if (over) return; over = true; clearInterval(dog); v.pause(); res(); };
        const dog = setInterval(() => { if (my.cancel || performance.now() - beat > 1500) fin(); }, 200);
        const cb = async (now, md) => {
          if (over || my.cancel) return fin();
          beat = performance.now(); const i = Math.round(md.mediaTime / step);
          if (i < n && !got[i]) { for (let k = i - last <= 3 ? last + 1 : i; k <= i; k++) if (k >= 0 && !got[k]) { got[k] = 1; grab(k); } last = i; }
          if (i >= n - 1 || v.ended) return fin();
          if (room() < 0) { v.pause(); while (room() < POOL && !over) { beat = performance.now(); await new Promise(r => setTimeout(r, 8)); } v.requestVideoFrameCallback(cb); v.play().catch(fin); } else v.requestVideoFrameCallback(cb);
        };
        v.addEventListener('ended', fin, { once: true }); v.requestVideoFrameCallback(cb); v.play().catch(fin);
      });
      v.playbackRate = 1;
    }
    for (let i = 0; i < n && !my.cancel; i++) if (!got[i]) { while (room() < 0) await new Promise(r => setTimeout(r, 4)); await seek(v, Math.min(i * step + step * .3, Math.max(0, v.duration - .04) || i * step)); grab(i); }
  }
  async function analyse(src) {
    if (job) job.cancel = true;
    const my = job = { cancel: false }, opt = options();
    agen++; waitingFor.clear();
    const [w, h] = sizeFor(src.w, src.h), secs = Math.max(.1, src.sample ? src.dur : Math.min(src.dur, P.sec)), n = Math.max(1, Math.min(Math.round(secs * P.fps), 900)), step = secs / n;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    const out = [], th = [], early = new Map(), tk = (n <= 300 ? 2.4 : 3.6) * Math.max(1, w / 460); let sent = 0, back = 0, t0 = performance.now();
    $('vProg').hidden = false; $('b-vRe').disabled = true;
    const show = () => { $('vProgBar').style.width = (back / n * 100) + '%'; $('vProgTxt').textContent = T('vAnalyzing', { i: back, n }); };
    show();
    const swap = () => { // the first frame is there: from now on the new video is shown
      frames = out; thumbs = th; plan = n; fps = n / secs; aw = w; ah = h; t = 0; ph = 0; stalled = false; gen++; pending.clear(); picAt = -1; everLoaded = true; ambC.width = AMB_W; ambC.height = Math.max(8, Math.round(AMB_W * ah / aw));
      setupBar(); setupAudio();
    };
    let finish; const all = new Promise(r => { finish = r; });
    const grab = (i) => {
      if (src.v) { x.drawImage(src.v, 0, 0, w, h); const q = document.createElement('canvas'); q.width = Math.round(w / tk); q.height = Math.round(h / tk); q.getContext('2d').drawImage(c, 0, 0, q.width, q.height); th[i] = q; }
      else src.paint(i * step, x, w, h);
      sent++;
      groupsOf(x.getImageData(0, 0, w, h), i, opt).then((g) => {
        if (my.cancel) return finish();
        back++; early.set(i, g);
        while (early.has(out.length)) { const k = out.length, q = early.get(k); early.delete(k); out.push(follow(k ? out[k - 1] : null, q, Math.max(w, h))); if (k === 0) swap(); }
        show(); if (back === n) finish();
      });
    };
    const room = () => POOL * 2 - (sent - back);
    if (src.v) await playThrough(src.v, n, step, grab, my, room);
    else for (let i = 0; i < n && !my.cancel; i++) {
      while (room() <= 0 && !my.cancel) await new Promise(r => setTimeout(r, 3));
      grab(i); if (performance.now() - t0 > 12) { await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); }
    }
    if (!my.cancel) await all;
    if (job !== my) return;
    job = null; $('vProg').hidden = true; $('b-vRe').disabled = false;
    if (my.cancel && frames === out) { plan = Math.max(1, out.length); setupBar(); } // stopped early: keep what is there
    if (!my.cancel && api.active('video')) toast(T('vReady'), true);
  }
  let asked = null; // the sample or file that is being opened
  async function run(src, name = '') {
    const me = asked = { ctl: new AbortController() }, mark = (n, busy) => document.querySelectorAll('#v-samples [data-s]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.s === n)); b.classList.toggle('busy', b.dataset.s === busy); });
    if (src.load) {
      const was = source && source.name; mark(was, name); $('vProg').hidden = false; $('vProgBar').style.width = '0'; $('vProgTxt').textContent = T('m3Fetch');
      try { await src.load((p) => { if (asked !== me) return; $('vProgBar').style.width = p * 100 + '%'; $('vProgTxt').textContent = `${T('m3Fetch')} ${Math.floor(p * 100)}%`; const b = document.querySelector('#v-samples .busy'); if (b) b.style.setProperty('--p', p); }, me.ctl.signal); }
      catch (e) { if (asked !== me) return; asked = null; $('vProg').hidden = !job; mark(was); if (!me.ctl.signal.aborted) { console.warn(e); toast(T('m3FetchErr')); } if (!frames.length && !job) pick(FIRST); return; }
      if (asked !== me) return;
    }
    asked = null; mark(name); stopLive(true);
    if (source && source.url && source !== src) URL.revokeObjectURL(source.url);
    source = src; stopAudio();
    try { await analyse(src); }
    catch (e) { console.error(e); job = null; $('vProg').hidden = true; toast(T('vErr')); }
  }
  /** One of the painted samples. */
  async function pick(name) {
    if (asked) asked.ctl.abort();
    const { sceneSource } = await import('./scenes.js'); return run(sceneSource(name), name);
  }

  // ---------- camera: every picture is analysed on this device the moment it arrives
  let live = null;
  async function startLive(facing = 'user') {
    const md = navigator.mediaDevices; if (!md || !md.getUserMedia) { toast(T('camNone')); return; }
    if (asked) { asked.ctl.abort(); asked = null; }
    let stream; try { stream = await md.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); }
    catch (e) { toast(T(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'camDenied' : 'camNone')); return; }
    stopLive(true); if (job) { job.cancel = true; job = null; $('vProg').hidden = true; } stopAudio(); agen++; waitingFor.clear();
    const v = document.createElement('video'); hide(v); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = stream; document.body.appendChild(v); await v.play().catch(() => {});
    const set = stream.getVideoTracks()[0].getSettings ? stream.getVideoTracks()[0].getSettings() : {}, c = document.createElement('canvas');
    live = { v, stream, facing: set.facingMode || facing, mirror: (set.facingMode || facing) !== 'environment', c, x: c.getContext('2d', { willReadFrequently: true }), pic: document.createElement('canvas'), busy: false, last: 0, prev: null, n: 0 };
    stream.getVideoTracks()[0].addEventListener('ended', () => { if (live && live.stream === stream) stopLive(); });
    source = null; frames = []; plan = 1; fps = 24; t = 0; ph = 0; everLoaded = true; if (!playing) api.setPlaying(true);
    document.querySelectorAll('#v-samples [data-s]').forEach(b => b.setAttribute('aria-pressed', 'false')); $('b-vRe').disabled = true; setupBar(); api.closeSheet();
  }
  /** Turn the camera off. The last picture stays on the board, so it can still be saved. */
  function stopLive(quiet) {
    if (!live) return; const l = live; live = null; still = l.pic.width ? l.pic : null; l.stream.getTracks().forEach(q => q.stop()); l.v.srcObject = null; l.v.remove(); waiting = null; setupBar(); if (!quiet) toast(T('camOff'), true);
  }
  let still = null;
  function liveTick() {
    const l = live, now = performance.now(); if (!l || !playing || l.busy || waiting || l.v.readyState < 2 || !l.v.videoWidth || now - l.last < 38) return;
    const [w, h] = sizeFor(l.v.videoWidth, l.v.videoHeight), W0 = Math.min(1280, l.v.videoWidth), H0 = Math.round(W0 * l.v.videoHeight / l.v.videoWidth); l.last = now; l.busy = true;
    if (l.c.width !== w || l.c.height !== h) { l.c.width = w; l.c.height = h; l.prev = null; }
    const back = l.back && l.back.width === W0 && l.back.height === H0 ? l.back : Object.assign(document.createElement('canvas'), { width: W0, height: H0 }), bx = back.getContext('2d');
    bx.setTransform(l.mirror ? -1 : 1, 0, 0, 1, l.mirror ? W0 : 0, 0); bx.drawImage(l.v, 0, 0, W0, H0); l.x.drawImage(back, 0, 0, w, h);
    groupsOf(l.x.getImageData(0, 0, w, h), 'c' + l.n++, options()).then((g) => {
      if (live !== l) return; l.busy = false; const q = follow(l.prev, g, Math.max(w, h)); l.prev = q; q.show = () => { aw = w; ah = h; const old = l.pic; l.pic = back; l.back = old; ambC.width = AMB_W; ambC.height = Math.max(8, Math.round(AMB_W * h / w)); };
      const hand = S.basis === 'laplace' && q.length ? lapWorker() : null;
      if (hand) { const K = lapK(); waiting = { key: 'live' + liveKey++, groups: q }; hand.load++; hand.postMessage({ gen: waiting.key, jobs: q.map((e, gi) => ({ f: 0, g: gi, K, rounds: 3, ...samples(e) })) }); }
      else showLive(q);
    });
  }
  function showLive(q) { if (!live) return; q.show(); frames = [q]; gen++; pending.clear(); }

  // ---------- sound
  const hide = (v) => { v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; };
  function setupAudio() {
    stopAudio();
    if (source && source.url) { au = document.createElement('video'); hide(au); au.src = source.url; au.preload = 'auto'; au.playsInline = true; au.setAttribute('playsinline', ''); document.body.appendChild(au); au.muted = !P.sound; }
  }
  function stopAudio() { snd.hush(); if (au) { au.pause(); au.remove(); au.removeAttribute('src'); au.load(); au = null; } }
  /** Real video: its own clock leads while it plays. Returns false when the page has to count by itself. */
  function syncVideo(end) {
    if (!au) return false;
    au.muted = !P.sound || warned;
    const rate = Math.max(.25, Math.min(4, P.speed));
    if (Math.abs(au.playbackRate - rate) > .01) au.playbackRate = rate;
    if (!playing || stalled || !api.active('video')) { if (!au.paused) au.pause(); return false; }
    if (au.paused) {
      if (Math.abs(au.currentTime - t) > .05) au.currentTime = t;
      if (au.asking) return false; au.asking = true; const el = au;
      const pr = au.play(); if (pr && pr.then) pr.then(() => { el.asking = false; }, () => { setTimeout(() => { el.asking = false; }, 400); if (!warned && P.sound) { warned = true; toast(T('vSndTap')); } }); else el.asking = false; // sound needs a tap first: go on without it
      return false;
    }
    if (au.seeking) return true;
    const at = au.currentTime;
    if (at >= end || au.ended) { au.currentTime = 0; t = 0; return true; }
    if (Math.abs(at - t) < 1) t = at; else au.currentTime = t;
    return true;
  }
  function seekTo(x) { t = x; snd.hush(); if (au) au.currentTime = t; }

  // ---------- UI
  function setupBar() {
    const bar = $('vbar'), on = !!live;
    bar.hidden = !(api.active('video') && (frames.length || on));
    $('vSeek').max = Math.max(0, plan - 1); $('vSeek').hidden = on; $('vMute').hidden = on || !source; $('vFlip').hidden = $('vStop').hidden = !on; bar.classList.toggle('live', on);
    if (on) $('vTime').textContent = T('camLive'); $('b-cam').setAttribute('aria-pressed', String(on)); $('b-cam').classList.toggle('on', on);
  }
  function setPlay(v) {
    playing = v;
    const b = $('vPlay'), k = v ? 'pause' : 'play';
    b.querySelector('use').setAttribute('href', '#i-' + k); b.dataset.iAria = k; b.setAttribute('aria-label', T(k));
    if (v) { snd.wake(); warned = false; } else { snd.hush(); if (au) au.pause(); }
  }
  function setSound(v) {
    P.sound = v; warned = false;
    for (const id of ['v-snd', 'vMute']) { const b = $(id); b.setAttribute('aria-pressed', String(id === 'vMute' ? !v : v)); b.classList.toggle('on', id === 'v-snd' && v); }
    $('vMute').querySelector('use').setAttribute('href', v ? '#i-sound' : '#i-mute');
    if (au) au.muted = !v;
    if (v) snd.wake(); else snd.hush();
  }
  $('b-vid').onclick = () => $('f-vid').click();
  $('f-vid').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    snd.wake(); // choosing a file is a user gesture: unlock audio for later
    if (asked) asked.ctl.abort();
    try { await run(await fileSource(f)); }
    catch (err) { console.warn(err); toast(T(err && err.message === 'hevc' ? 'vErrHevc' : 'vErr')); }
  };
  $('v-samples').innerHTML = SAMPLES.map((k, i) => `<button type="button" data-s="${k}" aria-pressed="false"><i class="th" style="${api.thumb(i)}"></i><span data-i="vs_${k}"></span></button>`).join('');
  document.querySelectorAll('#v-samples [data-s]').forEach(b => { b.onclick = () => { snd.wake(); if (!playing) api.setPlaying(true); pick(b.dataset.s); if (api.isMobile()) api.closeSheet(); }; });
  $('b-cam').onclick = () => { if (live) stopLive(); else startLive(); };
  $('vFlip').onclick = () => { if (live) startLive(live.mirror ? 'environment' : 'user'); };
  $('vStop').onclick = () => stopLive();
  window.addEventListener('pagehide', () => stopLive(true));
  $('vCancel').onclick = () => { if (asked) asked.ctl.abort(); else if (job) job.cancel = true; };
  $('b-vRe').onclick = () => { if (source) run(source, source.name); };
  $('vPlay').onclick = () => api.setPlaying(!playing);
  $('vMute').onclick = () => setSound(!P.sound);
  $('v-snd').onclick = () => setSound(!P.sound);
  document.querySelectorAll('#vBg button').forEach(b => { b.onclick = () => { P.bg = b.dataset.v; document.querySelectorAll('#vBg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
  $('vSeek').oninput = () => { seekTo(Math.min(+$('vSeek').value, Math.max(0, frames.length - 1)) / fps + .001); api.fill($('vSeek')); };
  const bind = (id, k, fmt, again) => {
    const r = $(id), o = $('o-' + id.slice(2)); r.value = P[k];
    const u = () => { api.fill(r); if (o) o.value = fmt ? fmt(+r.value) : r.value; };
    r.addEventListener('input', () => { P[k] = +r.value; u(); });
    if (again) r.addEventListener('change', rerun);
    u();
  };
  // analysis settings take effect right away (a short pause lets several changes land together)
  let rt = 0;
  function rerun() { clearTimeout(rt); rt = setTimeout(() => { if (source) run(source, source.name); }, 350); }
  bind('r-vfps', 'fps', null, true); bind('r-vsec', 'sec', null, true); bind('r-vth', 'thr', null, true); bind('r-vspd', 'speed', v => v.toFixed(1) + '×'); bind('r-vgrp', 'groups', null, true);
  $('s-vpts').value = P.pts; $('s-vpts').onchange = (e) => { P.pts = +e.target.value; rerun(); };

  // ---------- Laplace: fitted in a worker, frame by frame from the one on screen
  const pending = new Set();
  let worker = null, noWorker = false; // worker: the crew of background workers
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
  let waiting = null, liveKey = 0;
  /** The least busy of the background workers (none: null). */
  function lapWorker() {
    if (!worker && !noWorker) {
      try {
        worker = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)) }, () => {
          const w = new Worker(new URL('./lapworker.js', import.meta.url), { type: 'module' }); w.load = 0;
          w.onmessage = (e) => {
            w.load--;
            if (waiting && e.data.gen === waiting.key) { const q = waiting; waiting = null; for (const r of e.data.out) q.groups[r.g].lp = { K: r.K, fit: r.fit, mx: r.mx, my: r.my, recK: -1, rec: null }; showLive(q.groups); }
            else if (e.data.gen === gen) for (const r of e.data.out) store(r);
          };
          w.onerror = () => { worker = null; noWorker = true; pending.clear(); if (waiting) { const q = waiting; waiting = null; showLive(q.groups); } };
          return w;
        });
      } catch (e) { worker = null; noWorker = true; }
    }
    return worker && worker.reduce((a, b) => (b.load < a.load ? b : a));
  }
  function lapPump(i0) {
    const K = lapK(), w = lapWorker();
    if (w && w.load > 1) return;
    const jobs = [], F = frames.length, want = w ? 12 : 1, t0 = performance.now();
    for (let d = 0; d < F && jobs.length < want; d++) {
      const f = (i0 + d) % F;
      frames[f].forEach((g, gi) => {
        if (jobs.length >= want || (g.lp && g.lp.K === K) || pending.has(f + ':' + gi)) return;
        jobs.push({ f, g: gi, K, ...samples(g) });
      });
    }
    if (!jobs.length) return;
    if (w) { for (const j of jobs) { pending.add(j.f + ':' + j.g); j.rounds = 3; } w.load++; w.postMessage({ gen, jobs }); return; }
    for (const j of jobs) { if (performance.now() - t0 > 12) break; const { fit, mx, my } = lapFitPath((k) => [j.xs[k], j.ys[k]], j.xs.length, K, 128, 4); store({ f: j.f, g: j.g, K, fit, mx, my }); }
  }
  function lapLeft() {
    const K = lapK(); let n = 0;
    for (const f of frames) for (const g of f) if (!g.lp || g.lp.K !== K) n++;
    return n;
  }

  // ---------- drawing
  const binRgb = b => { const f = v => Math.round(v / (NQ - 1) * 255); return [f(Math.floor(b / (NQ * NQ))), f(Math.floor(b / NQ) % NQ), f(b % NQ)]; };
  const binCss = b => { const q = binRgb(b); return `rgb(${q[0]},${q[1]},${q[2]})`; };
  const paper = document.createElement('canvas'), paperX = paper.getContext('2d'); let picAt = -1, cost = 0;
  /** The picture behind the lines, as sharp as the screen: the playing video itself, or the sample painted again in full size. */
  function picture(i, w) {
    if (live) return live.pic.width ? live.pic : null;
    if (!source) return still;
    if (source.paint) {
      const px = Math.max(240, Math.min(w, api.isMobile() ? 900 : 1400) * (cost > 30 ? .5 : 1)) | 0, py = Math.round(px * ah / aw);
      if (picAt !== i || Math.abs(paper.width - px) > 1) { if (paper.width !== px || paper.height !== py) { paper.width = px; paper.height = py; } const a = performance.now(); source.paint(i / fps, paperX, px, py); cost += (performance.now() - a - cost) * .12; picAt = i; }
      return paper;
    }
    if (au && au.readyState >= 2 && !au.seeking && Math.abs(au.currentTime - i / fps) < .2) return au;
    return thumbs[i] || null;
  }
  function drawAmbient(ctx, W, H, pic) {
    const h = ambC.height; ambX.drawImage(pic, 0, 0, AMB_W, h);
    const s = Math.max(W / AMB_W, H / h);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = .9; ctx.drawImage(ambC, W / 2 - AMB_W * s / 2, H / 2 - h * s / 2, AMB_W * s, h * s);
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(4,6,14,.62)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  /** Move time on by dt seconds. */
  function clock(dt) {
    if (live) { liveTick(); if (playing) ph = (ph + dt * TAU / S.dur) % TAU; return; }
    if (!frames.length) return;
    const end = total(), lead = frames.length / fps - t;
    if (frames.length < plan && job) { if (lead < .06) stalled = true; else if (lead > 1.2) stalled = false; } else stalled = false; // wait for the analysis
    if (!playing || stalled) { syncVideo(end); if (stalled) snd.hush(); return; }
    ph = (ph + dt * P.speed * TAU / S.dur) % TAU;
    if (syncVideo(end)) { /* t follows the video */ }
    else { const m = !au && P.sound && api.active('video') ? snd.music(source && source.notes, t, end, P.speed) : null; t = m == null ? t + dt * P.speed : m; }
    if (t >= end) { t %= end; if (au) au.currentTime = t; }
  }
  function draw(ctx, fdt, opts = {}) {
    const W = api.W, H = api.H;
    if (fdt) clock(fdt); else if (au && !playing && !au.paused) au.pause();
    const i = frames.length ? Math.min(frames.length - 1, Math.floor(t * fps + 1e-4)) : 0, s = aw ? Math.min(W * .96 / aw, (H - 70) * .97 / ah) : 1, ox = W / 2 - aw * s / 2, oy = (H - 60) / 2 - ah * s / 2;
    const pic = opts.bg !== false && P.bg !== 'theme' && frames.length ? picture(i, aw * s * (ctx.getTransform ? ctx.getTransform().a : 1)) : null;
    if (pic && P.bg === 'amb') drawAmbient(ctx, W, H, pic); else api.drawBg(ctx, W, H, opts);
    if (!frames.length) return;
    if (pic && P.bg === 'orig') { ctx.save(); ctx.fillStyle = '#0a0d18'; ctx.fillRect(ox, oy, aw * s, ah * s); ctx.globalAlpha = .22 + .48 * Math.min(1, Math.log(Math.max(1, api.effN())) / Math.log(160)) ** 1.5; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(pic, ox, oy, aw * s, ah * s); ctx.restore(); }
    const fr = frames[i], lapOn = S.basis === 'laplace', K = lapK(), N = api.effN();
    if (lapOn && !live) lapPump(i);
    ctx.lineWidth = pic && P.bg === 'orig' ? Math.max(1.1, S.lw * .85 * Math.min(1, s * aw / 960)) : Math.max(1.7, S.lw * .85 * Math.min(1, s * aw / 700)); // thinner on a small board, bolder without the picture ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const glow = S.fx.glow, big = fr.length > 8 ? fr.map(g => g.sp.A[0]).sort((a, b) => b - a)[7] : 0; // with many chains only the eight biggest show their circles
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
      const mode = S.lineCol, col = mode === 'src' ? g.col : mode === 'multi' ? api.PAL[g.id % api.PAL.length] : S.col.tr;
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
        ctx.strokeStyle = S.fx.rain ? `hsl(${(q / segs * 360 + g.id * 40 + i * 3) % 360},85%,62%)` : col;
        ctx.stroke();
      }
      if (glow) ctx.shadowBlur = 0;
      if ((S.fx.circles || S.fx.dots) && g.sp.A[0] >= big) {
        const sp = g.sp, K = Math.max(1, Math.min(n, Math.round(S.cshow * (fr.length > 6 ? .5 : 1)))), u = ph / TAU;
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
    if (!live && !$('vbar').hidden && document.activeElement !== $('vSeek')) {
      const sk = $('vSeek'); if (+sk.value !== i) { sk.value = i; api.fill(sk); }
      const tt = `${(i / fps).toFixed(1)} / ${total().toFixed(1)}s`;
      if ($('vTime').textContent !== tt) $('vTime').textContent = tt;
    }
  }

  /** the biggest chain of the frame on screen, for the strip of circles */
  function bigChain() {
    if (!frames.length) return null;
    const fr = frames[Math.min(frames.length - 1, Math.floor(t * fps))]; if (!fr || !fr.length) return null;
    let g = fr[0]; for (const q of fr) if (q.sp.A[0] > g.sp.A[0]) g = q;
    const sp = g.sp, L = S.basis === 'laplace' && g.lp && g.lp.K === lapK() ? g.lp.fit.terms : null;
    if (L) return { n: L.length, amp: i => L[i].amp, ang: i => Math.atan2(L[i].ci, L[i].cr) + L[i].si * ph / TAU, k: i => L[i].si / TAU };
    return { n: sp.M, amp: i => sp.A[i], ang: i => Math.atan2(sp.I[i], sp.R[i]) + sp.F[i] * ph, k: i => sp.F[i] };
  }
  function exportSvg() {
    if (!frames.length) return null;
    const W = api.W, H = api.H, i = Math.min(frames.length - 1, Math.floor(t * fps)), s = Math.min(W * .94 / aw, (H - 76) * .96 / ah), ox = W / 2 - aw * s / 2, oy = (H - 60) / 2 - ah * s / 2, N = api.effN(), f = x => Math.round(x * 10) / 10, out = [];
    frames[i].forEach((g) => {
      const M = g.sp.M, n = Math.min(N, M); if (g.recN !== n || !g.rec) { g.rec = rebuild(g.sp, n); g.recN = n; }
      const r = g.rec, X = ox + g.mx * s, Y = oy + g.my * s, bins = new Map(), mode = S.lineCol, base = mode === 'src' ? g.col : mode === 'multi' ? api.PAL[g.id % api.PAL.length] : S.col.tr;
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

  const me = {
    draw, exportSvg, chain: bigChain, sample: pick,
    activate() { setupBar(); api.heroVisible(false); snd.wake(); if (!everLoaded && !job) pick(FIRST); },
    deactivate() { $('vbar').hidden = true; snd.hush(); if (au) au.pause(); if (live) stopLive(true); },
    setN() { pending.clear(); gen++; },
    canReveal() { return !!frames.length; },
    setPlaying: setPlay,
    restart() { if (!live) seekTo(0); ph = 0; },
    /** sound for a recording */
    audioTracks() { return P.sound && !live && (au || (source && source.notes)) ? snd.tracks(au) : []; },
    seconds() { return live ? 8 : frames.length ? Math.min(60, total() / P.speed) : 3; },
    down() { if (frames.length) api.setPlaying(!playing); },
    info() { return { frames: frames.length, plan, fps, t, ph, live: !!live, sound: snd.on, job: !!job, ids: (frames[Math.min(frames.length - 1, Math.floor(t * fps))] || []).map(g => g.id) }; },
    seek(x) { seekTo(x); },
    status() {
      if (!frames.length) return '';
      const f = frames[Math.min(frames.length - 1, Math.floor(t * fps))] || [], n = live ? T('camLive') : `${plan} ${T('stFrames')}`;
      if (S.basis === 'laplace') { const left = live ? 0 : lapLeft(); return `${n} · ${f.length} ${T('stGroups')} · ${Math.min(api.effN(), lapK())} ${T('stSpirals')}${left ? ' · ' + T('stLapCalc', { n: left }) : ''}`; }
      return `${n} · ${f.length} ${T('stGroups')} · ${api.effN()} ${T('stCircles')}`;
    },
  };
  { const hook = () => { window.FouriTre.video = me; }; if (window.FouriTre) hook(); else setTimeout(hook, 0); }
  return me;
}
