// Bonus lab: the same signal seen through four mainstream frequency analyses.
import { fft } from './fourier.js';
import { CMAP, slider, bindSlider, segButtons } from './lab.js';

const N = 1024, FS = 1024; // 1 second at 1024 samples/s
const STR = {
  anIntro: ['同じ信号を、代表的な4つの周波数解析で見比べるおまけコーナーです。', 'A bonus corner: one signal, seen through four classic frequency analyses.', 'Rincón extra: una misma señal vista con cuatro análisis de frecuencia clásicos.', 'Cantinho extra: um mesmo sinal visto por quatro análises de frequência clássicas.', '彩蛋角：用四种经典的频率分析方法观察同一个信号。'],
  anSig: ['信号', 'Signal', 'Señal', 'Sinal', '信号'],
  sChirp: ['だんだん高く', 'Rising tone', 'Tono creciente', 'Tom crescente', '逐渐升高'],
  sTones: ['途中で変わる', 'Changes midway', 'Cambia a mitad', 'Muda no meio', '中途变化'],
  sDamp: ['減衰する振動', 'Fading ring', 'Oscilación amortiguada', 'Oscilação amortecida', '衰减振动'],
  sClick: ['クリック音入り', 'With clicks', 'Con clics', 'Com cliques', '带咔哒声'],
  sDraw: ['自分で描く', 'Draw your own', 'Dibuja la tuya', 'Desenhe o seu', '自己画'],
  anDrawH: ['上のグラフをなぞると信号を描けます', 'Drag on the graph above to draw a signal', 'Arrastra sobre la gráfica para dibujar la señal', 'Arraste no gráfico acima para desenhar o sinal', '在上方图表上拖动即可画出信号'],
  anMeth: ['解析方法', 'Method', 'Método', 'Método', '分析方法'],
  mFft: ['フーリエ変換', 'Fourier', 'Fourier', 'Fourier', '傅里叶变换'],
  mStft: ['短時間フーリエ', 'Short-time Fourier', 'Fourier de tiempo corto', 'Fourier de tempo curto', '短时傅里叶'],
  mWav: ['ウェーブレット', 'Wavelet', 'Ondícula', 'Wavelet', '小波'],
  mLap: ['ラプラス変換', 'Laplace', 'Laplace', 'Laplace', '拉普拉斯变换'],
  eFft: ['信号全体に「どの周波数がどれだけ含まれるか」を求めます。<b>得意：</b>含まれる周波数を正確に知る。<b>苦手：</b>その音が「いつ」鳴ったかは分からない。', 'Finds how much of each frequency the whole signal contains. <b>Good at:</b> exact frequencies. <b>Weak at:</b> telling <i>when</i> each one happened.', 'Calcula cuánto de cada frecuencia contiene toda la señal. <b>Bueno en:</b> frecuencias exactas. <b>Débil en:</b> saber <i>cuándo</i> sonó cada una.', 'Calcula quanto de cada frequência o sinal inteiro contém. <b>Bom em:</b> frequências exatas. <b>Fraco em:</b> dizer <i>quando</i> cada uma soou.', '求出整个信号中各频率的含量。<b>擅长：</b>精确知道有哪些频率。<b>不擅长：</b>不知道它们"何时"出现。'],
  eStft: ['短い窓をずらしながらフーリエ変換し、時間と周波数の地図（スペクトログラム）を作ります。<b>窓を短く</b>すると時間がくっきり、<b>長く</b>すると周波数がくっきり。両方同時には鋭くできません（不確定性）。', 'Fourier-transforms a short sliding window to map time against frequency (a spectrogram). A <b>short window</b> sharpens time, a <b>long one</b> sharpens frequency — never both at once (the uncertainty trade-off).', 'Aplica Fourier a una ventana corta que se desliza y crea un mapa tiempo-frecuencia (espectrograma). Una <b>ventana corta</b> afina el tiempo; una <b>larga</b>, la frecuencia; nunca ambas a la vez.', 'Aplica Fourier a uma janela curta deslizante e cria um mapa tempo-frequência (espectrograma). Uma <b>janela curta</b> afina o tempo; uma <b>longa</b>, a frequência; nunca as duas ao mesmo tempo.', '用一个滑动的短窗口做傅里叶变换，得到时间—频率地图（频谱图）。<b>窗口短</b>时间更清晰，<b>窗口长</b>频率更清晰，两者无法同时兼顾（不确定性）。'],
  eWav: ['伸び縮みする小さな波（ウェーブレット）を当てて調べます。高い音は短い波で、低い音は長い波で見るので、<b>クリックのような一瞬の変化</b>と<b>低い音</b>を両方とらえやすいのが特長です。画像圧縮の JPEG 2000 にも使われています。', 'Probes the signal with a small wave that stretches and shrinks. High pitches get short waves, low pitches long ones, so it catches <b>sudden clicks</b> and <b>low tones</b> alike. JPEG 2000 uses wavelets.', 'Sondea la señal con una pequeña onda que se estira y encoge. Los agudos usan ondas cortas y los graves largas, así capta <b>clics repentinos</b> y <b>tonos graves</b>. JPEG 2000 usa ondículas.', 'Sonda o sinal com uma pequena onda que estica e encolhe. Agudos usam ondas curtas e graves, longas, então capta <b>cliques súbitos</b> e <b>tons graves</b>. O JPEG 2000 usa wavelets.', '用可以伸缩的小波去探测信号。高音用短波、低音用长波，因此既能捕捉<b>瞬间的咔哒声</b>，也能看清<b>低音</b>。JPEG 2000 就使用了小波。'],
  eLap: ['フーリエ変換に「減衰の速さ σ」の軸を足した2次元の地図です。縦の線 σ=0 がちょうどフーリエ変換。左の斜線部は積分が収束しない領域で、その境目に明るい点（<b>極</b>）が現れます。「減衰する振動」では σ=−4・30 Hz に極が見えます。電気回路や制御で「安定かどうか」を調べるのに使われます。', 'Fourier plus an extra axis for decay rate σ, giving a 2D map. The vertical line σ = 0 is exactly the Fourier transform. In the hatched area the integral never settles; bright spots on its edge are <b>poles</b>. The fading ring has one at σ = −4, 30 Hz. Engineers use this to check whether circuits and controllers are stable.', 'Fourier más un eje extra para la tasa de decaimiento σ: un mapa 2D. La línea σ = 0 es justo la transformada de Fourier. En la zona rayada la integral no converge; los puntos brillantes en su borde son <b>polos</b>. La oscilación amortiguada tiene uno en σ = −4, 30 Hz. Se usa para ver si circuitos y controles son estables.', 'Fourier mais um eixo extra para a taxa de decaimento σ: um mapa 2D. A linha σ = 0 é exatamente a transformada de Fourier. Na área hachurada a integral não converge; pontos brilhantes na borda são <b>polos</b>. A oscilação amortecida tem um em σ = −4, 30 Hz. Serve para ver se circuitos e controles são estáveis.', '在傅里叶变换上再加一个"衰减速度 σ"的轴，得到二维地图。竖线 σ=0 正好就是傅里叶变换。斜线区域内积分不收敛，其边缘的亮点就是<b>极点</b>。"衰减振动"在 σ=−4、30 Hz 处有极点。常用于判断电路和控制系统是否稳定。'],
  pWin: ['窓の長さ', 'Window length', 'Longitud de ventana', 'Tamanho da janela', '窗口长度'],
  pCyc: ['波の長さ（山の数）', 'Wave length (cycles)', 'Longitud de onda (ciclos)', 'Comprimento (ciclos)', '小波长度（周期数）'],
  axTime: ['時間 →', 'time →', 'tiempo →', 'tempo →', '时间 →'],
  axFreq: ['周波数 →', 'frequency →', 'frecuencia →', 'frequência →', '频率 →'],
  axFreqU: ['↑ 周波数', '↑ frequency', '↑ frecuencia', '↑ frequência', '↑ 频率'],
  axSigma: ['σ（減衰）→', 'σ (decay) →', 'σ (decaimiento) →', 'σ (decaimento) →', 'σ（衰减）→'],
  axOmega: ['↑ ω（周波数）', '↑ ω (frequency)', '↑ ω (frecuencia)', '↑ ω (frequência)', '↑ ω（频率）'],
  axDiv: ['収束しない領域', 'does not converge', 'no converge', 'não converge', '不收敛区域'],
  axHere: ['σ=0：フーリエ変換', 'σ = 0: Fourier', 'σ = 0: Fourier', 'σ = 0: Fourier', 'σ=0：傅里叶变换'],
  anSigT: ['信号（1秒間）', 'Signal (1 second)', 'Señal (1 segundo)', 'Sinal (1 segundo)', '信号（1 秒）'],
  anResT: ['解析結果', 'Result', 'Resultado', 'Resultado', '分析结果'],
};

