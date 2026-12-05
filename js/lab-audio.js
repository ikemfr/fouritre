// Audio lab: short-time Fourier transform, keep only the strongest components or an MP3-like
// simplification (cut high frequencies and quiet components), then listen A/B.
import { fft } from './fourier.js';
import { CMAP, slider, bindSlider, segButtons } from './lab.js';

const STR = {
  laExpl: ['音を短い区間に区切り、区間ごとにフーリエ変換して「どの高さの音がどれだけ鳴っているか」に分けます。MP3やAACは、聞こえにくい成分を削ってデータを小さくします。', 'Sound is cut into short slices and each slice is Fourier-transformed into "which pitches are playing, and how loud". MP3 and AAC shrink files by dropping parts you can barely hear.', 'El sonido se corta en trozos breves y cada uno se transforma con Fourier en «qué tonos suenan y con qué volumen». MP3 y AAC reducen el tamaño quitando lo que apenas se oye.', 'O som é cortado em pedaços curtos e cada um é transformado por Fourier em "quais notas tocam e com que volume". MP3 e AAC reduzem o arquivo tirando o que mal se ouve.', '把声音切成很短的片段，对每段做傅里叶变换，分解成"哪些音高、各有多响"。MP3 和 AAC 通过删掉几乎听不到的成分来减小数据量。'],
  laPick: ['音声ファイルを選ぶ', 'Choose audio file', 'Elegir audio', 'Escolher áudio', '选择音频文件'],
  laSample: ['サンプルの曲', 'Sample tune', 'Melodía de ejemplo', 'Música de exemplo', '示例乐曲'],
  laPlayO: ['元の音', 'Original', 'Original', 'Original', '原声'],
  laPlayP: ['加工後の音', 'Processed', 'Procesado', 'Processado', '处理后'],
  laStop: ['停止', 'Stop', 'Detener', 'Parar', '停止'],
  laTop: ['強い成分だけ残す', 'Strongest only', 'Solo lo más fuerte', 'Só o mais forte', '只留最强成分'],
  laMp3: ['MP3風に圧縮', 'MP3-style', 'Estilo MP3', 'Estilo MP3', 'MP3 风格压缩'],
  laFilt: ['高い音・低い音を切る', 'Cut highs / lows', 'Cortar agudos / graves', 'Cortar agudos / graves', '切掉高音 / 低音'],
  laK: ['1区間に残す成分の数', 'Components kept per slice', 'Componentes por trozo', 'Componentes por pedaço', '每段保留的成分数'],
  laKH: ['数個だけでも、メロディーはちゃんと聞き取れます', 'Even a handful keeps the melody recognisable', 'Con unos pocos la melodía se reconoce', 'Com poucos a melodia ainda é reconhecível', '只留几个成分，旋律也能听出来'],
  laBr: ['ビットレート（目安）', 'Bit rate (approx.)', 'Tasa de bits (aprox.)', 'Taxa de bits (aprox.)', '码率（参考）'],
  laBrH: ['MP3の考え方（高い音と、大きな音に隠れる小さな音を削る）を簡略化した再現です。本物のMP3エンコードではありません。', 'A simplified take on the MP3 idea (drop very high sounds and quiet sounds hidden by loud ones). Not a real MP3 encoder.', 'Versión simplificada de la idea de MP3 (quitar agudos y sonidos tapados por otros más fuertes). No es un codificador MP3 real.', 'Versão simplificada da ideia do MP3 (tirar agudos e sons escondidos pelos mais altos). Não é um codificador MP3 real.', '这是对 MP3 思路（删掉很高的音和被大音量掩盖的小音）的简化再现，并非真正的 MP3 编码。'],
  laLow: ['これより高い音を消す', 'Remove above', 'Quitar por encima de', 'Remover acima de', '去掉高于此的音'],
  laHigh: ['これより低い音を消す', 'Remove below', 'Quitar por debajo de', 'Remover abaixo de', '去掉低于此的音'],
  laSpecO: ['元の音のスペクトログラム', 'Original spectrogram', 'Espectrograma original', 'Espectrograma original', '原声的频谱图'],
  laSpecP: ['加工後のスペクトログラム', 'Processed spectrogram', 'Espectrograma procesado', 'Espectrograma processado', '处理后的频谱图'],
  laAxis: ['横：時間　縦：音の高さ　明るさ：音の大きさ', 'Across: time · Up: pitch · Brightness: loudness', 'Horizontal: tiempo · Vertical: tono · Brillo: volumen', 'Horizontal: tempo · Vertical: altura · Brilho: volume', '横：时间　纵：音高　亮度：响度'],
  laKept: ['残った成分', 'Components kept', 'Componentes conservados', 'Componentes mantidos', '保留的成分'],
  laSave: ['加工後の音を保存（WAV）', 'Save processed (WAV)', 'Guardar procesado (WAV)', 'Salvar processado (WAV)', '保存处理后的音频（WAV）'],
  laErr: ['この音声は読み込めませんでした', 'Could not read this audio', 'No se pudo leer el audio', 'Não foi possível ler o áudio', '无法读取此音频'],
  laLen: ['最初の {s} 秒を使います', 'Using the first {s} s', 'Se usan los primeros {s} s', 'Usando os primeiros {s} s', '使用前 {s} 秒'],
  laVol: ['音量に注意してください', 'Mind the volume', 'Cuidado con el volumen', 'Cuidado com o volume', '请注意音量'],
};

