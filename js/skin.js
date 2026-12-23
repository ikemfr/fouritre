// The whole interface takes its colours from the board you draw on: background, line and circle colours
// go in, a full set of UI colours comes out. Contrast is checked here, so any colour choice stays readable.
const parse = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** Move c toward `to` until it reaches the contrast ratio on every one of the given grounds. */
function ensure(c, grounds, ratio, to) {
  for (let t = 0; t <= 1; t += .05) { const q = mix(c, to, t); if (grounds.every(g => contrast(q, g) >= ratio)) return q; }
  return to;
}
const LIGHT = [250, 248, 240], DARK = [22, 26, 28];

export function skin(col) {
  const bg = parse(col.bg), dark = contrast(LIGHT, bg) >= contrast(DARK, bg);
  const ink = dark ? mix(LIGHT, bg, .04) : mix(DARK, bg, .04), far = dark ? [255, 255, 255] : [0, 0, 0];
  // the panels sit a little deeper than the board, so the board reads as the lit surface
  const pn = dark ? mix(bg, [0, 0, 0], .24) : mix(bg, [0, 0, 0], .05);
  const s2 = mix(pn, ink, .08), s3 = mix(pn, ink, .13), s4 = mix(pn, ink, .24), all = [bg, pn, s2, s3];
  const onto = (c) => { const a = mix(LIGHT, c, .02), b = mix(DARK, c, .06); return contrast(a, c) >= contrast(b, c) ? a : b; };
  const accent = (c) => { let q = ensure(parse(c), [pn, s2, bg], 3, far); if (contrast(onto(q), q) < 4.5) q = ensure(q, [onto(q)], 4.5, contrast(LIGHT, q) > contrast(DARK, q) ? [0, 0, 0] : [255, 255, 255]); return q; };
  const ac = accent(col.tr), cc = accent(col.ci), red = ensure(dark ? [255, 138, 128] : [190, 40, 40], all, 4.5, far);
  const a = (c, o) => `rgba(${c.map(Math.round).join(',')},${o})`;
  return {
    dark,
    vars: {
      '--bg': hex(bg), '--pn': hex(pn), '--s2': hex(s2), '--s3': hex(s3), '--s4': hex(s4),
      '--ln': a(ink, .15), '--ln2': a(ink, .32), '--veil': a(pn, .93),
      '--tx': hex(ensure(ink, all, 7, far)), '--t2': hex(ensure(mix(ink, pn, .2), all, 5.5, far)), '--t3': hex(ensure(mix(ink, pn, .34), all, 4.6, far)),
      '--ac': hex(ac), '--acT': hex(onto(ac)), '--cc': hex(cc), '--ccT': hex(onto(cc)), '--ccS': a(cc, .17), '--acS': a(ac, .14),
      '--ct': hex(ensure(cc, all, 4.6, far)), // the circle colour, safe as text
      '--red': hex(red), '--redS': a(red, .14),
    },
  };
}
export function applySkin(col) {
  const { dark, vars } = skin(col), st = document.documentElement.style;
  for (const k in vars) st.setProperty(k, vars[k]);
  st.colorScheme = dark ? 'dark' : 'light';
  document.documentElement.dataset.board = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = vars['--pn'];
}