export function mount(view, side, api) {
  api.i18n.add(STR);
  const { T } = api;
  const P = { sig: 'chirp', m: 'stft', win: 128, cyc: 6 };
  let x = new Float64Array(N), drawing = false, lastI = -1, pend = 0;
  view.innerHTML = `
    <figure><figcaption><b data-i="anSigT"></b><span id="nDrawH" data-i="anDrawH" hidden></span></figcaption><canvas id="nSig" width="900" height="170" style="touch-action:none"></canvas></figure>
    <figure><figcaption><b data-i="anResT"></b><span id="nMeth"></span></figcaption><canvas id="nRes" width="900" height="360"></canvas></figure>`;
  side.innerHTML = `
    <p class="expl" data-i="anIntro"></p>
    <div class="fld"><span class="lab2" data-i="anSig"></span>
      <div class="seg2" id="nSigs" style="grid-auto-flow:row;grid-template-columns:1fr 1fr">
        <button type="button" data-v="chirp" aria-pressed="true"><span data-i="sChirp"></span></button><button type="button" data-v="tones" aria-pressed="false"><span data-i="sTones"></span></button>
        <button type="button" data-v="damp" aria-pressed="false"><span data-i="sDamp"></span></button><button type="button" data-v="click" aria-pressed="false"><span data-i="sClick"></span></button>
        <button type="button" data-v="draw" aria-pressed="false"><span data-i="sDraw"></span></button></div></div>
    <div class="fld"><span class="lab2" data-i="anMeth"></span>
      <div class="seg2" id="nMs" style="grid-auto-flow:row;grid-template-columns:1fr 1fr">
        <button type="button" data-v="fft" aria-pressed="false"><span data-i="mFft"></span></button><button type="button" data-v="stft" aria-pressed="true"><span data-i="mStft"></span></button>
        <button type="button" data-v="wav" aria-pressed="false"><span data-i="mWav"></span></button><button type="button" data-v="lap" aria-pressed="false"><span data-i="mLap"></span></button></div></div>
    <p class="expl" id="nExpl"></p>
    <div id="nWin">${slider('nw', 'pWin', 4, 9, 1, 7, v => (2 ** v) + ' ms')}</div>
    <div id="nCyc" hidden>${slider('nc', 'pCyc', 3, 14, 1, 6)}</div>`;
  const $ = (id) => view.querySelector('#' + id) || side.querySelector('#' + id);

  const val1 = (k, t) => k === 'chirp' ? Math.sin(2 * Math.PI * (6 * t + 70 * t * t))
    : k === 'tones' ? (t < .5 ? Math.sin(2 * Math.PI * 24 * t) : Math.sin(2 * Math.PI * 96 * t))
      : k === 'damp' ? Math.exp(-4 * t) * Math.sin(2 * Math.PI * 30 * t)
        : .6 * Math.sin(2 * Math.PI * 12 * t) + ([.2, .45, .7].some(c => Math.abs((t % 1) - c) < .004) ? 1.4 : 0);
  function makeSignal(k) {
    if (k !== 'draw') for (let i = 0; i < N; i++) x[i] = val1(k, i / FS);
    else if (!x.some(v => v)) for (let i = 0; i < N; i++) x[i] = .6 * Math.sin(2 * Math.PI * 5 * i / FS);
  }
  function drawSig() {
    const c = $('nSig'), g = c.getContext('2d'), W = c.width, H = c.height;
    g.fillStyle = '#060912'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(150,168,220,.18)'; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    g.strokeStyle = '#f5c451'; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i < N; i++) { const px = i / (N - 1) * W, py = H / 2 - x[i] / 1.6 * (H / 2 - 6); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  let sc = 1;
  const F = (px, w = 400) => `${w} ${Math.round(px * sc)}px Inter, system-ui, sans-serif`;
  function heat(g, W, H, cols, rows, val, lo, hi) {
    const im = g.createImageData(cols, rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = Math.max(0, Math.min(255, Math.round((val(c, r) - lo) / (hi - lo) * 255))), o = (r * cols + c) * 4;
      im.data[o] = CMAP[v * 3]; im.data[o + 1] = CMAP[v * 3 + 1]; im.data[o + 2] = CMAP[v * 3 + 2]; im.data[o + 3] = 255;
    }
    const tc = document.createElement('canvas'); tc.width = cols; tc.height = rows; tc.getContext('2d').putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(tc, 0, 0, W, H);
  }
  function labels(g, W, H, bottom, left) {
    g.font = F(13); g.fillStyle = 'rgba(238,241,248,.85)';
    g.textAlign = 'right'; g.fillText(bottom, W - 8 * sc, H - 8 * sc); g.textAlign = 'left'; g.fillText(left, 8 * sc, 18 * sc);
  }
  function analyse() {
    const c = $('nRes'), g = c.getContext('2d'), W = c.width, H = c.height;
    sc = Math.min(2.6, Math.max(1, W / (c.clientWidth || W)));
    g.fillStyle = '#060912'; g.fillRect(0, 0, W, H);
    $('nExpl').innerHTML = T({ fft: 'eFft', stft: 'eStft', wav: 'eWav', lap: 'eLap' }[P.m]);
    $('nMeth').textContent = T({ fft: 'mFft', stft: 'mStft', wav: 'mWav', lap: 'mLap' }[P.m]);
    $('nWin').hidden = P.m !== 'stft'; $('nCyc').hidden = P.m !== 'wav';
    const FMAX = 160;
    if (P.m === 'fft') {
      const re = Float64Array.from(x), im = new Float64Array(N); fft(re, im);
      const kmax = FMAX; let mx = 1e-9; const m = []; for (let k = 0; k <= kmax; k++) { m.push(Math.hypot(re[k], im[k])); mx = Math.max(mx, m[k]); }
      g.fillStyle = '#6d8cff';
      for (let k = 0; k <= kmax; k++) { const h = m[k] / mx * (H - 30 * sc - 30); g.fillRect(k / kmax * W, H - 20 * sc - h, Math.max(2, W / kmax - 1), h); }
      g.fillStyle = 'rgba(238,241,248,.6)'; g.font = F(12);
      for (let f = 0; f <= FMAX; f += sc > 1.5 ? 40 : 20) g.fillText(f + ' Hz', f / FMAX * W + 2, H - 4 * sc);
      g.font = F(13); g.fillStyle = 'rgba(238,241,248,.85)'; g.textAlign = 'right'; g.fillText(T('axFreq'), W - 8 * sc, 20 * sc); g.textAlign = 'left';
    } else if (P.m === 'stft') {
      const L = P.win, hop = Math.max(2, L / 8), cols = Math.floor((N - L) / hop) + 1, spec = [], w = Array.from({ length: L }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / L));
      const kmax = Math.round(FMAX / FS * L);
      let mx = 1e-9;
      for (let cI = 0; cI < cols; cI++) { const re = new Float64Array(L), im = new Float64Array(L); for (let i = 0; i < L; i++) re[i] = x[cI * hop + i] * w[i]; fft(re, im); const m = []; for (let k = 0; k <= kmax; k++) { m.push(Math.hypot(re[k], im[k])); mx = Math.max(mx, m[k]); } spec.push(m); }
      heat(g, W, H, cols, Math.max(2, kmax + 1), (cc, r) => 20 * Math.log10(spec[cc][kmax - r] / mx + 1e-6), -50, 0);
      labels(g, W, H, T('axTime'), T('axFreqU'));
    } else if (P.m === 'wav') {
      const re = Float64Array.from(x), im = new Float64Array(N); fft(re, im);
      const rows = 120, fmin = 2, w0 = P.cyc, out = [];
      let mx = 1e-9;
      for (let r = 0; r < rows; r++) {
        const f = FMAX * Math.pow(fmin / FMAX, r / (rows - 1)), s = w0 / (2 * Math.PI * f), cr = new Float64Array(N), ci = new Float64Array(N);
        for (let k = 1; k < N / 2; k++) { const om = 2 * Math.PI * k * FS / N, psi = Math.exp(-.5 * (s * om - w0) ** 2) * Math.sqrt(s); cr[k] = re[k] * psi * 2; ci[k] = im[k] * psi * 2; }
        fft(cr, ci, true);
        const row = new Float64Array(N); for (let i = 0; i < N; i++) { row[i] = Math.hypot(cr[i], ci[i]) / N; mx = Math.max(mx, row[i]); }
        out.push(row);
      }
      heat(g, W, H, N, rows, (cc, r) => Math.sqrt(out[r][cc] / mx), 0, 1);
      labels(g, W, H, T('axTime'), T('axFreqU'));
    } else {
      // Laplace needs the signal to keep going: use 4 s of it (the chirp keeps rising, a drawn one repeats)
      const FL = 512, NL = 4 * FL, dt = 1 / FL, xl = new Float64Array(NL);
      for (let n = 0; n < NL; n++) { const t = n * dt; xl[n] = P.sig === 'draw' ? x[Math.floor((t % 1) * FS)] : P.sig === 'chirp' ? Math.sin(2 * Math.PI * (6 * (t % 1) + 70 * (t % 1) ** 2)) : val1(P.sig, t); }
      const cols = 160, rows = 140, smin = -8, smax = 8, wmax = 2 * Math.PI * FMAX, val = [], conv = [];
      let hi = -1e9;
      for (let cI = 0; cI < cols; cI++) {
        const sg = smin + (smax - smin) * cI / (cols - 1), wv = new Float64Array(NL);
        let e1 = 0, e2 = 0;
        for (let n = 0; n < NL; n++) { wv[n] = xl[n] * Math.exp(-sg * n * dt) * dt; if (n < NL / 2) e1 += Math.abs(wv[n]); else e2 += Math.abs(wv[n]); }
        // the integral settles only if the later half adds less than the earlier half (σ > decay rate)
        const ok = e2 < e1 * .97; conv.push(ok);
        const col = [];
        for (let r = 0; r < rows; r++) {
          const om = wmax * (1 - r / (rows - 1)), cr = Math.cos(om * dt), si = -Math.sin(om * dt);
          let pr = 1, pi = 0, ar = 0, ai = 0;
          for (let n = 0; n < NL; n++) { ar += wv[n] * pr; ai += wv[n] * pi; const t = pr * cr - pi * si; pi = pr * si + pi * cr; pr = t; }
          const v = Math.log10(Math.hypot(ar, ai) + 1e-12); col.push(v); if (ok) hi = Math.max(hi, v);
        }
        val.push(col);
      }
      if (hi < -1e8) hi = Math.max(...val.map(c => Math.max(...c)));
      heat(g, W, H, cols, rows, (cc, r) => val[cc][r], hi - 2.5, hi);
      // hatch the region where the integral does not converge
      const cw = W / cols; let first = -1;
      for (let cI = 0; cI < cols; cI++) if (!conv[cI]) { first = cI; }
      if (first >= 0) {
        const xr = (first + 1) * cw;
        g.fillStyle = 'rgba(6,9,18,.93)'; g.fillRect(0, 0, xr, H);
        g.save(); g.beginPath(); g.rect(0, 0, xr, H); g.clip(); g.strokeStyle = 'rgba(150,168,220,.18)'; g.lineWidth = 1;
        for (let k = -H; k < xr; k += 12) { g.beginPath(); g.moveTo(k, H); g.lineTo(k + H, 0); g.stroke(); }
        g.restore();
        g.strokeStyle = 'rgba(181,151,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xr, 0); g.lineTo(xr, H); g.stroke();
        if (xr > 120) { g.fillStyle = '#c9b5ff'; g.font = F(13, 600); g.textAlign = 'center'; g.fillText(T('axDiv'), xr / 2, H / 2); g.textAlign = 'left'; }
      }
      g.fillStyle = 'rgba(238,241,248,.6)'; g.font = F(12); g.textAlign = 'center';
      for (let sv = -5; sv <= 5; sv += 5) g.fillText(String(sv), (sv - smin) / (smax - smin) * W, H - 26 * sc);
      g.textAlign = 'left';
      const x0 = (0 - smin) / (smax - smin) * W;
      g.strokeStyle = '#43d4c0'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, H); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#43d4c0'; g.font = F(13, 600); g.fillText(T('axHere'), x0 + 8, 24 * sc);
      labels(g, W, H, T('axSigma'), T('axOmega'));
    }
  }
  function run() { drawSig(); cancelAnimationFrame(pend); pend = requestAnimationFrame(analyse); }

  // draw your own signal
  const sigC = $('nSig');
  const paint = (e) => {
    const r = sigC.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((e.clientX - r.left) / r.width * (N - 1))));
    const v = Math.max(-1.5, Math.min(1.5, -((e.clientY - r.top) / r.height - .5) * 2 * 1.6));
    const a = lastI < 0 ? i : lastI, va = lastI < 0 ? v : x[lastI];
    for (let k = Math.min(a, i); k <= Math.max(a, i); k++) x[k] = a === i ? v : va + (v - va) * (k - a) / (i - a);
    lastI = i; drawSig();
  };
  sigC.addEventListener('pointerdown', (e) => { if (P.sig !== 'draw') { P.sig = 'draw'; side.querySelectorAll('#nSigs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === 'draw'))); $('nDrawH').hidden = false; } drawing = true; lastI = -1; sigC.setPointerCapture(e.pointerId); paint(e); });
  sigC.addEventListener('pointermove', (e) => { if (drawing) paint(e); });
  sigC.addEventListener('pointerup', () => { drawing = false; run(); });
  segButtons(side, '#nSigs button', v => { P.sig = v; $('nDrawH').hidden = v !== 'draw'; makeSignal(v); run(); });
  segButtons(side, '#nMs button', v => { P.m = v; run(); });
  bindSlider(side, 'nw', v => (2 ** v) + ' ms', v => { P.win = 2 ** v; run(); }, api.fill);
  bindSlider(side, 'nc', null, v => { P.cyc = v; run(); }, api.fill);
  makeSignal('chirp'); run();
  return { destroy() { cancelAnimationFrame(pend); }, refresh() { run(); } };
}
