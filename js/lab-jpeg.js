// Image lab: JPEG-style 8x8 DCT compression and whole-image 2D FFT filtering.
import { fft } from './fourier.js';
import { CMAP, slider, bindSlider, segButtons } from './lab.js';

const QL = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const QC = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99].concat(new Array(32).fill(99));
const ZZ = (() => { const o = []; for (let s = 0; s < 15; s++) { const d = []; for (let y = 0; y < 8; y++) { const x = s - y; if (x >= 0 && x < 8) d.push(y * 8 + x); } o.push(...(s % 2 ? d : d.reverse())); } return o; })();
const C8 = (() => { const c = new Float64Array(64); for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) c[u * 8 + x] = (u ? Math.sqrt(.25) : Math.sqrt(.125)) * Math.cos((2 * x + 1) * u * Math.PI / 16); return c; })();

const STR = {
  ljExpl: ['写真を8×8のマス目に分けて、マスごとに「模様の成分」（DCT・フーリエ変換の仲間）に分解します。人の目に目立たない細かい模様の成分を粗く丸めて捨てるのがJPEG圧縮です。', 'JPEG splits a photo into 8×8 tiles and turns each tile into "pattern ingredients" (the DCT, a cousin of the Fourier transform). Fine patterns the eye barely notices are rounded off and thrown away.', 'JPEG divide la foto en bloques de 8×8 y convierte cada uno en «ingredientes de patrón» (la DCT, prima de la transformada de Fourier). Los patrones finos que apenas se notan se redondean y se descartan.', 'O JPEG divide a foto em blocos 8×8 e transforma cada um em "ingredientes de padrão" (a DCT, prima da transformada de Fourier). Padrões finos que o olho mal nota são arredondados e descartados.', 'JPEG 把照片分成 8×8 的小块，再把每块分解成"花纹成分"（DCT，傅里叶变换的近亲）。人眼不易察觉的细小花纹会被粗略取整并丢弃。'],
  ljExplF: ['画像全体をフーリエ変換すると、中心ほどゆるやかな変化（低い周波数）、外側ほど細かい模様（高い周波数）になります。強い成分だけ残しても、意外と元の画像がわかります。', 'Fourier-transform the whole picture: the centre holds slow changes (low frequencies), the edges fine detail (high frequencies). Keep only the strongest parts and the picture is still surprisingly recognisable.', 'Al transformar toda la imagen, el centro guarda los cambios suaves (frecuencias bajas) y los bordes el detalle fino (altas). Aun conservando solo lo más fuerte, la imagen se reconoce sorprendentemente bien.', 'Transformando a imagem inteira, o centro guarda as mudanças suaves (frequências baixas) e as bordas o detalhe fino (altas). Mantendo só o mais forte, a imagem ainda é surpreendentemente reconhecível.', '对整张图做傅里叶变换：中心是缓慢的变化（低频），外侧是细小的花纹（高频）。只保留最强的成分，原图依然出奇地清晰可辨。'],
  ljPick: ['画像を選ぶ', 'Choose image', 'Elegir imagen', 'Escolher imagem', '选择图片'],
  ljFourier: ['フーリエの肖像', 'Fourier portrait', 'Retrato de Fourier', 'Retrato de Fourier', '傅里叶肖像'],
  ljPattern: ['しま模様', 'Test pattern', 'Patrón de prueba', 'Padrão de teste', '条纹测试图'],
  ljMode: ['方式', 'Method', 'Método', 'Método', '方式'],
  ljJpeg: ['JPEG', 'JPEG', 'JPEG', 'JPEG', 'JPEG'],
  ljKeep: ['8×8で係数を残す', 'Keep 8×8 terms', 'Mantener términos 8×8', 'Manter termos 8×8', '保留 8×8 系数'],
  ljFft: ['画像全体のフーリエ', 'Whole-image Fourier', 'Fourier de toda la imagen', 'Fourier da imagem inteira', '整图傅里叶'],
  ljQ: ['画質（大きいほどきれい）', 'Quality (higher = cleaner)', 'Calidad (más = más limpio)', 'Qualidade (maior = mais limpo)', '画质（越大越清晰）'],
  ljK: ['1マスに残す係数（64個中）', 'Terms kept per tile (of 64)', 'Términos por bloque (de 64)', 'Termos por bloco (de 64)', '每块保留的系数（共 64 个）'],
  ljSub: ['色を間引く（4:2:0）', 'Colour subsampling (4:2:0)', 'Submuestreo de color (4:2:0)', 'Subamostragem de cor (4:2:0)', '色度抽样（4:2:0）'],
  ljSubH: ['人の目は明るさより色の細かさに鈍いので、色の情報を半分の解像度にします', 'Eyes are less sharp for colour than brightness, so colour is stored at half resolution', 'El ojo distingue peor el color que el brillo, así que el color se guarda a media resolución', 'O olho distingue menos a cor que o brilho, então a cor é guardada em meia resolução', '人眼对颜色细节不如亮度敏感，所以颜色信息只保留一半分辨率'],
  ljTop: ['強い成分だけ残す', 'Strongest only', 'Solo lo más fuerte', 'Só o mais forte', '只留最强成分'],
  ljLow: ['ローパス（ぼかし）', 'Low-pass (blur)', 'Paso bajo (desenfoque)', 'Passa-baixa (desfoque)', '低通（模糊）'],
  ljHigh: ['ハイパス（輪郭）', 'High-pass (edges)', 'Paso alto (bordes)', 'Passa-alta (bordas)', '高通（轮廓）'],
  ljPct: ['残す成分の割合', 'Share of components kept', 'Proporción conservada', 'Proporção mantida', '保留成分的比例'],
  ljRad: ['周波数の境目', 'Cut-off frequency', 'Frecuencia de corte', 'Frequência de corte', '截止频率'],
  ljOrig: ['元の画像', 'Original', 'Original', 'Original', '原图'],
  ljRes: ['圧縮後', 'Compressed', 'Comprimida', 'Comprimida', '压缩后'],
  ljResF: ['戻した画像', 'Rebuilt', 'Reconstruida', 'Reconstruída', '还原后的图'],
  ljSpec: ['スペクトル（中心が低い周波数）', 'Spectrum (centre = low frequency)', 'Espectro (centro = baja frecuencia)', 'Espectro (centro = baixa frequência)', '频谱（中心为低频）'],
  ljDiff: ['差（4倍に強調）', 'Difference (×4)', 'Diferencia (×4)', 'Diferença (×4)', '差异（放大 4 倍）'],
  ljSize: ['推定サイズ', 'Estimated size', 'Tamaño estimado', 'Tamanho estimado', '估计大小'],
  ljRatio: ['元のデータに対して', 'Of the raw data', 'Del dato original', 'Dos dados brutos', '相对于原始数据'],
  ljKept: ['残った係数', 'Terms kept', 'Términos conservados', 'Termos mantidos', '保留的系数'],
  ljPsnr: ['画質の数値（PSNR）', 'Quality score (PSNR)', 'Calidad (PSNR)', 'Qualidade (PSNR)', '画质数值（PSNR）'],
  ljNote: ['サイズは JPEG の仕組みから計算した目安です。', 'Sizes are estimates based on how JPEG encodes data.', 'Los tamaños son estimaciones según cómo codifica JPEG.', 'Os tamanhos são estimativas baseadas em como o JPEG codifica.', '大小是根据 JPEG 编码方式估算的参考值。'],
  ljBlock: ['8×8 のマスをのぞく（画像をタップ）', 'Inside one 8×8 tile (tap the image)', 'Dentro de un bloque 8×8 (toca la imagen)', 'Dentro de um bloco 8×8 (toque na imagem)', '查看一个 8×8 小块（点击图片）'],
  ljBOrig: ['元のマス', 'Tile', 'Bloque', 'Bloco', '原块'],
  ljBCoef: ['係数（左上ほど粗い模様）', 'Terms (top-left = coarse)', 'Términos (arriba izq. = grueso)', 'Termos (sup. esq. = grosso)', '系数（左上为粗花纹）'],
  ljBRes: ['戻したマス', 'Rebuilt tile', 'Bloque reconstruido', 'Bloco reconstruído', '还原块'],
  ljBasis: ['64種類の模様（明るい枠＝残った成分）', 'The 64 patterns (lit = kept)', 'Los 64 patrones (iluminado = conservado)', 'Os 64 padrões (aceso = mantido)', '64 种花纹（亮框＝保留）'],
};

