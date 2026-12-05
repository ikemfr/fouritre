// Labs overlay: JPEG / audio / frequency analysis (bonus). Each lab is loaded on demand.
const LABS = { jpeg: './lab-jpeg.js', audio: './lab-audio.js', ana: './lab-ana.js' };
let api = null, cur = null, curId = null, onClose = null, built = false;

function build() {
  const el = document.getElementById('lab');
  api.i18n.add({
    labTitle: ['体験ラボ', 'Labs', 'Laboratorios', 'Laboratórios', '体验实验室'],
    labT_jpeg: ['画像の圧縮', 'Images', 'Imágenes', 'Imagens', '图像'],
    labT_audio: ['音の圧縮', 'Sound', 'Sonido', 'Som', '声音'],
    labT_ana: ['周波数解析', 'Analysis', 'Análisis', 'Análise', '频率分析'],
    labLoading: ['読み込み中…', 'Loading…', 'Cargando…', 'Carregando…', '加载中…'],
  });
  el.innerHTML = `
    <div class="lab-hd">
      <h2 id="labTitle"><svg class="i"><use href="#i-flask"/></svg><span data-i="labTitle"></span></h2>
      <div class="ltabs" role="tablist">
        <button type="button" role="tab" data-l="jpeg"><span data-i="labT_jpeg"></span></button>
        <button type="button" role="tab" data-l="audio"><span data-i="labT_audio"></span></button>
        <button type="button" role="tab" class="bonus" data-l="ana"><span data-i="labT_ana"></span> · <span data-i="bonus"></span></button>
      </div>
      <span class="sp"></span>
      <div class="seg" role="radiogroup" id="labSeg" data-i-aria="uiModeLbl">
        <button type="button" role="radio" data-ui="simple"><span data-i="simple"></span></button>
        <button type="button" role="radio" data-ui="pro"><span data-i="detailed"></span></button>
      </div>
      <button type="button" class="btn ic" id="labX" data-i-aria="close" data-i-title="close"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <div class="lab-body"><div class="lab-view" id="labView"></div><aside class="lab-side" id="labSide"></aside></div>`;
  el.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => show(b.dataset.l); });
  el.querySelector('#labX').onclick = close;
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
  el.querySelectorAll('#labSeg [role=radio]').forEach(b => {
    b.onclick = () => { document.querySelector(`#uiSeg [data-ui="${b.dataset.ui}"]`).click(); syncSeg(); if (cur && cur.refresh) cur.refresh(); };
  });
  built = true;
}
function syncSeg() {
  document.querySelectorAll('#labSeg [role=radio]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.ui === api.S.ui)));
}
async function show(id) {
  if (curId === id) return;
  if (cur && cur.destroy) cur.destroy();
  cur = null; curId = id;
  const el = document.getElementById('lab');
  el.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.l === id)));
  const view = el.querySelector('#labView'), side = el.querySelector('#labSide');
  view.innerHTML = `<p class="hint">${api.T('labLoading')}</p>`; side.innerHTML = '';
  const mod = await import(LABS[id]);
  if (curId !== id) return;
  view.innerHTML = ''; side.innerHTML = '';
  cur = mod.mount(view, side, api);
  api.i18n.apply(el);
}
export function open(id, a, closeCb) {
  api = a; onClose = closeCb;
  if (!built) build();
  const el = document.getElementById('lab');
  el.hidden = false; document.getElementById('app').inert = true;
  api.i18n.apply(el); syncSeg();
  curId = null; show(id);
  el.querySelector('#labX').focus();
}
function close() {
  if (cur && cur.destroy) cur.destroy();
  cur = null; curId = null;
  const el = document.getElementById('lab');
  el.hidden = true; document.getElementById('app').inert = false;
  if (onClose) onClose();
}

// ---------- shared helpers for labs
export const CMAP = (() => {
  const stops = [[0, [4, 5, 22]], [.25, [70, 18, 110]], [.5, [150, 40, 105]], [.72, [225, 90, 55]], [.88, [250, 170, 40]], [1, [252, 250, 170]]];
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], f = (t - t0) / (t1 - t0);
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = Math.round(a[c] + (b[c] - a[c]) * f);
  }
  return lut;
})();
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export function slider(id, labelKey, min, max, step, value, fmt, helpKey) {
  return `<div class="fld"><div class="fh"><label for="${id}" data-i="${labelKey}"></label><output id="o_${id}">${fmt ? fmt(value) : value}</output></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"${helpKey ? ` aria-describedby="h_${id}"` : ''}>${helpKey ? `<small id="h_${id}" data-i="${helpKey}"></small>` : ''}</div>`;
}
export function bindSlider(root, id, fmt, fn, fill) {
  const r = root.querySelector('#' + id), o = root.querySelector('#o_' + id);
  const u = () => { fill(r); o.value = fmt ? fmt(+r.value) : r.value; };
  r.addEventListener('input', () => { u(); fn(+r.value); }); u();
  return r;
}
export function segButtons(root, sel, onPick) {
  const bs = [...root.querySelectorAll(sel)];
  bs.forEach(b => { b.onclick = () => { bs.forEach(x => x.setAttribute('aria-pressed', String(x === b))); onPick(b.dataset.v); }; });
}