export function mount(view, side, api) {
  api.i18n.add(STR);
  const { T, S } = api;
  const NF = 2048, HOP = 1024, MAXS = () => (S.ui === 'pro' ? 60 : 30);
  const P = { mode: 'top', k: 12, br: 64, lo: 8000, hi: 0 };
  let ac = null, rate = 44100, x = null, frames = null, proc = null, node = null, playing = null, t0 = 0, raf = 0, pend = 0;
  const win = new Float64Array(NF);
  const BR = [8, 16, 32, 64, 128, 192, 320];
  const kOf = (v) => Math.max(1, Math.round(Math.pow(1025, v / 1000)));
  for (let i = 0; i < NF; i++) win[i] = Math.sqrt(.5 - .5 * Math.cos(2 * Math.PI * i / NF)); // sqrt-Hann, 50% overlap -> perfect rebuild

  view.innerHTML = `
    <div class="ab" style="max-width:520px">
      <button class="btn" type="button" id="aPO"><svg class="i"><use href="#i-play"/></svg><span data-i="laPlayO"></span></button>
      <button class="btn pri" type="button" id="aPP"><svg class="i"><use href="#i-play"/></svg><span data-i="laPlayP"></span></button>
    </div>
    <small data-i="laVol"></small>
    <figure><figcaption><b data-i="laSpecO"></b><span data-i="laAxis"></span></figcaption><canvas id="aSO" width="900" height="260"></canvas></figure>
    <figure><figcaption><b data-i="laSpecP"></b><span id="aLen"></span></figcaption><canvas id="aSP" width="900" height="260"></canvas></figure>`;
  side.innerHTML = `
    <p class="expl" data-i="laExpl"></p>
    <div class="ab"><button class="btn" type="button" id="aPick"><span data-i="laPick"></span></button><button class="btn" type="button" id="aSmp"><span data-i="laSample"></span></button></div>
    <input type="file" id="aFile" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" hidden>
    <div class="seg2" id="aMode"><button type="button" data-v="top" aria-pressed="true"><span data-i="laTop"></span></button><button type="button" data-v="mp3" aria-pressed="false"><span data-i="laMp3"></span></button><button type="button" class="adv" data-v="filt" aria-pressed="false"><span data-i="laFilt"></span></button></div>
    <div id="aTop">${slider('ak', 'laK', 0, 1000, 1, 360, null, 'laKH')}</div>
    <div id="aMp3" hidden>${slider('abr', 'laBr', 0, 6, 1, 3, v => BR[v] + ' kbps', 'laBrH')}</div>
    <div id="aFlt" hidden>${slider('alo', 'laLow', 200, 20000, 100, P.lo, v => v + ' Hz')}${slider('ahi', 'laHigh', 0, 4000, 20, P.hi, v => v + ' Hz')}</div>
    <div class="kv" id="aStats"></div>
    <button class="btn adv" type="button" id="aSave"><svg class="i"><use href="#i-dl"/></svg><span data-i="laSave"></span></button>
    <p class="note" data-i="localOnly"></p>`;
  const $ = (id) => view.querySelector('#' + id) || side.querySelector('#' + id);
  $('o_ak').value = kOf(360); P.k = kOf(360);

  function ctx() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; }
  // ---------- sources
  function sample() {
    rate = 44100; const secs = 8, n = rate * secs, y = new Float32Array(n);
    const mel = [0, 4, 7, 12, 11, 7, 4, 2, 0, 4, 7, 9, 7, 4, 2, 0], bass = [0, 0, -5, -5, -3, -3, -7, -7];
    const note = (f, s, d, amp, harm) => { const a = Math.floor(s * rate), b = Math.min(n, a + Math.floor(d * rate)); for (let i = a; i < b; i++) { const t = (i - a) / rate, env = Math.min(1, t * 60) * Math.exp(-t * 3.2); let v = 0; for (let h = 1; h <= harm; h++) v += Math.sin(2 * Math.PI * f * h * t) / (h * h * .6 + .4); y[i] += amp * env * v; } };
    mel.forEach((m, i) => note(440 * Math.pow(2, m / 12), i * .5, .55, .22, 6));
    bass.forEach((m, i) => note(110 * Math.pow(2, m / 12), i, 1, .25, 3));
    for (let b = 0; b < 16; b++) { const a = Math.floor(b * .5 * rate); let seed = b * 999 + 1; for (let i = 0; i < 3000; i++) { seed = (seed * 16807) % 2147483647; y[a + 11025 + i] += (seed / 2147483647 - .5) * .35 * Math.exp(-i / 500); } }
    setSignal(y);
  }
  async function fromFile(f) {
    try {
      const buf = await f.arrayBuffer(), ab = await ctx().decodeAudioData(buf);
      rate = ab.sampleRate;
      const n = Math.min(ab.length, Math.floor(MAXS() * rate)), y = new Float32Array(n);
      for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) y[i] += d[i] / ab.numberOfChannels; }
      setSignal(y);
      if (ab.length > n) api.toast(T('laLen', { s: MAXS() }));
    } catch (e) { console.error(e); api.toast(T('laErr')); }
  }
  function setSignal(y) {
    stop();
    x = y;
    const nfr = Math.ceil((y.length + NF) / HOP) + 1;
    frames = [];
    for (let f = 0; f < nfr; f++) {
      const re = new Float64Array(NF), im = new Float64Array(NF), o = f * HOP - NF;
      for (let i = 0; i < NF; i++) { const j = o + i; re[i] = j >= 0 && j < y.length ? y[j] * win[i] : 0; }
      fft(re, im);
      frames.push([Float32Array.from(re), Float32Array.from(im)]);
    }
    spectro($('aSO'), frames.map(([re, im]) => mags(re, im)));
    $('aLen').textContent = (y.length / rate).toFixed(1) + ' s · ' + rate + ' Hz';
    run();
  }
  function mags(re, im) { const m = new Float32Array(NF / 2 + 1); for (let k = 0; k <= NF / 2; k++) m[k] = Math.hypot(re[k], im[k]); return m; }

  // ---------- processing
  function process() {
    if (!frames) return;
    const H2 = NF / 2, out = new Float32Array(x.length), keepAll = [];
    let kept = 0, total = 0;
    const cut = P.mode === 'mp3' ? [3000, 4500, 7000, 11000, 16000, 19000, 20000][BR.indexOf(P.br)] : 0;
    const dyn = P.mode === 'mp3' ? [22, 28, 36, 46, 58, 70, 90][BR.indexOf(P.br)] : 0;
    const qdb = P.mode === 'mp3' ? [6, 4.5, 3, 2, 1.2, .8, .3][BR.indexOf(P.br)] : 0;
    frames.forEach(([re0, im0], f) => {
      const m = mags(re0, im0), keep = new Uint8Array(H2 + 1);
      if (P.mode === 'top') {
        const idx = Array.from({ length: H2 + 1 }, (_, k) => k).sort((a, b) => m[b] - m[a]);
        for (let i = 0; i < Math.min(P.k, idx.length); i++) if (m[idx[i]] > 1e-6) keep[idx[i]] = 1;
      } else if (P.mode === 'mp3') {
        let mx = 0; for (let k = 0; k <= H2; k++) mx = Math.max(mx, m[k]);
        const floor = mx * Math.pow(10, -dyn / 20);
        for (let k = 0; k <= H2; k++) keep[k] = k * rate / NF <= cut && m[k] >= floor && m[k] > 1e-5 ? 1 : 0;
      } else {
        for (let k = 0; k <= H2; k++) { const fr = k * rate / NF; keep[k] = fr <= P.lo && fr >= P.hi ? 1 : 0; }
      }
      const re = new Float64Array(NF), im = new Float64Array(NF);
      for (let k = 0; k <= H2; k++) {
        if (!keep[k]) continue;
        let gr = re0[k], gi = im0[k];
        if (qdb) { const db = 20 * Math.log10(m[k]), q = Math.round(db / qdb) * qdb, g = Math.pow(10, (q - db) / 20); gr *= g; gi *= g; }
        re[k] = gr; im[k] = gi;
        if (k && k < H2) { re[NF - k] = gr; im[NF - k] = -gi; }
        kept++;
      }
      total += H2 + 1;
      keepAll.push(keep);
      fft(re, im, true);
      const o = f * HOP - NF;
      for (let i = 0; i < NF; i++) { const j = o + i; if (j >= 0 && j < out.length) out[j] += re[i] / NF * win[i]; }
    });
    let pk = 0; for (let i = 0; i < out.length; i++) pk = Math.max(pk, Math.abs(out[i]));
    if (pk > .98) for (let i = 0; i < out.length; i++) out[i] *= .98 / pk;
    proc = out;
    spectro($('aSP'), frames.map(([re, im], f) => { const m = mags(re, im), k = keepAll[f]; for (let i = 0; i < m.length; i++) if (!k[i]) m[i] = 0; return m; }));
    const rows = [['laKept', (kept / total * 100).toFixed(2) + '%']];
    $('aStats').innerHTML = rows.map(([k, v]) => `<span>${T(k)}</span><b>${v}</b>`).join('');
  }
  function run() { clearTimeout(pend); pend = setTimeout(() => { const was = playing; process(); if (was === 'p') play('p'); }, 120); }

  // ---------- drawing
  function spectro(cv, ms) {
    const W = cv.width, H = cv.height, g = cv.getContext('2d'), im = g.createImageData(W, H);
    const fmax = Math.min(rate / 2, 16000), kmax = Math.floor(fmax / rate * NF), fmin = 40;
    let mx = 1e-9; for (const m of ms) for (let k = 0; k < kmax; k++) mx = Math.max(mx, m[k]);
    for (let x0 = 0; x0 < W; x0++) {
      const m = ms[Math.min(ms.length - 1, Math.floor(x0 / W * ms.length))];
      for (let y = 0; y < H; y++) {
        const fr = fmin * Math.pow(fmax / fmin, 1 - y / H), k = Math.min(kmax, Math.round(fr / rate * NF));
        const db = 20 * Math.log10(m[k] / mx + 1e-9), v = Math.max(0, Math.min(255, Math.round((db + 80) / 80 * 255)));
        const o = (y * W + x0) * 4; im.data[o] = CMAP[v * 3]; im.data[o + 1] = CMAP[v * 3 + 1]; im.data[o + 2] = CMAP[v * 3 + 2]; im.data[o + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    cv._img = im;
  }
  function head() {
    for (const [id, which] of [['aSO', 'o'], ['aSP', 'p']]) {
      const cv = $(id), g = cv.getContext('2d');
      if (cv._img) g.putImageData(cv._img, 0, 0);
      if (playing === which) { const p = (ctx().currentTime - t0) / (x.length / rate), xx = p * cv.width; g.fillStyle = '#fff'; g.fillRect(xx, 0, 2, cv.height); }
    }
    if (playing) raf = requestAnimationFrame(head);
  }

  // ---------- playback
  function play(which) {
    if (!x) return;
    stop();
    const a = ctx(); a.resume();
    const data = which === 'o' ? x : proc, b = a.createBuffer(1, data.length, rate);
    b.copyToChannel(data, 0);
    node = a.createBufferSource(); node.buffer = b;
    const gain = a.createGain(); gain.gain.value = .8; node.connect(gain).connect(a.destination);
    node.onended = () => { if (node && node.buffer === b) { playing = null; setBtns(); head(); } };
    node.start(); t0 = a.currentTime; playing = which; setBtns(); head();
  }
  function stop() { if (node) { try { node.stop(); } catch (e) { /* already stopped */ } node = null; } playing = null; cancelAnimationFrame(raf); setBtns(); }
  function setBtns() {
    for (const [id, w, k] of [['aPO', 'o', 'laPlayO'], ['aPP', 'p', 'laPlayP']]) {
      const b = $(id); if (!b) continue;
      b.querySelector('use').setAttribute('href', playing === w ? '#i-pause' : '#i-play');
      b.querySelector('span').textContent = playing === w ? T('laStop') : T(k);
    }
  }
  function wav(data) {
    const n = data.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
    return new Blob([b], { type: 'audio/wav' });
  }

  // ---------- wiring
  segButtons(side, '#aMode button', v => { P.mode = v; $('aTop').hidden = v !== 'top'; $('aMp3').hidden = v !== 'mp3'; $('aFlt').hidden = v !== 'filt'; run(); });
  bindSlider(side, 'ak', kOf, v => { P.k = kOf(v); run(); }, api.fill);
  bindSlider(side, 'abr', v => BR[v] + ' kbps', v => { P.br = BR[v]; run(); }, api.fill);
  bindSlider(side, 'alo', v => v + ' Hz', v => { P.lo = v; run(); }, api.fill);
  bindSlider(side, 'ahi', v => v + ' Hz', v => { P.hi = v; run(); }, api.fill);
  $('aPO').onclick = () => (playing === 'o' ? stop() : play('o'));
  $('aPP').onclick = () => (playing === 'p' ? stop() : play('p'));
  $('aPick').onclick = () => $('aFile').click();
  $('aFile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) fromFile(f); };
  $('aSmp').onclick = sample;
  $('aSave').onclick = () => { if (!proc) return; const a = document.createElement('a'); a.href = URL.createObjectURL(wav(proc)); a.download = 'fouritre-sound.wav'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  sample();
  return { destroy() { stop(); clearTimeout(pend); if (ac) { ac.close(); ac = null; } }, refresh() { setBtns(); } };
}