export function mount(view, side, api) {
  api.i18n.add(STR);
  const { T } = api;
  const fill = api.fill;
  const P = { mode: 'jpeg', q: 50, k: 10, sub: true, filt: 'top', pct: 5, rad: 24 };
  let src = null, blk = null;
  const pctOf = (v) => Math.pow(10, v / 1000 * 3 - 1); // 0.1% .. 100%
  function fmtPct(v) { const p = pctOf(v); return (p < 1 ? p.toFixed(2) : p < 10 ? p.toFixed(1) : p.toFixed(0)) + '%'; }
  view.innerHTML = `
    <div class="figs">
      <figure><canvas id="jOrig"></canvas><figcaption><b data-i="ljOrig"></b></figcaption></figure>
      <figure><canvas id="jRes"></canvas><figcaption><b id="jResT" data-i="ljRes"></b></figcaption></figure>
      <figure id="jThird" class="adv"><canvas id="jAux"></canvas><figcaption><b id="jAuxT" data-i="ljDiff"></b></figcaption></figure>
    </div>
    <figure id="jBlk" class="adv"><figcaption><b data-i="ljBlock"></b></figcaption>
      <div class="figs" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">
        <div><canvas id="jB1" class="px" width="8" height="8"></canvas><small data-i="ljBOrig"></small></div>
        <div><canvas id="jB2" class="px" width="8" height="8"></canvas><small data-i="ljBCoef"></small></div>
        <div><canvas id="jB3" class="px" width="8" height="8"></canvas><small data-i="ljBRes"></small></div>
        <div><canvas id="jB4" width="232" height="232"></canvas><small data-i="ljBasis"></small></div>
      </div></figure>`;
  side.innerHTML = `
    <p class="expl" id="jExpl" data-i="ljExpl"></p>
    <div class="ab"><button class="btn" type="button" id="jPick"><span data-i="ljPick"></span></button><button class="btn" type="button" id="jFour"><span data-i="ljFourier"></span></button></div>
    <button class="btn" type="button" id="jPat"><span data-i="ljPattern"></span></button>
    <input type="file" id="jFile" accept="image/*" hidden>
    <div class="fld"><div class="fh"><span class="lab2" data-i="ljMode"></span></div>
      <div class="seg2" id="jMode"><button type="button" data-v="jpeg" aria-pressed="true"><span data-i="ljJpeg"></span></button><button type="button" class="adv" data-v="keep" aria-pressed="false"><span data-i="ljKeep"></span></button><button type="button" data-v="fft" aria-pressed="false"><span data-i="ljFft"></span></button></div></div>
    <div id="jJ">${slider('jq', 'ljQ', 1, 100, 1, P.q)}
      <button class="btn tg on adv" type="button" id="jSub" aria-pressed="true" aria-describedby="jSubH"><span data-i="ljSub"></span></button><small class="adv" id="jSubH" data-i="ljSubH"></small></div>
    <div id="jK" hidden>${slider('jk', 'ljK', 1, 64, 1, P.k)}</div>
    <div id="jF" hidden>
      <div class="seg2 adv" id="jFilt"><button type="button" data-v="top" aria-pressed="true"><span data-i="ljTop"></span></button><button type="button" data-v="low" aria-pressed="false"><span data-i="ljLow"></span></button><button type="button" data-v="high" aria-pressed="false"><span data-i="ljHigh"></span></button></div>
      <div id="jPctW">${slider('jp', 'ljPct', 0, 1000, 1, 600, v => fmtPct(v))}</div>
      <div id="jRadW" hidden>${slider('jr', 'ljRad', 1, 128, 1, P.rad)}</div>
    </div>
    <div class="kv" id="jStats"></div>
    <p class="note" data-i="ljNote"></p>`;
  const $ = (id) => view.querySelector('#' + id) || side.querySelector('#' + id);
  P.pct = pctOf(600);

  // ---------- sources
  function setSource(img) {
    const fit = P.mode === 'fft' ? 256 : 320;
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    if (P.mode === 'fft') {
      c.width = c.height = 256;
      const s = Math.max(256 / img.width, 256 / img.height);
      x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
      x.drawImage(img, (256 - img.width * s) / 2, (256 - img.height * s) / 2, img.width * s, img.height * s);
    } else {
      const s = Math.min(1, fit / Math.max(img.width, img.height));
      c.width = Math.max(16, Math.ceil(img.width * s / 16) * 16); c.height = Math.max(16, Math.ceil(img.height * s / 16) * 16);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, img.width * s, img.height * s);
    }
    src = { img, c, d: x.getImageData(0, 0, c.width, c.height) };
    for (const id of ['jOrig', 'jRes', 'jAux']) { const k = $(id); k.width = c.width; k.height = c.height; }
    $('jOrig').getContext('2d').putImageData(src.d, 0, 0);
    blk = { bx: Math.floor(c.width / 16), by: Math.floor(c.height / 16) };
    run();
  }
  function pattern() {
    const c = document.createElement('canvas'); c.width = c.height = 320;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 320);
    for (let i = 0; i < 160; i++) { const f = 1 + i / 12; x.fillStyle = `rgba(0,0,0,${.5 + .5 * Math.sin(i * f * .35)})`; x.fillRect(i * 2, 0, 2, 110); }
    x.fillStyle = '#e63946'; x.beginPath(); x.arc(80, 200, 50, 0, 7); x.fill();
    x.fillStyle = '#1d4ed8'; x.fillRect(150, 150, 110, 100);
    x.fillStyle = '#000'; x.font = 'bold 54px serif'; x.fillText('Aa字', 150, 305);
    for (let r = 0; r < 40; r += 4) { x.strokeStyle = '#2a9d8f'; x.lineWidth = 2; x.beginPath(); x.arc(270, 60 + 0, r, 0, 7); x.stroke(); }
    setSource(c);
  }
  const load = (u) => { const i = new Image(); i.onload = () => setSource(i); i.onerror = () => api.toast(T('errImg')); i.src = u; };

  // ---------- JPEG
  function qTable(base, q) { const s = q < 50 ? 5000 / q : 200 - 2 * q; return base.map(v => Math.max(1, Math.min(255, Math.floor((v * s + 50) / 100)))); }
  function cat(v) { v = Math.abs(v); let n = 0; while (v) { n++; v >>= 1; } return n; }
  function codePlane(pl, w, h, qt, keep, stats, inspect) {
    const out = new Float64Array(w * h), b = new Float64Array(64), t = new Float64Array(64), co = new Float64Array(64);
    let prevDC = 0;
    for (let by = 0; by < h; by += 8) for (let bx = 0; bx < w; bx += 8) {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) b[y * 8 + x] = pl[(by + y) * w + bx + x] - 128;
      // 2D DCT: co = C b C^T
      for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) { let s = 0; for (let y = 0; y < 8; y++) s += C8[u * 8 + y] * b[y * 8 + x]; t[u * 8 + x] = s; }
      for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let x = 0; x < 8; x++) s += t[u * 8 + x] * C8[v * 8 + x]; co[u * 8 + v] = s; }
      const raw = inspect && inspect.bx * 8 === bx && inspect.by * 8 === by ? Float64Array.from(co) : null;
      let run = 0, last = 0;
      for (let z = 0; z < 64; z++) {
        const i = ZZ[z];
        let qv;
        if (keep) qv = z < keep ? Math.round(co[i]) : 0; else qv = Math.round(co[i] / qt[i]);
        co[i] = keep ? qv : qv * qt[i];
        if (z === 0) { stats.bits += 3 + cat(qv - prevDC); prevDC = qv; stats.nz++; continue; }
        if (qv) { stats.bits += 4 + cat(qv) + Math.floor(run / 16) * 11; run = 0; last = z; stats.nz++; } else run++;
      }
      if (last < 63) stats.bits += 4;
      stats.total += 64;
      if (raw) { inspect.raw = raw; inspect.q = Float64Array.from(co); }
      // inverse: b = C^T co C
      for (let y = 0; y < 8; y++) for (let v = 0; v < 8; v++) { let s = 0; for (let u = 0; u < 8; u++) s += C8[u * 8 + y] * co[u * 8 + v]; t[y * 8 + v] = s; }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let v = 0; v < 8; v++) s += t[y * 8 + v] * C8[v * 8 + x]; out[(by + y) * w + bx + x] = s + 128; }
    }
    return out;
  }
  function jpeg() {
    const { c, d } = src, w = c.width, h = c.height, n = w * h, D = d.data;
    const Y = new Float64Array(n), Cb = new Float64Array(n), Cr = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const r = D[4 * i], g = D[4 * i + 1], b = D[4 * i + 2];
      Y[i] = .299 * r + .587 * g + .114 * b; Cb[i] = 128 - .168736 * r - .331264 * g + .5 * b; Cr[i] = 128 + .5 * r - .418688 * g - .081312 * b;
    }
    const keep = P.mode === 'keep' ? P.k : 0, sub = P.sub && !keep, stats = { bits: 0, nz: 0, total: 0 };
    const insp = { bx: blk.bx, by: blk.by };
    const Yr = codePlane(Y, w, h, qTable(QL, P.q), keep, stats, insp);
    let cw = w, ch = h, cb = Cb, cr = Cr;
    if (sub) {
      cw = w / 2; ch = h / 2; cb = new Float64Array(cw * ch); cr = new Float64Array(cw * ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = 2 * y * w + 2 * x; cb[y * cw + x] = (Cb[i] + Cb[i + 1] + Cb[i + w] + Cb[i + w + 1]) / 4; cr[y * cw + x] = (Cr[i] + Cr[i + 1] + Cr[i + w] + Cr[i + w + 1]) / 4; }
    }
    const qc = qTable(QC, P.q);
    const Cbr = codePlane(cb, cw, ch, qc, keep, stats), Crr = codePlane(cr, cw, ch, qc, keep, stats);
    const out = new ImageData(w, h), O = out.data;
    let se = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, j = sub ? (y >> 1) * cw + (x >> 1) : i, yy = Yr[i], u = Cbr[j] - 128, v = Crr[j] - 128;
      const r = yy + 1.402 * v, g = yy - .344136 * u - .714136 * v, b = yy + 1.772 * u;
      O[4 * i] = r; O[4 * i + 1] = g; O[4 * i + 2] = b; O[4 * i + 3] = 255;
      se += (O[4 * i] - D[4 * i]) ** 2 + (O[4 * i + 1] - D[4 * i + 1]) ** 2 + (O[4 * i + 2] - D[4 * i + 2]) ** 2;
    }
    const bytes = stats.bits / 8 + 620, raw = n * 3;
    showResult(out, se / (n * 3), [
      ['ljSize', fmtBytes(bytes)], ['ljRatio', (bytes / raw * 100).toFixed(1) + '%'], ['ljKept', (stats.nz / stats.total * 100).toFixed(1) + '%'],
    ]);
    drawBlock(Y, w, insp);
  }
  function fmtBytes(b) { return b < 1024 ? Math.round(b) + ' B' : (b / 1024).toFixed(1) + ' KB'; }
  function drawBlock(Y, w, insp) {
    if (!insp.raw) return;
    const put = (id, f) => { const x = $(id).getContext('2d'), im = x.createImageData(8, 8); for (let i = 0; i < 64; i++) { const v = f(i); im.data.set(v, i * 4); } x.putImageData(im, 0, 0); };
    put('jB1', i => { const v = Y[(insp.by * 8 + (i >> 3)) * w + insp.bx * 8 + (i & 7)]; return [v, v, v, 255]; });
    let mx = 1; for (let i = 1; i < 64; i++) mx = Math.max(mx, Math.abs(insp.raw[i]));
    put('jB2', i => { const k = Math.min(255, Math.round(Math.sqrt(Math.abs(insp.raw[i]) / mx) * 255)), dead = insp.q[i] === 0; return dead ? [k * .25, k * .25, k * .3, 255] : [CMAP[k * 3], CMAP[k * 3 + 1], CMAP[k * 3 + 2], 255]; });
    // rebuilt tile from kept terms
    const rb = new Float64Array(64);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) s += C8[u * 8 + y] * insp.q[u * 8 + v] * C8[v * 8 + x]; rb[y * 8 + x] = s + 128; }
    put('jB3', i => [rb[i], rb[i], rb[i], 255]);
    const bx = $('jB4').getContext('2d'); bx.fillStyle = '#05070d'; bx.fillRect(0, 0, 232, 232);
    const im = bx.createImageData(24, 24);
    for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) {
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const g = 128 + 900 * C8[u * 8 + Math.floor(y / 3)] * C8[v * 8 + Math.floor(x / 3)]; const o = (y * 24 + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; }
      bx.putImageData(im, 4 + v * 28.5, 4 + u * 28.5);
      if (insp.q[u * 8 + v] !== 0) { bx.strokeStyle = '#f5c451'; bx.lineWidth = 2; bx.strokeRect(3 + v * 28.5, 3 + u * 28.5, 26, 26); }
      else { bx.fillStyle = 'rgba(5,7,13,.6)'; bx.fillRect(4 + v * 28.5, 4 + u * 28.5, 24, 24); }
    }
    // mark the tile on the result
    const rx = $('jRes').getContext('2d'); rx.strokeStyle = '#f5c451'; rx.lineWidth = 1.5; rx.strokeRect(insp.bx * 8 - .5, insp.by * 8 - .5, 9, 9);
  }

  // ---------- 2D FFT
  function fft2(re, im, n, inv) {
    const rr = new Float64Array(n), ii = new Float64Array(n);
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { rr[x] = re[y * n + x]; ii[x] = im[y * n + x]; } fft(rr, ii, inv); for (let x = 0; x < n; x++) { re[y * n + x] = rr[x]; im[y * n + x] = ii[x]; } }
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { rr[y] = re[y * n + x]; ii[y] = im[y * n + x]; } fft(rr, ii, inv); for (let y = 0; y < n; y++) { re[y * n + x] = rr[y]; im[y * n + x] = ii[y]; } }
  }
  function fftMode() {
    const n = 256, N2 = n * n, D = src.d.data, out = new ImageData(n, n), O = out.data;
    const keep = new Uint8Array(N2), fq = (k) => (k < n / 2 ? k : k - n);
    const chans = [0, 1, 2].map(c => { const re = new Float64Array(N2), im = new Float64Array(N2); for (let i = 0; i < N2; i++) re[i] = D[4 * i + c]; fft2(re, im, n, false); return [re, im]; });
    const mag = new Float64Array(N2);
    for (let i = 0; i < N2; i++) for (const [re, im] of chans) mag[i] += Math.hypot(re[i], im[i]);
    if (P.filt === 'top') {
      const sorted = Float64Array.from(mag).sort(), cut = sorted[Math.max(0, Math.min(N2 - 1, Math.floor(N2 * (1 - P.pct / 100))))];
      for (let i = 0; i < N2; i++) keep[i] = mag[i] >= cut ? 1 : 0;
    } else {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(fq(x), fq(y)); keep[y * n + x] = P.filt === 'low' ? (r <= P.rad ? 1 : 0) : (r > P.rad ? 1 : 0); }
    }
    let kept = 0; for (let i = 0; i < N2; i++) kept += keep[i];
    let se = 0;
    chans.forEach(([re, im], c) => {
      for (let i = 0; i < N2; i++) if (!keep[i]) { re[i] = 0; im[i] = 0; }
      fft2(re, im, n, true);
      for (let i = 0; i < N2; i++) { const v = re[i] / N2 + (P.filt === 'high' ? 128 : 0); O[4 * i + c] = v; se += (O[4 * i + c] - D[4 * i + c]) ** 2; }
    });
    for (let i = 0; i < N2; i++) O[4 * i + 3] = 255;
    showResult(out, se / (N2 * 3), [['ljKept', (kept / N2 * 100).toFixed(2) + '%']]);
    // spectrum picture (shifted so low frequencies are in the middle)
    const sp = new ImageData(n, n), S2 = sp.data;
    let mx = 0; for (let i = 0; i < N2; i++) mx = Math.max(mx, Math.log1p(mag[i]));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const sx = (x + n / 2) % n, sy = (y + n / 2) % n, i = sy * n + sx, o = (y * n + x) * 4;
      const k = Math.round(Math.pow(Math.log1p(mag[i]) / mx, 1.6) * 255), f = keep[i] ? 1 : .18;
      S2[o] = CMAP[k * 3] * f; S2[o + 1] = CMAP[k * 3 + 1] * f; S2[o + 2] = CMAP[k * 3 + 2] * f; S2[o + 3] = 255;
    }
    $('jAux').getContext('2d').putImageData(sp, 0, 0);
  }

  function showResult(img, mse, rows) {
    $('jRes').getContext('2d').putImageData(img, 0, 0);
    if (P.mode !== 'fft') {
      const d = new ImageData(img.width, img.height), a = src.d.data, b = img.data;
      for (let i = 0; i < a.length; i += 4) { for (let c = 0; c < 3; c++) d.data[i + c] = Math.min(255, Math.abs(a[i + c] - b[i + c]) * 4); d.data[i + 3] = 255; }
      $('jAux').getContext('2d').putImageData(d, 0, 0);
    }
    const psnr = mse > 0 ? 10 * Math.log10(255 * 255 / mse) : Infinity;
    rows.push(['ljPsnr', isFinite(psnr) ? psnr.toFixed(1) + ' dB' : '∞']);
    $('jStats').innerHTML = rows.map(([k, v]) => `<span>${T(k)}</span><b>${v}</b>`).join('');
  }
  let pend = 0;
  function run() { if (!src) return; cancelAnimationFrame(pend); pend = requestAnimationFrame(() => { if (P.mode === 'fft') fftMode(); else jpeg(); }); }
  function setMode(m) {
    const was = P.mode; P.mode = m;
    $('jJ').hidden = m !== 'jpeg'; $('jK').hidden = m !== 'keep'; $('jF').hidden = m !== 'fft';
    $('jExpl').dataset.i = m === 'fft' ? 'ljExplF' : 'ljExpl'; $('jExpl').textContent = T($('jExpl').dataset.i);
    $('jResT').dataset.i = m === 'fft' ? 'ljResF' : 'ljRes'; $('jResT').textContent = T($('jResT').dataset.i);
    $('jAuxT').dataset.i = m === 'fft' ? 'ljSpec' : 'ljDiff'; $('jAuxT').textContent = T($('jAuxT').dataset.i);
    $('jThird').classList.toggle('adv', m !== 'fft');
    $('jBlk').hidden = m === 'fft';
    if ((was === 'fft') !== (m === 'fft') && src) setSource(src.img); else run();
  }

  // ---------- wiring
  segButtons(side, '#jMode button', setMode);
  segButtons(side, '#jFilt button', v => { P.filt = v; $('jPctW').hidden = v !== 'top'; $('jRadW').hidden = v === 'top'; run(); });
  bindSlider(side, 'jq', null, v => { P.q = v; run(); }, fill);
  bindSlider(side, 'jk', null, v => { P.k = v; run(); }, fill);
  bindSlider(side, 'jp', fmtPct, v => { P.pct = pctOf(v); run(); }, fill);
  bindSlider(side, 'jr', null, v => { P.rad = v; run(); }, fill);
  $('jSub').onclick = () => { P.sub = !P.sub; $('jSub').setAttribute('aria-pressed', String(P.sub)); $('jSub').classList.toggle('on', P.sub); run(); };
  $('jPick').onclick = () => $('jFile').click();
  $('jFile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f); load(u); };
  $('jFour').onclick = () => load('/assets/fourier.jpg');
  $('jPat').onclick = pattern;
  $('jRes').addEventListener('click', (e) => {
    if (P.mode === 'fft' || !src) return;
    const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * src.c.width, y = (e.clientY - r.top) / r.height * src.c.height;
    blk = { bx: Math.min(src.c.width / 8 - 1, Math.floor(x / 8)), by: Math.min(src.c.height / 8 - 1, Math.floor(y / 8)) };
    run();
  });
  load('/assets/fourier.jpg');
  return { destroy() { cancelAnimationFrame(pend); } };
}
