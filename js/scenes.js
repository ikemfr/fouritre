// Sample videos. No files: every frame is painted by code on a 480 x 300 board, every loop closes without a seam,
// and the music is played by the small synthesizer (synth.js).
import { TAU } from './fourier.js';
import { compile } from './synth.js';

const { sin, cos, PI, abs, max, min, floor, sqrt, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = (i, k = 0) => { const s = sin(i * 127.1 + k * 311.7 + 9.7) * 43758.5453; return s - floor(s); };
const mod = (a, n) => ((a % n) + n) % n;
let c; // the canvas being painted

// ---------- drawing helpers
const fill = (s) => { c.fillStyle = s; c.fill(); }, ink = (s, w = 2) => { c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
const el = (x, y, rx, ry = rx, a = 0, s = null) => { c.beginPath(); c.ellipse(x, y, max(.01, rx), max(.01, ry), a, 0, TAU); if (s) fill(s); };
const poly = (p, s, close = true) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); if (close) c.closePath(); if (s) fill(s); };
/** smooth closed (or open) curve through points */
const blob = (p, s, close = true) => { const n = p.length, g = (i) => p[close ? mod(i, n) : max(0, min(n - 1, i))]; c.beginPath(); c.moveTo(...p[0]); for (let i = 0; i < (close ? n : n - 1); i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } if (close) c.closePath(); if (s) fill(s); };
const limb = (p, w, s) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
const lin = (x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
const rad = (x, y, r, ...st) => { const g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
const box = (x, y, w, h, s, r = 0) => { c.beginPath(); if (r) c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); else c.rect(x, y, w, h); fill(s); };
const at = (x, y, a, k, go) => { c.save(); c.translate(x, y); if (a) c.rotate(a); if (k !== 1) c.scale(...(k.length ? k : [k, k])); go(); c.restore(); };
const star = (x, y, r, n = 5, k = .45, a = -PI / 2) => { c.beginPath(); for (let i = 0; i < 2 * n; i++) { const q = i % 2 ? r * k : r, b = a + PI * i / n; c[i ? 'lineTo' : 'moveTo'](x + q * cos(b), y + q * sin(b)); } c.closePath(); };
/** repeat a drawing of width P that slides n widths to the left during the loop */
const slide = (P, n, u, go) => { const o = mod(u * n, 1) * P; for (let i = -1; i <= Math.ceil(480 / P) + 1; i++) at(i * P - o, 0, 0, 1, () => go(i + floor(u * n))); };

// ---------------------------------------------------------------- a dog and a cat racing home at sunset
function shiba(x, y, u, k = 1) { // a gallop: u goes from 0 to 1 in one bound
  const A = u * TAU, O = '#e8944a', D = '#c9752f', W = '#fff4e3', K = '#3a2a28', s = sin(A), lift = -9 * max(0, sin(A + .6)), arch = 6 * s;
  at(x, y + lift, .06 * cos(A), k, () => {
    const leg = (bx, by, ph, far, hind) => { const a = PI / 2 - (hind ? .1 : -.05) - 1.02 * sin(A + ph), f = max(0, cos(A + ph)), kx = bx + 25 * cos(a), ky = by + 23 * sin(a), b = a + (hind ? .75 : -.35) + (hind ? .5 : 1.25) * f, px = kx + 25 * cos(b), py = ky + 24 * sin(b); limb([[bx, by], [kx, ky]], hind ? 17 : 14, far ? D : O); limb([[kx, ky], [px, py]], 9.5, far ? '#dcc9b0' : W); el(px + 4, py + 1, 7.6, 4.8, b - PI / 2 + .1, far ? '#dcc9b0' : W); };
    leg(-34, -52 + arch * .4, 2.5, true, true); leg(29, -50 - arch * .3, .55, true, false);
    // curled tail
    at(-46, -72 + arch * .5, .16 * sin(A * 2), 1, () => { c.beginPath(); c.arc(-4, -11, 12.5, .9, TAU * .93); c.lineCap = 'round'; c.strokeStyle = O; c.lineWidth = 15; c.stroke(); c.beginPath(); c.arc(-4, -11, 12.5, 2.6, TAU * .9); c.strokeStyle = W; c.lineWidth = 6; c.stroke(); });
    const back = -80 - arch; blob([[-48, -70 + arch * .5], [-24, back + 3], [6, back + 5], [34, -83], [47, -70], [42, -48], [20, -42], [-10, -47 - arch * .5], [-36, -42]], O); blob([[47, -72], [45, -50], [22, -41], [-8, -46 - arch * .5], [4, -53 - arch * .4], [27, -58]], W);
    leg(-31, -52 + arch * .4, 2.05, false, true); leg(33, -50 - arch * .3, 0, false, false);
    // scarf flying behind
    const t = sin(A * 2); blob([[37, -92], [16, -97 + 3 * t], [-8, -92 + 6 * t], [-26, -98 + 8 * sin(A * 2 - 1)], [-22, -86 + 8 * sin(A * 2 - 1)], [-4, -82 + 5 * t], [22, -82]], '#e84a5f');
    at(56, -101 + 2 * s, .07 * s, 1, () => {
      poly([[-19, -11], [-20, -34], [-3, -22]], D); poly([[-16, -14], [-17, -28], [-6, -20]], '#f7c6a8'); poly([[3, -22], [15, -35], [17, -12]], O); poly([[7, -20], [13.5, -29], [14.5, -14]], '#f7c6a8');
      blob([[-22, 0], [-15, -20], [4, -24], [20, -12], [24, 2], [16, 16], [-6, 19], [-19, 12]], O); blob([[1, 1], [14, -3], [29, 3], [28, 13], [14, 19], [-8, 19], [-12, 10]], W); el(-1, -10, 3.4, 2.2, -.2, W); el(12.5, -11, 3, 2, .2, W);
      el(1, -3, 3.1, 3.8, 0, K); el(2, -4.5, 1.1, 1.3, 0, '#fff'); el(16, -4, 2.8, 3.6, 0, K); el(16.8, -5.4, 1, 1.2, 0, '#fff'); el(27, 3.6, 4.4, 3.4, 0, K); el(26, 2.6, 1.3, .8, 0, '#fff'); el(-6, 6, 4.4, 2.7, 0, 'rgba(255,120,100,.45)');
      blob([[14, 11], [23, 11], [22, 19 + t], [17, 21 + t]], '#8c2f33'); blob([[16, 14], [22, 14], [21, 22 + 1.5 * t], [17.5, 22 + 1.5 * t]], '#ff8f9c');
    });
    blob([[28, -96], [46, -84], [58, -84], [54, -76], [38, -76], [24, -86]], '#e84a5f');
  });
}
function runCat(x, y, u, k = 1) {
  const A = u * TAU, W = '#fff7ec', G = '#ffb65c', s = sin(A), st = 9 * s;
  at(x, y - 3 * abs(cos(A)), .05 * cos(A), k, () => {
    limb([[-22 + st * .3, -20], [-40, -30 - 4 * cos(A)], [-52, -26 + 7 * cos(A)]], 5.5, G);
    for (const [bx, ph, col] of [[-16, .5, '#e9dccb'], [13, 0, '#e9dccb'], [-19, .9, W], [16, .4, W]]) { const a = PI / 2 - .95 * sin(A + ph * PI + (bx > 0 ? 0 : 2.4)); limb([[bx, -14], [bx + 9 * cos(a) - 2, -14 + 8 * sin(a)], [bx + 18 * cos(a), -14 + 14.5 * sin(a)]], 5.6, col); }
    blob([[-25 - st * .3, -20], [-12, -28 - abs(st) * .4], [8, -27], [21 + st * .3, -22], [18, -12], [-6, -11], [-22, -12]], W); blob([[-20, -24], [-10, -28 - abs(st) * .4], [2, -26], [-6, -19]], G);
    at(27 + st * .3, -31, 0, 1, () => { poly([[-11, -6], [-9, -19], [-1, -11]], G); poly([[3, -11], [10, -19], [12, -6]], W); el(0, -2, 13.5, 11.5, 0, W); c.save(); el(0, -2, 13.5, 11.5); c.clip(); el(-10, -10, 11, 9, 0, G); c.restore(); el(5, -3, 1.9, 2.7, 0, '#3a2a28'); el(-3, -3, 1.9, 2.7, 0, '#3a2a28'); el(2, 1, 1.5, 1.1, 0, '#ff7f8e'); });
  });
}
function run(u) {
  c.fillStyle = lin(0, 0, 0, 205, '#3a3f97', '#8a58ab', '#f0798a', '#ffb070', '#ffe0a0'); c.fillRect(0, 0, 480, 300);
  c.fillStyle = rad(330, 168, 170, 'rgba(255,246,205,.95)', 'rgba(255,214,140,.4)', 'rgba(255,190,120,0)'); c.fillRect(0, 0, 480, 230);
  el(330, 168, 40, 40, 0, '#fff6d2');
  // clouds lit from below
  for (const [x, y, k, sp] of [[60, 52, 1.1, 1], [250, 34, .8, -1], [410, 70, 1, 1], [160, 96, .65, -1]]) at(x + 9 * sin(u * TAU + x) * sp, y, 0, k, () => { const B = [[-52, 6], [-38, -8], [-20, -7], [-8, -20], [12, -17], [24, -6], [42, -8], [54, 6]]; blob(B, '#ffd0bd'); blob(B.map(([a, b]) => [a * .94 - 2, b * .86 - 3]), '#c890c9'); });
  // birds
  for (let i = 0; i < 5; i++) { const x = 430 - i * 17 - 560 * u, f = 5 * sin(u * TAU * 16 + i); const X = mod(x + 40, 560) - 40; limb([[X - 7, 92 + i * 5 * (i % 2 ? 1 : -1) * .7 - f], [X, 95 + i * 5 * (i % 2 ? 1 : -1) * .7], [X + 7, 92 + i * 5 * (i % 2 ? 1 : -1) * .7 - f]], 2, '#5b3a72'); }
  slide(480, 1, u, () => { blob([[-40, 215], [20, 168], [80, 140], [130, 163], [190, 150], [250, 172], [330, 146], [400, 166], [440, 168], [500, 214], [480, 240], [0, 240]], '#9a5f9f'); });
  slide(240, 4, u, (i) => { // town
    const q = '#5d4489'; [[4, 30, 44], [38, 22, 62], [64, 40, 36], [110, 26, 74], [140, 44, 40], [190, 30, 56]].forEach(([x, w, h], j) => { box(x, 222 - h, w, h + 4, q); for (let a = 0; a < floor(w / 9); a++) for (let b = 0; b < floor(h / 13); b++) if (rnd(a + j * 9, b + mod(i, 4)) > .4) box(x + 4 + a * 9, 228 - h + b * 13, 4.5, 6, '#ffd98a'); });
    poly([[60, 187], [84, 172], [108, 187]], '#7a4f9c'); el(219, 164, 9, 7, 0, q); limb([[219, 166], [219, 180]], 4, q);
  });
  box(0, 219, 480, 22, lin(0, 219, 0, 241, '#ffcf94', '#c777a0')); for (let i = 0; i < 26; i++) { const x = mod(rnd(i) * 520 - u * 520 * 2, 520) - 20; limb([[x, 223 + rnd(i, 2) * 14], [x + 10 + 16 * rnd(i, 3), 223 + rnd(i, 2) * 14]], 1.6, i % 2 ? '#fff0c8' : '#a5608f'); }
  // power poles
  slide(320, 5, u, () => { limb([[160, 60], [160, 246]], 6, '#3d2f5e'); limb([[136, 76], [184, 76]], 4, '#3d2f5e'); limb([[142, 92], [178, 92]], 3.4, '#3d2f5e'); for (const [a, b] of [[138, 74], [182, 74], [146, 90]]) { c.beginPath(); c.moveTo(a - 320, b); c.quadraticCurveTo(a - 160, b + 34, a, b); ink('#3d2f5e', 1.4); } });
  // guard rail, road
  box(0, 240, 480, 60, lin(0, 240, 0, 300, '#7f6a9c', '#4e416f')); slide(80, 20, u, () => { box(8, 214, 7, 30, '#f7ead8'); limb([[-1, 221], [81, 221]], 5, '#fff7e8'); limb([[-1, 233], [81, 233]], 4, '#e7d3cf'); });
  slide(120, 14, u, () => { poly([[20, 284], [78, 284], [70, 290], [10, 290]], '#ffe8b8'); });
  el(232, 271, 62, 5.5, 0, 'rgba(38,26,66,.4)'); el(78, 270, 32, 4, 0, 'rgba(38,26,66,.4)');
  shiba(226, 270, mod(u * 13, 1), 1.14); runCat(80, 269, mod(u * 18, 1), 1.02);
  // petals in the wind
  for (let i = 0; i < 22; i++) { const n = 2 + floor(rnd(i, 4) * 3), x = mod(rnd(i) * 540 - u * n * 540, 540) - 30, y = 40 + rnd(i, 1) * 200 + 14 * sin(u * TAU * 3 + i * 2); at(x, y, u * TAU * (3 + i % 3) + i, 1, () => { el(0, 0, 4.6, 2.5, 0, i % 3 ? '#ffc7d6' : '#fff0f3'); }); }
}
const RUN = { bpm: 120, beats: 16, tracks: [
  ['lead', 1, 'C5:.5 E5:.5 G5 A5:.5 G5:.5 E5 D5:.5 E5:.5 G5 E5:.5 D5:.5 B4 C5:.5 E5:.5 A5 C6:.5 B5:.5 A5 G5:1.5 E5:.5 D5:.5 E5:.5 G5'],
  ['pluck', .55, 'F4 A4:.5 C5:.5 E5 C5:.5 A4:.5 G4 B4:.5 D5:.5 G5 D5:.5 B4:.5 E4 G4:.5 B4:.5 D5 B4:.5 G4:.5 A4 C5:.5 E5:.5 G5 E5:.5 C5:.5'],
  ['bass', 1, 'F2:.5 -:.5 F2:.5 F3:.5 F2:.5 -:.5 F2:.5 A2:.5 G2:.5 -:.5 G2:.5 G3:.5 G2:.5 -:.5 G2:.5 B2:.5 E2:.5 -:.5 E2:.5 E3:.5 E2:.5 -:.5 E2:.5 G2:.5 A2:.5 -:.5 A2:.5 A3:.5 A2:.5 -:.5 C3:.5 B2:.5'],
  ['pad', 1, 'F3+A3+C4+E4:4 G3+B3+D4:4 E3+G3+B3+D4:4 A3+C4+E4+G4:4'], ['kick', .8, 'k k k k'], ['snare', .7, '- s - s'], ['hat', .8, 'h:.5 h:.5']] };

// ---------------------------------------------------------------- aquarium
function fish(L, a, b, s, w = 0) { // body length L, colours, tail swing
  blob([[-L * .5, 0], [-L * .1, -L * .2], [L * .3, -L * .16], [L * .5, 0], [L * .3, L * .16], [-L * .1, L * .2]], a); poly([[-L * .42, 0], [-L * .72, -L * .2 + w], [-L * .64, w * .6], [-L * .72, L * .2 + w]], a);
  blob([[-L * .3, L * .05], [L * .1, L * .06], [L * .4, L * .04], [L * .28, L * .15], [-L * .1, L * .18]], b); el(L * .33, -L * .035, L * .035, L * .035, 0, s);
}
function aqua(u) {
  c.fillStyle = lin(0, 0, 0, 300, '#4fd0ee', '#1c86cf', '#0f4a9c', '#0a2560'); c.fillRect(0, 0, 480, 300);
  for (let i = 0; i < 7; i++) { const x = 20 + i * 74 + 16 * sin(u * TAU + i), w = 16 + 9 * sin(u * TAU + i * 2); c.globalAlpha = .1 + .05 * sin(u * TAU * 2 + i); poly([[x, 0], [x + w, 0], [x + w * 3.4 - 62, 260], [x - 92, 260]], '#e9fdff'); } c.globalAlpha = 1;
  // far rocks and corals
  blob([[-20, 310], [-10, 226], [34, 206], [80, 234], [128, 262], [176, 310]], '#123f86'); blob([[300, 310], [340, 246], [392, 216], [440, 196], [500, 220], [500, 310]], '#123f86');
  // school of sardines turning in a ring
  for (let i = 0; i < 46; i++) { const n = 1, a = TAU * (u * n + i / 46) + .3 * sin(i * 2.1), R = 1 + .22 * (rnd(i) - .5), x = 330 + 108 * R * cos(a), y = 92 + 38 * R * sin(a) + 13 * (rnd(i, 3) - .5), dx = -108 * sin(a), dy = 38 * cos(a), k = .72 + .26 * sin(a); at(x, y, Math.atan2(dy, abs(dx) + 12) * (dx < 0 ? -1 : 1), [(dx < 0 ? -1 : 1) * k, k], () => fish(21, '#a9dcf5', '#f3fdff', '#14315e', 1.6 * sin(u * TAU * 16 + i))); }
  // whale shark gliding by
  { const x = 640 * mod(u + .42, 1) - 90, y = 158 + 7 * sin(u * TAU), T = 9 * sin(u * TAU * 4); at(x, y, .03 * sin(u * TAU), 1, () => {
    poly([[-84, -4], [-118, -34 + T], [-104, -2 + T * .5], [-114, 20 + T]], '#2d679f');
    blob([[-94, -1 + T * .25], [-60, -17], [-10, -31], [44, -31], [82, -18], [88, -4], [80, 9], [40, 17], [-14, 15], [-62, 6]], '#3b7fb9'); blob([[-60, 5], [-10, 8], [50, 8], [84, 0], [78, 10], [40, 17], [-14, 15]], '#e4f4fb');
    poly([[-22, -27], [-34, -49], [-6, -30]], '#2d679f'); for (let i = 0; i < 46; i++) { const a = i % 12, b = floor(i / 12), X = -66 + a * 12 + (b % 2) * 6, Y = -22 + b * 7.4 + 3 * abs(X - 20) / 60; if (Y > -29 + abs(X - 20) * .17) el(X, Y, 2.2, 1.9, 0, '#d8f1ff'); }
    el(68, -11, 2.8, 2.8, 0, '#0c1e3c'); for (let i = 0; i < 4; i++) limb([[42 - i * 6, -10], [39 - i * 6, 5]], 1.4, '#235886'); limb([[70, 2], [87, -3]], 1.8, '#235886');
    poly([[26, 8], [-10, 40 + 9 * sin(u * TAU * 2)], [6, 10]], '#2d679f');
  }); }
  // jellyfish
  for (const [x0, y0, k, ph, col] of [[84, 74, 1, 0, '#ffc2e6'], [142, 128, .66, .4, '#d6c6ff'], [38, 150, .56, .7, '#b9f3ff']]) { const q = sin(TAU * (u * 5 + ph)), y = y0 + 10 * sin(TAU * (u + ph)); at(x0 + 7 * cos(TAU * (u + ph)), y, .08 * sin(TAU * (u + ph)), k, () => {
    for (let i = 0; i < 7; i++) { const x = -21 + i * 7, p = []; for (let v = 0; v <= 6; v++) p.push([x * (1 - v * .03) + 4.5 * sin(TAU * (u * 5 + ph) - v * .9 + i), 5 + v * (8 + (i % 2) * 3)]); blob(p, null, false); ink(col, i % 2 ? 3.2 : 1.7); }
    const w = 30 - 4 * q, h = 26 + 5 * q; c.globalAlpha = .88; blob([[-w, 5], [-w * .82, -h * .6], [0, -h], [w * .82, -h * .6], [w, 5], [w * .5, 1], [0, 6], [-w * .5, 1]], col); c.globalAlpha = 1; blob([[-w * .55, -5], [0, -h * .72], [w * .55, -5], [0, -9]], '#fff6ff');
  }); }
  // sea turtle
  { const x = 560 - 640 * mod(u + .1, 1), y = 212 + 8 * sin(u * TAU * 2), f = sin(u * TAU * 4); at(x, y, 0, [-1, 1], () => { limb([[14, 4], [26, 20 + 10 * f]], 9, '#5fae7a'); limb([[-18, 5], [-30, 14 + 4 * f]], 7, '#5fae7a'); el(35, -5, 9.5, 7.5, 0, '#8fd49a'); el(38, -7, 1.7, 1.9, 0, '#173b2c'); blob([[-30, 4], [-20, -13], [2, -20], [22, -12], [30, 2], [0, 9]], '#3f8f62'); for (const [a, b] of [[-13, -5], [2, -10], [16, -4]]) { star(a, b, 6.4, 3, .9); fill('#a8dc8c'); } limb([[16, 3], [36, 14 - 12 * f]], 8.5, '#8fd49a'); }); }
  // sand, corals, weeds, clown fish
  blob([[-20, 310], [-20, 270], [70, 262], [170, 275], [280, 264], [380, 274], [500, 262], [500, 310]], '#e8cf9a'); blob([[-20, 310], [-20, 281], [90, 276], [220, 288], [350, 279], [500, 284], [500, 310]], '#f6e3b4');
  for (const [x, col, k] of [[40, '#ff7d92', 1], [434, '#ff9d5c', 1.1], [316, '#c98bff', .7]]) { const br = (X, Y, a, L, d) => { const x2 = X + L * cos(a), y2 = Y + L * sin(a); limb([[X, Y], [x2, y2]], 2.6 + d * 1.9, col); if (d) for (const e of [-.52, .08, .5]) br(x2, y2, a + e + .03 * sin(u * TAU + x), L * .74, d - 1); else el(x2, y2, 3, 3, 0, '#fff1ee'); }; br(x, 280, -PI / 2, 19 * k, 3); }
  for (let i = 0; i < 9; i++) { const x = [102, 112, 122, 262, 272, 356, 366, 376, 468][i], h = 46 + 26 * rnd(i), p = []; for (let v = 0; v <= 6; v++) p.push([x + v * 1.3 * sin(u * TAU * 2 - v * .7 + i), 284 - h * v / 6]); blob(p, null, false); ink(i % 2 ? '#3fbf7f' : '#1f9a78', 6 - (i % 2)); }
  for (let i = 0; i < 4; i++) { const a = TAU * (u * 2 + i / 4), d = cos(a) > 0 ? 1 : -1; at(238 + 34 * sin(a) + i * 5, 238 + 9 * cos(a * 2 + i) - i * 4, 0, [d, 1], () => { fish(25, '#ff8a2b', '#ff8a2b', '#1c1c2c', 2 * sin(u * TAU * 24 + i)); for (const X of [-7, 5]) blob([[X - 2, -5], [X + 2.6, -5], [X + 3.4, 0], [X + 2.6, 5], [X - 2, 5], [X - .8, 0]], '#fff'); }); }
  for (let i = 0; i < 30; i++) { const n = 1 + floor(rnd(i, 5) * 2), y = 290 - 310 * mod(u * n + rnd(i), 1), x = [118, 300, 420][i % 3] + 22 * (rnd(i, 1) - .5) + 5 * sin(y * .06 + i), r = 1.8 + 3.4 * rnd(i, 2); el(x, y, r); ink('rgba(230,250,255,.9)', 1.3); el(x - r * .3, y - r * .3, r * .25, r * .25, 0, '#fff'); }
  // a cat and its kitten in front of the glass
  const P = '#071534', sit = (x, k, ph, paw) => at(x, 304, 0, k, () => {
    const w = sin(u * TAU * 2 + ph); blob([[20, -4], [42, -6], [52 + 3 * w, -26], [44 + 5 * w, -44], [50 + 6 * w, -30], [40, -12]], P); limb([[18, -4], [40, -7], [50 + 2 * w, -24], [45 + 6 * w, -46]], 8, P);
    blob([[-27, 4], [-26, -26], [-13, -56], [13, -56], [26, -26], [27, 4]], P); if (paw) limb([[14, -40], [30, -58 - 7 * abs(sin(u * TAU * 4))]], 9, P);
    at(0, -70, .1 * sin(u * TAU + ph), 1, () => { el(0, 0, 22, 18.5, 0, P); poly([[-20, -6], [-20, -32], [-4, -16]], P); poly([[20, -6], [20, -32], [4, -16]], P); });
  }); sit(150, .92, 0, 0); sit(208, .6, 1.6, 1);
}
const AQUA = { bpm: 90, beats: 12, tracks: [
  ['bell', .8, 'E5 G5:.5 B5:.5 D6 C6 B5:.5 G5:.5 E5 D5 F#5:.5 A5:.5 C6 B5:1.5 A5:.5 G5'],
  ['pluck', .5, 'C4:.5 G4:.5 E5:.5 G4:.5 B4:.5 G4:.5 A3:.5 E4:.5 C5:.5 E4:.5 G4:.5 E4:.5 D4:.5 A4:.5 F#5:.5 A4:.5 C5:.5 A4:.5 G3:.5 D4:.5 B4:.5 D4:.5 F#4:.5 D4:.5'],
  ['pad', 1.2, 'C3+E3+G3+B3:3 A2+C3+E3+G3:3 D3+F#3+A3+C4:3 G2+B2+D3+F#3:3'], ['bass', .5, 'C2:3 A2:3 D2:3 G2:3'], ['bubble', .7, '-:2 b:.25 b:.25 -:2 b:.25 -:1.25']] };

// ---------------------------------------------------------------- fireworks over the river
const SHELLS = [ // start (part of the loop), x, height, size, colours, kind
  [.02, 120, 70, 62, ['#ff5d6c', '#ffd36b'], 0], [.13, 330, 58, 74, ['#6bd3ff', '#ffffff'], 1], [.25, 215, 88, 56, ['#ffcf4a', '#ff8a3c'], 2], [.35, 412, 96, 48, ['#c58bff', '#ff9bd6'], 0],
  [.44, 78, 92, 52, ['#7dff9b', '#e9ffb0'], 1], [.55, 265, 60, 86, ['#ffd36b', '#ff6a3d'], 3], [.66, 150, 74, 52, ['#ff8fc4', '#ffffff'], 4], [.7, 372, 70, 60, ['#ff5d6c', '#7fd4ff'], 5], [.79, 240, 66, 70, ['#8fe3ff', '#c58bff'], 0], [.8, 88, 60, 50, ['#ffe07a', '#ff9d4a'], 1], [.81, 400, 62, 52, ['#7dff9b', '#ffffff'], 1]];
const RISE = .1, LIFE = .27;
function sky(u) {
  for (const [t0, x, y, R, [a, b], kind] of SHELLS) {
    const g = mod(u - t0, 1);
    if (g < RISE) { const v = g / RISE, Y = mix(214, y, 1 - (1 - v) ** 1.7), X = x + 3 * sin(v * 9); limb([[X, Y + 26 * (1 - v) + 6], [X, Y]], 2.4, '#ffe3ae'); el(X, Y, 2.6, 2.6, 0, '#fff8e0'); continue; }
    const v = (g - RISE) / LIFE; if (v > 1) continue;
    const e = 1 - (1 - v) ** 3, fall = 26 * v * v * (kind === 3 ? 2.4 : 1), al = v < .55 ? 1 : 1 - (v - .55) / .45;
    if (v < .07) { const q = .6 * (1 - v / .07); c.fillStyle = rad(x, y, R * .8, a + Math.round(q * 200).toString(16).padStart(2, '0'), a + '00'); c.fillRect(x - R * 1.5, y - R * 1.5, R * 3, R * 3); }
    c.globalAlpha = al;
    const ray = (ang, r, col, w, tail = .2) => { const r1 = R * r * e, r0 = R * r * max(0, 1 - (1 - max(0, v - tail * .55)) ** 3) * .93; limb([[x + r0 * cos(ang), y + r0 * sin(ang) + fall * .72], [x + r1 * cos(ang), y + r1 * sin(ang) + fall]], w, col); if (v > .12) el(x + r1 * cos(ang), y + r1 * sin(ang) + fall, w * .85, w * .85, 0, '#fff7e8'); };
    if (kind === 0) { for (let i = 0; i < 26; i++) ray(i / 26 * TAU, 1, a, 2.6); for (let i = 0; i < 16; i++) ray(i / 16 * TAU + .2, .56, b, 2.4); }
    if (kind === 1) { for (let r = 0; r < 3; r++) for (let i = 0; i < 12 + r * 6; i++) { const n = 12 + r * 6, q = (r + 1) / 3; const X = x + R * q * e * cos(i / n * TAU + r), Y = y + R * q * e * sin(i / n * TAU + r) + fall; el(X, Y, 3.4 - r * .3, 3.4 - r * .3, 0, r % 2 ? b : a); } }
    if (kind === 2) { for (let i = 0; i < 18; i++) ray(i / 18 * TAU, .95, a, 3, .5); star(x, y + fall, R * .4 * e, 5, .5, v * 2); ink(b, 2.6); }
    if (kind === 3) for (let i = 0; i < 34; i++) { const an = i / 34 * TAU, q = .75 + .3 * rnd(i, 7), p = []; for (let j = 0; j <= 6; j++) { const w = max(0, v - .34 * (1 - j / 6)), f = 1 - (1 - w) ** 3; p.push([x + R * q * f * cos(an), y + R * q * f * sin(an) * .9 + 62 * w * w]); } blob(p, null, false); ink(i % 2 ? a : b, 2); }
    if (kind === 4) for (let i = 0; i < 34; i++) { const s = i / 34 * TAU, X = 16 * sin(s) ** 3, Y = -(13 * cos(s) - 5 * cos(2 * s) - 2 * cos(3 * s) - cos(4 * s)); el(x + X * R / 17 * e, y + Y * R / 17 * e + fall, 2.9, 2.9, 0, i % 2 ? a : b); }
    if (kind === 5) for (let k = 0; k < 6; k++) { const q = k / 6 * TAU, X = x + R * .62 * e * cos(q), Y = y + R * .62 * e * sin(q) + fall; for (let i = 0; i < 9; i++) { const s = i / 9 * TAU, r = R * .3 * clamp(v * 3 - .4); limb([[X + r * .4 * cos(s), Y + r * .4 * sin(s)], [X + r * cos(s), Y + r * sin(s)]], 2, k % 2 ? a : b); } }
    c.globalAlpha = 1;
  }
}
function hanabi(u) {
  c.fillStyle = lin(0, 0, 0, 220, '#070b2e', '#16205a', '#3c3a7d'); c.fillRect(0, 0, 480, 220);
  for (let i = 0; i < 60; i++) el(rnd(i) * 480, rnd(i, 1) * 150, .7 + .7 * rnd(i, 2), .7 + .7 * rnd(i, 2), 0, `rgba(255,255,255,${.35 + .4 * abs(sin(u * TAU * 2 + i))})`);
  const far = () => { blob([[-20, 222], [40, 192], [110, 200], [180, 186], [260, 203], [340, 190], [430, 198], [500, 222]], '#1c2256'); };
  sky(u); far();
  for (let i = 0; i < 22; i++) { const w = 13 + 14 * rnd(i, 3), h = 12 + 34 * rnd(i, 4) ** 2, x = i * 22 - 6; box(x, 219 - h, w, h + 2, '#141a45'); for (let a = 0; a < 2; a++) for (let b = 0; b < h / 9 - 1; b++) if (rnd(i * 7 + a, b) > .45) box(x + 3 + a * 7, 223 - h + b * 9, 3.4, 4, '#ffd98a'); }
  // the river: the sky upside down, broken by ripples
  c.save(); c.beginPath(); c.rect(0, 220, 480, 80); c.clip(); c.fillStyle = lin(0, 220, 0, 300, '#2b2d6c', '#0c1138'); c.fillRect(0, 220, 480, 80);
  c.globalAlpha = .55; c.translate(0, 220); c.scale(1, -.5); c.translate(0, -220); sky(u); c.restore();
  for (let i = 0; i < 34; i++) { const y = 224 + rnd(i) * 62, x = mod(rnd(i, 1) * 500 + 18 * sin(u * TAU + i), 500) - 10, w = 14 + 34 * rnd(i, 2); limb([[x, y], [x + w, y]], 1.5, i % 3 ? 'rgba(18,24,72,.9)' : 'rgba(255,220,160,.45)'); }
  // pleasure boat with lanterns
  at(mod(u * 560 + 330, 560) - 40, 246 + 1.5 * sin(u * TAU * 3), .012 * sin(u * TAU * 2), 1, () => { poly([[-58, 0], [58, 0], [46, 14], [-48, 14]], '#5a2f2a'); box(-40, -19, 80, 19, '#ffdf9e'); for (let i = 0; i < 6; i++) box(-40 + i * 16, -19, 2.6, 19, '#7a3f33'); poly([[-50, -19], [50, -19], [40, -28], [-40, -28]], '#8b3a34'); for (let i = 0; i < 8; i++) el(-46 + i * 13, -14 + 1.2 * sin(u * TAU * 4 + i), 3.8, 4.8, 0, i % 2 ? '#ff6a4d' : '#fff0c0'); });
  // three friends in festival coats on the bank, seen from behind
  blob([[-20, 310], [-20, 286], [120, 279], [300, 285], [500, 277], [500, 310]], '#0a0f2c');
  const who = (x, k, fur, dark, coat, trim, ears, ph) => at(x, 302, 0, k, () => {
    const n = sin(u * TAU * 2 + ph), up = max(0, sin(u * TAU * 4 + ph));
    if (ears === 'cat') limb([[14, -4], [30, -8], [36 + 2 * n, -22], [31 + 5 * n, -36]], 7, fur); if (ears === 'fox') blob([[10, -2], [30, 0], [44 + 3 * n, -20], [34 + 5 * n, -42], [24, -22]], fur); if (ears === 'fox') blob([[33 + 4 * n, -30], [42 + 3 * n, -24], [34 + 5 * n, -42]], '#fff4e3');
    blob([[-22, 8], [-20, -24], [-12, -42], [12, -42], [20, -24], [22, 8]], coat); limb([[-12, -40], [-23, -20]], 10, coat); limb([[12, -40], [24, -32 - 14 * up]], 10, coat); el(24.5, -35 - 15 * up, 5, 5, 0, fur); el(-24, -17, 5, 5, 0, fur);
    box(-21.5, -8, 43, 5, trim); el(0, -25, 9.5, 9.5, 0, trim); star(0, -25, 6.6, 5, .5); fill(coat);
    at(0, -56, .07 * n, 1, () => { if (ears === 'bear') for (const d of [-1, 1]) { el(d * 14, -13, 7.5, 7.5, 0, dark); } else for (const d of [-1, 1]) poly([[d * 19, -4], [d * 17, -27], [d * 3, -15]], dark); el(0, 0, 20, 17.5, 0, fur); box(-19.5, -7, 39, 4.6, trim); limb([[2, -5], [9, 2]], 3.4, trim); limb([[2, -5], [-4, 3]], 3.4, trim); });
  }); who(192, 1, '#f3b069', '#d98d43', '#d8405a', '#fff6e2', 'cat', 0); who(243, 1.1, '#9a6a4c', '#7d5239', '#2f64c0', '#fff6e2', 'bear', 1.4); who(290, .84, '#e58a45', '#c06a2c', '#1f8f73', '#ffe27a', 'fox', 2.4);
}
const HANABI = { bpm: 120, beats: 16, tracks: [
  ['flute', .8, 'A5:.5 C6:.5 D6 C6:.5 A5:.5 G5 A5:.5 G5:.5 E5 D5:.5 E5:.5 G5 A5:.5 C6:.5 D6 E6:.5 D6:.5 C6 A5:.5 G5:.5 A5 G5:.5 E5:.5 D5'],
  ['koto', .5, 'A3 E4:.5 A4:.5 D4 A4:.5 D5:.5 G3 D4:.5 G4:.5 E4 B4:.5 E5:.5'], ['taiko', .5, 't -:.5 t:.5 t t:.5 t:.5'], ['wood', .5, '-:.5 w:.5 -:.5 w:.25 w:.25']] };
const HANABI_FX = SHELLS.flatMap(([t0, , , R]) => [[mod(t0, 1) * 8, 'whistle', .8], [mod(t0 + RISE, 1) * 8, 'boom', R / 70], ...Array.from({ length: 7 }, (_, i) => [mod(t0 + RISE + .05 + i * .012, 1) * 8, 'crackle', .8])]);

// ---------------------------------------------------------------- on stage: a VRoid Studio sample avatar dances
let star3 = null;
async function loadStar(progress, signal) {
  if (star3 && star3.real) return;
  const [{ poseVerts, headHeight }, { createGL }, { character }] = await Promise.all([import('./meshio.js'), import('./gl3.js'), import('./online.js')]);
  const m = await character('victoria', progress, signal), n = m.V.length / 3, ids = Array.from({ length: n }, (_, i) => i), raw = new Float32Array(3 * n), P = new Float32Array(3 * n), top = headHeight(m) || 1.3, k = 1.52 / top, fz = m.front || 1;
  let gl = null; try { gl = createGL(); } catch (e) { gl = null; }
  // the viewer looks along +z here: turn the avatar round so that it faces the hall
  const pose = (t) => { poseVerts(m, 'idol', t, ids, raw); for (let i = 0; i < n; i++) { P[3 * i] = raw[3 * i] * k * -fz; P[3 * i + 1] = raw[3 * i + 1] * k - .93; P[3 * i + 2] = -raw[3 * i + 2] * k * fz; } return P; };
  const C = m.col, F = m.F, parts = [], used = [], lin = (x) => Math.pow(max(0, min(1, x)), 1 / 2.2);
  for (let i = 0; i < F.length; i += 3) { const q = C.mat[F[i]], l = parts[parts.length - 1]; if (l && l.q === q) l.count += 3; else { const M = C.mats[q] || { f: [1, 1, 1], img: -1, sc: [1, 1], off: [0, 0] }; parts.push({ q, start: i, count: 3, col: M.f.map(lin), img: C.imgs[M.img] ? M.img : -1, sc: M.sc, off: M.off }); if (M.img >= 0) used[M.img] = C.imgs[M.img]; } }
  if (gl) gl.setMesh({ P0: pose(0).slice(), F, uv: C.uv, vc: null, parts, imgs: used });
  star3 = { real: true, gl, pose, F, n, C };
}
/** the dancer on a transparent picture of h x h pixels */
function starPicture(t, h, yaw) {
  const G = star3, D = 4.6, f = h * .44 * D, key = 's' + Math.round(t * 1000);
  if (G.gl && !G.gl.lost) return G.gl.draw(h, h, h, h, { yaw, pitch: .03, f, x: h / 2, y: h / 2, D }, { a: key, b: key, t: 0, compute: () => G.pose(t), plain: [1, 1, 1], alpha: 1 }, null);
  // without WebGL: triangles from back to front, one colour each
  const cv = G.cv || (G.cv = document.createElement('canvas')); cv.width = cv.height = h; const x = cv.getContext('2d'), P = G.pose(t), F = G.F, X = new Float32Array(G.n), Y = new Float32Array(G.n), Z = new Float32Array(G.n), cy = cos(yaw), sy = sin(yaw), { uv, mat, mats, imgs } = G.C;
  if (!G.css) { G.css = []; for (let i = 0; i < F.length; i += 3) { const M = mats[mat[F[i]]], T = M && imgs[M.img]; let q = [230, 220, 225, 255]; if (T) { const a = (j) => (uv[2 * F[i] + j] + uv[2 * F[i + 1] + j] + uv[2 * F[i + 2] + j]) / 3, p = 4 * (floor(mod(a(1), 1) * T.h) * T.w + floor(mod(a(0), 1) * T.w)); q = T.d.slice(p, p + 4); } G.css.push(q[3] < 90 ? null : `rgb(${q[0]},${q[1]},${q[2]})`); } }
  for (let i = 0; i < G.n; i++) { const a = cy * P[3 * i] + sy * P[3 * i + 2], z = -sy * P[3 * i] + cy * P[3 * i + 2], q = f / (D + z); X[i] = h / 2 + a * q; Y[i] = h / 2 - P[3 * i + 1] * q; Z[i] = z; }
  const T = []; for (let i = 0; i < F.length; i += 3) if (G.css[i / 3]) T.push([Z[F[i]] + Z[F[i + 1]] + Z[F[i + 2]], i]); T.sort((a, b) => b[0] - a[0]);
  for (const [, i] of T) { const a = F[i], b = F[i + 1], d = F[i + 2]; x.fillStyle = x.strokeStyle = G.css[i / 3]; x.beginPath(); x.moveTo(X[a], Y[a]); x.lineTo(X[b], Y[b]); x.lineTo(X[d], Y[d]); x.closePath(); x.fill(); x.stroke(); }
  return cv;
}
function stage(u, t) {
  const beat = u * 16, hit = max(0, 1 - mod(beat, 1) * 2.2);
  c.fillStyle = lin(0, 0, 0, 300, '#140d38', '#2a1656', '#0f0830'); c.fillRect(0, 0, 480, 300);
  // the camera: the whole stage first, then slowly closer to the dancer, and back in time for the loop
  const near = ease(max(0, min(1, (u - .3) / .16))) * (1 - ease(max(0, min(1, (u - .84) / .15)))), zoom = 1.08 + .92 * near;
  c.save(); c.translate(240, 150); c.scale(zoom, zoom); c.translate(-240 + 5 * near * sin(u * TAU * 2), -128 + 44 * near);
  // screen behind the stage: turning star, rings, equaliser
  box(92, 22, 296, 168, '#241057', 10); c.save(); c.beginPath(); c.rect(96, 26, 288, 160); c.clip();
  c.fillStyle = lin(96, 26, 384, 186, '#8a2a72', '#4a2a9a', '#1b5c9a'); c.fillRect(96, 26, 288, 160);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + u * TAU / 2; poly([[240, 104], [240 + 260 * cos(a), 104 + 260 * sin(a)], [240 + 260 * cos(a + .2), 104 + 260 * sin(a + .2)]], 'rgba(255,255,255,.06)'); }
  for (const [x, y, s] of [[136, 62, 1], [345, 64, -1], [150, 140, -1], [336, 142, 1]]) { star(x, y, 17 + 5 * hit, 5, .48, -PI / 2 + s * u * TAU * 2); fill('#ffd76a'); }
  for (let i = 0; i < 18; i++) { const h = 8 + 26 * abs(sin(i * 1.7 + floor(beat * 2) * 2.3)) * (.6 + .4 * hit); box(100 + i * 16, 186 - h, 11, h, ['#ff7bc0', '#b98bff', '#66cfff'][floor(i / 6)] + '66'); }
  c.restore(); c.beginPath(); c.rect(92, 22, 296, 168); ink('#ffd98a', 3);
  // truss with lamps and moving beams
  for (let i = 0; i < 12; i++) { limb([[i * 40, 5], [i * 40 + 20, 16], [i * 40 + 40, 5]], 2, '#8f83c9'); } limb([[0, 5], [480, 5]], 3, '#b3a8e6'); limb([[0, 17], [480, 17]], 3, '#8f83c9');
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const x = 40 + i * 80, a = PI / 2 + .42 * sin(u * TAU * 2 + i * 1.1), col = ['255,90,160', '90,200,255', '255,220,110'][i % 3], L = 330; for (let w = 1; w <= 7; w++) { const q = .017 * w, g = c.createLinearGradient(x, 18, x + L * cos(a), 18 + L * sin(a)); g.addColorStop(0, `rgba(${col},.085)`); g.addColorStop(1, `rgba(${col},0)`); poly([[x - 2, 18], [x + 2, 18], [x + L * cos(a - q), 18 + L * sin(a - q)], [x + L * cos(a + q), 18 + L * sin(a + q)]], g); } }
  c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 6; i++) { box(32 + i * 80, 13, 16, 11, '#1b1440', 3); el(40 + i * 80, 24, 6, 4, 0, '#fffbe2'); }
  // floor
  poly([[60, 206], [420, 206], [480, 262], [0, 262]], lin(0, 206, 0, 262, '#4c2a94', '#1c0f52')); for (let i = -4; i <= 4; i++) limb([[240 + i * 42, 207], [240 + i * 58, 262]], 1, '#6a48b8'); limb([[0, 262], [480, 262]], 4, '#ffd98a'); for (let i = 0; i < 24; i++) el(10 + i * 20, 262, 3, 3, 0, mod(i + floor(beat * 2), 3) ? '#ff7bc0' : '#fff6c0');
  el(240, 230, 54, 7, 0, 'rgba(18,6,50,.55)');
  if (star3) { const m = c.getTransform(), k = hypot(m.a, m.b), h = min(1400, max(200, Math.round(270 * k))), im = starPicture(mod(t, 4.8), h, -.18 * sin(u * TAU)); if (im) c.drawImage(im, 240 - 128, 0, 256, 256); }
  c.restore();
  // paper snow, light sticks
  for (let i = 0; i < 34; i++) { const n = 1 + floor(rnd(i, 3) * 2), y = mod(rnd(i) * 300 + u * n * 300, 300) - 10, x = rnd(i, 1) * 480 + 12 * sin(u * TAU * 2 + i); at(x, y, u * TAU * (2 + i % 3) + i, [1, max(.25, abs(cos(u * TAU * 3 + i)))], () => box(-3, -2, 6.5, 4.4, ['#ff7bc0', '#ffe27a', '#7fe0ff', '#b99bff'][i % 4])); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 17; i++) { const x = i * 30 - 6 + r * 15, y = 304 + r * 4, a = -PI / 2 + .34 * sin(PI * beat + (i % 2) * .5) * (1 - r * .2), L = 34 - r * 7 + 6 * hit, X = x + 9, Y = y - 24 - 4 * hit + r * 9; el(x, y - 8 + r * 6, 11, 13, 0, '#0c0628'); limb([[x + 6, y], [X, Y]], 6, '#0c0628'); limb([[X, Y], [X + L * cos(a), Y + L * sin(a)]], 5.4, ['#ff6ab4', '#6fe3ff', '#ffe36b', '#9dff9b'][(i + r) % 4]); limb([[X, Y], [X + L * .9 * cos(a), Y + L * .9 * sin(a)]], 1.8, '#fff'); }
}
const STAGE = { bpm: 100, beats: 16, tracks: [
  ['lead', 1, 'E5:.5 G5:.5 A5:.5 B5:.5 -:.25 B5:.25 A5:.5 G5:.5 E5:.5 D5:.5 E5:.5 G5:.5 A5:.5 G5:1 -:1 E5:.5 G5:.5 A5:.5 C6:.5 -:.25 B5:.25 A5:.5 G5:.5 A5:.5 B5:.75 A5:.25 G5:.5 E5:.5 G5:1 -:1'],
  ['pluck', .5, 'C5:.25 E5:.25 G5:.25 E5:.25 C5:.25 E5:.25 G5:.25 B5:.25 D5:.25 G5:.25 B5:.25 G5:.25 D5:.25 G5:.25 A5:.25 G5:.25 E5:.25 G5:.25 B5:.25 G5:.25 E5:.25 G5:.25 D6:.25 B5:.25 C5:.25 E5:.25 A5:.25 E5:.25 C5:.25 E5:.25 G5:.25 E5:.25'],
  ['bass', 1, 'C2:.5 C3:.5 C2:.5 C3:.5 G2:.5 G3:.5 G2:.5 B2:.5 E2:.5 E3:.5 E2:.5 E3:.5 A2:.5 A3:.5 A2:.5 G2:.5'], ['pad', .8, 'C4+E4+G4+B4:2 D4+G4+B4:2 E4+G4+B4+D5:2 C4+E4+A4:2'],
  ['kick', .9, 'k:.5 -:.5 k:.5 k:.5'], ['clap', .7, '- c'], ['hat', .8, 'h:.25 h:.25 h:.5']] };

// ---------------------------------------------------------------- the clockwork toy clock
function gear(x, y, r, n, a, col, dk, holes = 5) {
  const tooth = PI * r / n; c.beginPath();
  for (let i = 0; i < n; i++) { const b = a + i / n * TAU, q = TAU / n; for (const [d, R] of [[-.5, r - tooth * .55], [-.27, r - tooth * .55], [-.16, r + tooth * .6], [.16, r + tooth * .6], [.27, r - tooth * .55]]) { const w = b + d * q; c[i || d > -.5 ? 'lineTo' : 'moveTo'](x + R * cos(w), y + R * sin(w)); } }
  c.closePath(); for (let i = 0; i < holes; i++) { const b = a + (i + .5) / holes * TAU, R = r * .52, h = r * .21; c.moveTo(x + R * cos(b) + h, y + R * sin(b)); c.arc(x + R * cos(b), y + R * sin(b), h, 0, TAU, true); }
  c.fillStyle = lin(x - r, y - r, x + r, y + r, col, dk); c.fill('evenodd'); el(x, y, r * .86); ink('rgba(255,240,200,.35)', 1.4); el(x, y, r * .2, r * .2, 0, dk); el(x, y, r * .1, r * .1, 0, '#fff0c4');
}
function clock(u) {
  const tick = floor(u * 16 + 1e-6), sec = u * 16 - tick, snap = tick + ease(min(1, sec * 5)); // the works move on every beat
  c.fillStyle = rad(240, 130, 330, '#7a4a35', '#4a2a28', '#23141c'); c.fillRect(0, 0, 480, 300);
  for (let i = 0; i < 12; i++) limb([[i * 44, 0], [i * 44, 300]], 1.5, 'rgba(255,220,170,.06)');
  // gear train: 48, 24, 16 and 12 teeth turn 1, 2, 3 and 4 times in one loop
  const a = snap / 16 * TAU;
  gear(96, 176, 76, 48, a, '#e9b65a', '#a8702a', 6); gear(96 + 76 * 1.5 * cos(-.95), 176 + 76 * 1.5 * sin(-.95), 38, 24, -2 * a + .13, '#d9d3c5', '#8d8779', 4); gear(96 + 76 * 1.333 * cos(.62), 176 + 76 * 1.333 * sin(.62), 25.3, 16, -3 * a + .06, '#f0855a', '#a34528', 3);
  gear(392, 86, 60, 48, -a, '#d9d3c5', '#8d8779', 6); gear(392 + 90 * cos(1.95), 86 + 90 * sin(1.95), 30, 24, 2 * a + .1, '#e9b65a', '#a8702a', 4); gear(428, 226, 45, 36, -a * 4 / 3 * 0 - a * 1, '#f0c96b', '#b17a30', 5); gear(428 - 56.3, 226 + 5, 15, 12, 3 * a + .2, '#d9d3c5', '#8d8779', 0);
  // the house of the clock
  poly([[128, 104], [240, 22], [352, 104], [340, 118], [240, 46], [140, 118]], '#8c3b34'); poly([[152, 110], [240, 47], [328, 110], [328, 252], [152, 252]], lin(152, 50, 328, 252, '#f6dfae', '#dba860')); for (let i = 0; i < 9; i++) el(146 + i * 11.6, 110 - i * 8, 4.6, 4.6, 0, '#b14d42'), el(334 - i * 11.6, 110 - i * 8, 4.6, 4.6, 0, '#b14d42');
  c.beginPath(); c.rect(152, 110, 176, 142); ink('#8a5a33', 3);
  // the little door: the bird comes out twice
  const open = max(...[[.25, .45], [.75, .95]].map(([p, q]) => ease((u - p) * 26) * ease((q - u) * 26))), out = max(...[[.27, .43], [.77, .93]].map(([p, q]) => ease((u - p) * 34) * ease((q - u) * 34))), sing = out > .9 ? max(0, sin(u * 16 * TAU / 2 - PI / 2 * 0)) : 0;
  box(222, 68, 36, 32, '#4c2630', 4); if (out > .02) at(240, 88 + 3 * (1 - out), 0, .35 + .75 * out, () => { blob([[-15, 0], [-6, -13], [9, -12], [15, 0], [7, 11], [-8, 11]], '#58b7e8'); blob([[-9, 3], [0, -2], [9, 3], [5, 10], [-5, 10]], '#fff3d6'); el(-6, -5, 2.3, 2.8, 0, '#22222e'); el(6, -5, 2.3, 2.8, 0, '#22222e'); poly([[-4.5, -1], [4.5, -1], [0, 3 + 4 * sing]], '#ffb02e'); const f = 5 * abs(sin(u * TAU * 16)); poly([[-14, 0], [-23, -2 - f], [-13, 7]], '#3f97cf'); poly([[14, 0], [23, -2 - f], [13, 7]], '#3f97cf'); limb([[0, -12], [-3, -19]], 2, '#58b7e8'); limb([[1, -12], [4, -19]], 2, '#58b7e8'); });
  for (const s of [-1, 1]) at(240 + 18 * s, 68, 0, [1 - 1.75 * open, 1], () => { box(s < 0 ? 0 : -18, 0, 18, 32, '#c9604f', 2); el(s < 0 ? 14 : -14, 17, 1.8, 1.8, 0, '#ffe08a'); });
  // dial
  el(240, 166, 53, 53, 0, '#8a5a33'); el(240, 166, 48, 48, 0, '#fffaf0'); for (let i = 0; i < 12; i++) { const b = i / 12 * TAU, k = i % 3 ? 3 : 6.4; limb([[240 + 43 * sin(b), 166 - 43 * cos(b)], [240 + (43 - k) * sin(b), 166 - (43 - k) * cos(b)]], i % 3 ? 2 : 4, '#5a3a3a'); }
  at(240, 166, 0, 1, () => { const m = snap / 16 * TAU; el(0, 0, 26); ink('#f0c8a0', 1.5); for (const [q, w, L] of [[m, 5.4, 25], [m * 4, 3.6, 37]]) { limb([[0, 0], [L * sin(q), -L * cos(q)]], w, '#3a2a48'); poly([[(L + 5) * sin(q), -(L + 5) * cos(q)], [L * sin(q) + 4 * cos(q), -L * cos(q) + 4 * sin(q)], [L * sin(q) - 4 * cos(q), -L * cos(q) - 4 * sin(q)]], '#3a2a48'); } el(0, 0, 4.6, 4.6, 0, '#e8604c'); });
  // pendulum behind a window
  box(200, 224, 80, 28, '#5a2f30', 5); const pa = .5 * sin(u * TAU * 8); limb([[240, 214], [240 + 60 * sin(pa) * .55, 214 + 60 * cos(pa)]], 4, '#e9b65a'); el(240 + 40 * sin(pa), 214 + 66 * cos(pa), 13, 13, 0, '#f6cf6e'); el(236 + 40 * sin(pa), 210 + 66 * cos(pa), 4, 4, 0, '#fff4cf');
  // animal dolls on the turning board
  c.beginPath(); c.ellipse(240, 270, 118, 17, 0, 0, TAU); fill('#7c342f'); c.beginPath(); c.ellipse(240, 265, 116, 16, 0, 0, TAU); fill('#e27a5b'); for (let i = 0; i < 20; i++) { const q = i / 20 * TAU + u * TAU; if (sin(q) > 0) el(240 + 114 * cos(q), 270 + 15 * sin(q), 2.6, 2.6, 0, '#ffe08a'); }
  Array.from({ length: 5 }, (_, i) => i / 5 * TAU + u * TAU).sort((p, q) => sin(p) - sin(q)).forEach((q) => { const i = Math.round(mod(q - u * TAU, TAU) / TAU * 5) % 5, k = .84 + .2 * sin(q), hop = 5 * abs(sin(u * TAU * 8 + i)), COL = ['#e84a5f', '#3f78d6', '#46a86b', '#a05bd0', '#f09a2e'][i]; at(240 + 88 * cos(q), 262 + 11 * sin(q) - hop, .1 * sin(u * TAU * 8 + i), k, () => { poly([[-5, -25], [5, -25], [13, 0], [-13, 0]], COL); limb([[-6, -21], [-15, -27 - 5 * sin(u * TAU * 8 + i)]], 4.4, COL); limb([[6, -21], [15, -27 + 5 * sin(u * TAU * 8 + i)]], 4.4, COL); const F = ['#ffb65c', '#fff7ec', '#9d6644', '#c9ced9', '#ffd34d'][i], E = ['#f09a3c', '#ffd3dc', '#7d4f33', '#a9b0bf', '#f2bf32'][i]; for (const d of [-1, 1]) { if (i === 0) poly([[d * 8, -34], [d * 7.5, -45], [d * 1, -39]], E); else if (i === 1) el(d * 3.6, -45, 2.7, 8, d * .16, F); else if (i === 4) continue; else el(d * 6.6, -39, 3.9, 3.9, 0, E); } el(0, -32, 8.6, 8.2, 0, F); if (i === 4) poly([[-3, -30], [3, -30], [0, -26]], '#ff8a3c'); else el(0, -29.4, 1.5, 1.1, 0, '#5a3a3a'); el(-3, -31, 1.1, 1.6, 0, '#3a2a28'); el(3, -31, 1.1, 1.6, 0, '#3a2a28'); }); });
}
const CLOCK = { bpm: 120, beats: 16, tracks: [
  ['bell', .8, 'G5:.5 C6:.5 E6 D6:.5 C6:.5 A5 F5:.5 A5:.5 C6 B5:.5 A5:.5 G5 E5:.5 G5:.5 C6 E6:.5 D6:.5 B5 G5:.5 B5:.5 D6:.5 F6:.5 E6:1 C6:1'],
  ['pluck', .5, 'C4:.5 G4:.5 E5:.5 G4:.5 F4:.5 A4:.5 C5:.5 A4:.5 F4:.5 A4:.5 C5:.5 A4:.5 C4:.5 G4:.5 E5:.5 G4:.5 A3:.5 E4:.5 C5:.5 E4:.5 G3:.5 D4:.5 B4:.5 D4:.5 G3:.5 D4:.5 F4:.5 B4:.5 C4:.5 G4:.5 E5:.5 G4:.5'],
  ['tick', .8, 't -'], ['tock', .8, '- t']] };
const CLOCK_FX = [2.3, 2.8, 6.3, 6.8].flatMap(t => [[t, 'cuckoo', 1, 784, .2], [t + .24, 'cuckoo', 1, 622, .24]]);

// ---------------------------------------------------------------- waves and Mount Fuji
function wave(u) {
  c.fillStyle = lin(0, 0, 0, 215, '#f3d9a8', '#f8ead0', '#fbe0bd'); c.fillRect(0, 0, 480, 300); el(364, 66, 31, 31, 0, '#e2543f');
  for (const [x, y, k, d] of [[96, 48, 1, 1], [300, 34, .72, -1], [420, 112, .8, 1]]) at(x + 10 * sin(u * TAU) * d, y, 0, k, () => { for (const [a, b, w] of [[-34, 0, 66], [-18, -9, 48], [-48, 9, 58]]) limb([[a, b], [a + w, b]], 8, '#fffaf0'); });
  // Fuji with its snow cap
  const F = [[104, 226], [168, 184], [214, 138], [236, 112], [266, 111], [290, 138], [340, 186], [410, 226]]; blob([...F, [410, 240], [104, 240]], lin(0, 110, 0, 226, '#3f6ea6', '#6f9cc4')); c.save(); blob([...F, [410, 240], [104, 240]]); c.clip(); poly([[190, 100], [312, 100], [312, 150], [300, 158], [289, 146], [278, 166], [266, 150], [254, 172], [243, 150], [231, 165], [221, 149], [208, 160], [190, 156]], '#fffdf6'); c.restore();
  for (let i = 0; i < 4; i++) { const x = 190 + i * 24 + 26 * sin(u * TAU + i * .4), y = 84 + 10 * cos(u * TAU * 2 + i) - i * 6, f = 5 * sin(u * TAU * 8 + i * 1.3); limb([[x - 10, y - f], [x - 3, y - 1], [x, y + 1], [x + 3, y - 1], [x + 10, y - f]], 2.6, '#34455f'); }
  // rows of rolling sea; every row runs a whole number of waves per loop
  const row = (y, h, P, n, col, foam, dir = 1) => { const p = [], f = (x) => { const q = mod((x * dir) / P - u * n, 1), s = q < .68 ? ease(q / .68) : 1 - ease((q - .68) / .32); return y - h * s; }; for (let x = -10; x <= 490; x += 5) p.push([x, f(x)]); poly([...p, [490, 310], [-10, 310]], col); limb(p, 3.4, foam); for (let k = -1; k < 480 / P + 2; k++) { const x0 = (k + .68 + mod(u * n, 1)) * P - P; const X = dir > 0 ? x0 : 480 - x0; for (let j = 0; j < 5; j++) el(X + dir * (4 + j * 6) * h / 26, f(X) + 2 + j * j * 1.5 * h / 26, (5.4 - j * .7) * h / 26, (5.4 - j * .7) * h / 26, 0, foam); limb([[X - dir * P * .16, y - h * .32], [X - dir * P * .05, y - h * .62]], 2, foam); } };
  row(222, 12, 96, 2, '#8fc0cf', '#fbf7e8', -1); row(236, 17, 120, 3, '#4f97b8', '#fbf7e8');
  const boat = (x, y, a, k) => at(x, y, a, k, () => { blob([[-50, -9], [-26, 6], [16, 7], [44, -3], [58, -18], [34, -6], [0, -3], [-30, -5]], '#d99a52'); limb([[-46, -8], [-20, 1], [20, 1], [52, -14]], 2, '#8a5428'); for (let i = 0; i < 5; i++) { const X = -26 + i * 12, r = 3 * sin(u * TAU * 8 + i * .3); limb([[X, 0], [X - 5 + r, 14]], 2, '#8a5428'); poly([[X - 5, 0], [X - 3, -11], [X + 4, -11], [X + 5, 0]], i % 2 ? '#31598f' : '#294a78'); el(X + .5, -15, 4.2, 4.2, 0, '#f6d3b3'); poly([[X - 6, -16], [X + .5, -22], [X + 7, -16]], '#f0dca0'); } });
  boat(334 + 8 * sin(u * TAU), 236 + 8 * sin(u * TAU * 3 + .5), .14 * sin(u * TAU * 3 + 1.7), .92);
  row(254, 22, 160, 3, '#2f6f9f', '#fbf7e8', -1);
  // the great wave: breathes, its foam reaches out like fingers
  const b = sin(u * TAU), g = sin(u * TAU * 2 + .6), T = [122 + 8 * b, 74 - 7 * b], curl = [[-20, 310], [-20, 168], [8, 122 - 4 * b], [48, 86 - 7 * b], [92, 68 - 8 * b], [T[0] + 8, T[1] - 4], [T[0] + 40, T[1] + 14 + 2 * g], [T[0] + 58, T[1] + 40 + 4 * g], [T[0] + 44, T[1] + 36 + 3 * g], [T[0] + 18, T[1] + 32], [T[0] - 6, T[1] + 48], [104, 150], [116, 188], [156, 222], [210, 246], [210, 310]];
  blob(curl, lin(0, 70, 120, 280, '#2b6aa3', '#1d4a80', '#163a68')); for (let i = 0; i < 5; i++) { const o = i * 15; blob([[-14 + o * .9, 300], [-10 + o * .7, 200 - o * .2], [18 + o * .72, 138 + o * .32 - 4 * b], [54 + o * .55, 106 + o * .5 - 6 * b], [88 + o * .22, 92 + o * .45 - 7 * b]], null, false); ink(i % 2 ? '#7fb6d9' : '#bfe0ee', 3.6 - i * .35); }
  const edge = [[8, 122 - 4 * b], [48, 86 - 7 * b], [92, 68 - 8 * b], [T[0] + 8, T[1] - 4], [T[0] + 40, T[1] + 14 + 2 * g], [T[0] + 58, T[1] + 40 + 4 * g]]; blob(edge, null, false); ink('#fdfaf0', 11);
  for (let i = 0; i < 17; i++) { const v = i / 16 * 4.999, k = floor(v), q = v - k, x = mix(edge[k][0], edge[k + 1][0], q), y = mix(edge[k][1], edge[k + 1][1], q), a = mix(.4, 2.1, i / 16) + .16 * sin(u * TAU * 2 + i), L = 9 + 8 * (i / 16) + 3 * sin(u * TAU * 3 + i * 1.9); for (const d of [-.42, .1, .55]) { limb([[x, y], [x + L * cos(a + d), y + L * sin(a + d)]], 4.4, '#fdfaf0'); el(x + (L + 3) * cos(a + d + .22), y + (L + 3) * sin(a + d + .22), 2.8, 2.8, 0, '#fdfaf0'); } }
  for (let i = 0; i < 26; i++) { const q = mod(u * 2 + rnd(i), 1), x = T[0] + 20 + 74 * rnd(i, 1) + 34 * q, y = T[1] + 6 - 24 * sin(q * PI) + 64 * q * q + 26 * rnd(i, 2); el(x, y, 2.3 * (1 - q * .4), 2.3 * (1 - q * .4), 0, '#fdfaf0'); }
  row(280, 24, 240, 4, '#1f4f86', '#fdfaf0'); boat(150 + 10 * sin(u * TAU + 2), 270 + 9 * sin(u * TAU * 4 + 1), .16 * sin(u * TAU * 4 + 2.4), 1.12); row(302, 22, 160, 4, '#173c6c', '#e9f2ee', -1);
}
const WAVE = { bpm: 90, beats: 12, tracks: [
  ['koto', 1, 'E5:.5 F5:.5 A5 B5:.5 C6:.5 B5 A5:.5 F5:.5 E5 C5:.5 B4:.5 A4:.5 B4:.5 C5:.5 E5:.5 F5:1 E5:1 -:1'],
  ['koto', .6, 'A3:.5 E4:.5 A4:.5 E4:.5 F3:.5 C4:.5 F4:.5 C4:.5 E3:.5 B3:.5 E4:.5 B3:.5 A3:.5 E4:.5 A4:.5 C5:.5 F3:.5 C4:.5 F4:.5 A4:.5 E3:.5 B3:.5 E4:.5 B4:.5'],
  ['flute', .5, '-:4 E5:2 F5:1 E5:1 C5:2 B4:2'], ['taiko', .4, 't:3 t:2 t:1'], ['sea', 1, 's:3']] };

// ---------------------------------------------------------------- animal parade
function animal(x, y, k, ph, go) { const b = abs(sin(ph)), s = sin(ph); at(x, y - 7 * b * k, .045 * s, k, () => go(s, b)); }
const legs = (s, w, col, dy = 0) => { for (const d of [-1, 1]) { const up = max(0, d * s); limb([[d * w, -18 + dy], [d * w + 6 * up, -7 - 9 * up]], 11, col); el(d * w + 7 * up + 2, -4 - 9 * up, 8, 5, 0, col); } };
const eyes = (x, y, d, r = 2.6) => { for (const s of [-1, 1]) { el(x + s * d, y, r, r * 1.25, 0, '#33262c'); el(x + s * d + .8, y - 1, r * .36, r * .4, 0, '#fff'); } };
function parade(u) {
  c.fillStyle = lin(0, 0, 0, 230, '#7fd0f7', '#c9efff', '#fff3d8'); c.fillRect(0, 0, 480, 300);
  for (const [x, y, k] of [[70, 44, 1], [230, 30, .7], [396, 56, 1.1]]) at(x + 8 * sin(u * TAU + x), y, 0, k, () => blob([[-44, 8], [-38, -6], [-20, -8], [-4, -19], [14, -12], [28, -10], [44, 2], [40, 10]], '#fff'));
  // balloons, hills, town
  for (const [x, y, a, b, ph] of [[120, 84, '#ff7d92', '#ffe27a', 0], [356, 58, '#6fc3ff', '#fff', 2]]) at(x + 6 * sin(u * TAU + ph), y + 6 * cos(u * TAU + ph), .04 * sin(u * TAU + ph), 1, () => { blob([[0, -26], [19, -12], [17, 9], [6, 24], [-6, 24], [-17, 9], [-19, -12]], a); blob([[0, -26], [7, -10], [6, 10], [3, 24], [-3, 24], [-6, 10], [-7, -10]], b); limb([[-5, 24], [-4, 33]], 1.2, '#7a5a48'); limb([[5, 24], [4, 33]], 1.2, '#7a5a48'); box(-6, 33, 12, 8, '#b5794a', 2); });
  slide(480, 1, u, () => blob([[-60, 240], [0, 190], [70, 170], [140, 196], [220, 176], [300, 196], [390, 172], [470, 194], [540, 240]], '#a9dc8f'));
  slide(320, 3, u, () => { [[0, 54, 62, '#ff9f8c', '#d4604f'], [62, 44, 48, '#ffe08a', '#c98a34'], [114, 58, 72, '#9fd8f4', '#4a86b8'], [180, 46, 54, '#ffc2dc', '#c65f92'], [234, 60, 64, '#c9e8a4', '#6b9e48']].forEach(([x, w, h, a, r], j) => { box(x, 226 - h, w, h + 6, a); poly([[x - 5, 226 - h], [x + w / 2, 206 - h], [x + w + 5, 226 - h]], r); for (let i = 0; i < 2; i++) for (let q = 0; q < (h > 60 ? 2 : 1); q++) { box(x + 8 + i * (w - 28), 236 - h + q * 24, 12, 14, '#fffbe8', 2); limb([[x + 14 + i * (w - 28), 236 - h + q * 24], [x + 14 + i * (w - 28), 250 - h + q * 24]], 1.3, r); } }); });
  // flags on a line
  slide(240, 3, u, (n) => { c.beginPath(); c.moveTo(0, 96); c.quadraticCurveTo(120, 146, 240, 96); ink('#8a6a5a', 1.6); for (let i = 0; i < 9; i++) { const v = (i + .5) / 9, x = 240 * v, y = 96 + 100 * v * (1 - v); poly([[x - 9, y], [x + 9, y], [x + 1.5 * sin(u * TAU * 8 + i), y + 18]], ['#ff6b81', '#ffd34d', '#5cc8f0', '#8fd46a', '#b58cf0'][mod(i + n * 9, 5)]); } });
  box(0, 232, 480, 68, lin(0, 232, 0, 300, '#f2d6ab', '#dcb47e')); box(0, 230, 480, 7, '#fff3dc'); slide(60, 16, u, () => el(20, 285, 9, 2.6, 0, '#c99d68'));
  const st = u * TAU * 8, sh = (x, w) => el(x, 268, w, 5, 0, 'rgba(110,70,30,.28)'); [[438, 26], [372, 24], [300, 34], [214, 46], [124, 26], [52, 30]].forEach(q => sh(...q));
  // cat with the baton leads the way
  animal(438, 268, .98, st, (s) => { limb([[-10, -26], [-26, -34], [-26, -52 + 3 * s]], 6, '#ffb65c'); legs(s, 7, '#fff7ec'); blob([[-14, -18], [-13, -44], [13, -44], [15, -18], [0, -13]], '#e84a5f'); for (let i = 0; i < 3; i++) el(0, -38 + i * 8, 1.9, 1.9, 0, '#ffe27a'); limb([[-11, -40], [-22, -28]], 7, '#e84a5f'); limb([[11, -40], [22, -52 - 7 * s]], 7, '#e84a5f'); limb([[22, -70 - 9 * s], [24, -34 - 5 * s]], 3, '#b5794a'); el(22, -72 - 9 * s, 5, 5, 0, '#ffd34d'); poly([[-16, -68], [-13, -84], [-3, -76]], '#ffb65c'); poly([[4, -76], [13, -84], [16, -68]], '#fff7ec'); el(0, -61, 18.5, 16, 0, '#fff7ec'); blob([[-18, -62], [-13, -75], [0, -77], [-3, -65], [-9, -58]], '#ffb65c'); eyes(3, -61, 6.6); el(3, -55.5, 2, 1.4, 0, '#ff7f8e'); box(-9, -93, 18, 17, '#3f61b8', 3); box(-12, -79, 24, 4, '#ffd34d', 2); });
  // rabbit with a trumpet
  animal(372, 268, .98, st + PI, (s) => { legs(s, 7, '#fff'); blob([[-13, -17], [-12, -42], [12, -42], [14, -17], [0, -12]], '#5a8ee0'); for (const d of [-1, 1]) at(d * 7, -72, d * .12 + .07 * sin(st * 2), 1, () => { el(0, -15, 5.6, 17, 0, '#fff'); el(0, -14, 2.7, 12, 0, '#ffc2d0'); }); el(0, -60, 16.5, 15, 0, '#fff'); eyes(4, -61, 6); el(-6, -55, 3.2, 2, 0, '#ffc2d0'); limb([[12, -53], [40, -57 - 2 * s]], 4, '#e8b03a'); poly([[36, -61 - 2 * s], [50, -70 - 2 * s], [52, -45 - 2 * s], [36, -53 - 2 * s]], '#ffcf4a'); limb([[-10, -38], [14, -46], [22, -53]], 7, '#5a8ee0'); for (let i = 0; i < 2; i++) { const q = mod(u * 8 + i * .5, 1); c.globalAlpha = 1 - q; at(56 + 16 * q, -68 - 28 * q, .2, 1, () => { el(0, 0, 4.4, 3.4, -.3, '#7a4fc0'); limb([[4, -1], [4, -15], [10, -12]], 1.9, '#7a4fc0'); }); c.globalAlpha = 1; } });
  // bear with the big drum
  animal(300, 268, 1.08, st, (s) => { legs(s, 10, '#8f5a3c'); blob([[-20, -17], [-19, -48], [19, -48], [21, -17], [0, -11]], '#9d6644'); el(-15, -80, 8, 8, 0, '#8f5a3c'); el(15, -80, 8, 8, 0, '#8f5a3c'); el(15, -80, 4, 4, 0, '#e8b48a'); el(-15, -80, 4, 4, 0, '#e8b48a'); el(0, -66, 22, 19.5, 0, '#9d6644'); el(3, -59, 9.6, 7.6, 0, '#f0cba6'); el(4, -62, 3.4, 2.4, 0, '#33262c'); eyes(3, -70, 9); el(8, -30, 24, 24, 0, '#e84a5f'); el(8, -30, 19.5, 19.5, 0, '#fff6e2'); star(8, -30, 11, 5, .45); fill('#ffd34d'); const hit = max(0, sin(st)), h2 = max(0, -sin(st)); limb([[-16, -44], [-24 + 12 * hit, -34]], 8.6, '#8f5a3c'); limb([[-24 + 12 * hit, -34], [-6 + 9 * hit, -46 + 9 * hit]], 3, '#c98a4a'); el(-6 + 9 * hit, -46 + 9 * hit, 5, 5, 0, '#fff'); limb([[17, -45], [35 - 6 * h2, -38]], 8.6, '#8f5a3c'); limb([[35 - 6 * h2, -38], [28 - 7 * h2, -52 + 13 * h2]], 3, '#c98a4a'); el(28 - 7 * h2, -52 + 13 * h2, 5, 5, 0, '#fff'); });
  // elephant with a passenger
  animal(214, 268, 1.14, st + PI, (s) => { for (const [x, d] of [[-24, 1], [14, -1], [-10, -1], [26, 1]]) { const up = max(0, d * s) * 7; limb([[x, -26], [x + up * .5, -8 - up]], 14, x === -10 || x === 14 ? '#8ea3c6' : '#a5b9da'); } blob([[-40, -30], [-36, -58], [-8, -68], [22, -62], [34, -40], [28, -24], [-30, -20]], '#a5b9da'); blob([[-28, -62], [0, -69], [14, -62], [16, -38], [-6, -33], [-28, -38]], '#ff8fa8'); limb([[-28, -39], [-6, -34], [16, -39]], 3.4, '#ffe27a'); limb([[-39, -46], [-49, -36 + 4 * s]], 4, '#8ea3c6'); el(38, -62, 21, 19.5, 0, '#a5b9da'); const tr = [[52, -56], [66, -50], [70, -66 - 4 * s], [80, -82 - 6 * s]]; blob(tr, null, false); ink('#a5b9da', 11); el(80, -84 - 6 * s, 5, 5, 0, '#8ea3c6'); at(24, -62, .22 * sin(st * 1) * .6, 1, () => { el(-6, 2, 14, 18, .2, '#8ea3c6'); el(-5, 3, 9, 12.5, .2, '#ffc2d0'); }); el(45, -67, 2.7, 3.4, 0, '#33262c'); el(43, -57, 4, 2.4, 0, '#ffb0c0'); for (let i = 0; i < 6; i++) { const q = mod(u * 8 + i / 6, 1), a = -PI / 2 + (i - 2.5) * .28; el(82 + 34 * q * cos(a), -90 - 6 * s + 34 * q * sin(a) + 26 * q * q, 2.7 * (1 - q * .5), 3.2 * (1 - q * .5), 0, '#58b7f0'); }
    at(-8, -66, .06 * s, .62, () => { blob([[-13, 0], [-12, -26], [12, -26], [13, 0]], '#ffd34d'); el(0, -36, 15, 14, 0, '#ffd34d'); eyes(3, -38, 5.4, 2.8); poly([[-3, -34], [10, -34], [4, -28]], '#ff8a3c'); limb([[-10, -20], [-24, -28 - 6 * s]], 7, '#f2bf32'); limb([[10, -20], [23, -40 - 6 * s]], 7, '#f2bf32'); limb([[23, -20 - 6 * s], [23, -74 - 6 * s]], 2.6, '#b5794a'); poly([[23, -74 - 6 * s], [58, -68 - 6 * s + 4 * sin(st * 2)], [23, -52 - 6 * s]], '#ff6b81'); }); });
  // penguin with cymbals, frog with a flute... and a hedgehog that is a little late
  animal(124, 268, .96, st, (s) => { for (const d of [-1, 1]) el(d * 8 + 3, -4 - 7 * max(0, d * s), 8, 4, 0, '#ffa93c'); blob([[-17, -8], [-18, -44], [-10, -70], [10, -70], [18, -44], [17, -8], [0, -4]], '#33466e'); blob([[-9, -9], [-11, -38], [2, -50], [14, -38], [12, -9]], '#fff'); el(4, -58, 11.5, 9, 0, '#fff'); eyes(6, -59, 5, 2.4); poly([[3, -56], [14, -53], [4, -50]], '#ffa93c'); el(-3, -53, 3, 1.9, 0, '#ffc2d0'); const q = 9 + 9 * abs(sin(st)); for (const d of [-1, 1]) { limb([[d * 14, -40], [d * q + 4, -30]], 7, '#33466e'); el(d * q + 4, -29, 4, 13, 0, '#ffcf4a'); } box(-10, -80, 20, 11, '#e84a5f', 3); limb([[-13, -70], [13, -70]], 3.6, '#ffd34d'); });
  animal(52, 268, .92, st + PI, (s) => { for (const d of [-1, 1]) el(d * 10 + 4, -4 - 7 * max(0, d * s), 7, 4.5, 0, '#f2c79c'); star(-4, -30, 30, 15, .8, .1); fill('#8a5c42'); star(-4, -30, 22, 13, .8, .3); fill('#a8765a'); blob([[-6, -8], [-2, -40], [16, -44], [34, -27], [24, -10], [8, -5]], '#fbe0bd'); el(35, -27, 4, 4, 0, '#33262c'); eyes(18, -31, 6, 2.4); el(13, -22, 3.6, 2.2, 0, '#ffb0c0'); limb([[14, -14], [30, -17], [40, -38 - 3 * s]], 3, '#5fae4a'); at(41, -43 - 3 * s, .3 * s, 1, () => { for (let i = 0; i < 6; i++) el(6 * cos(i / 6 * TAU), 6 * sin(i / 6 * TAU), 4, 4, 0, '#ff8fb4'); el(0, 0, 3.4, 3.4, 0, '#ffe27a'); }); });
  for (let i = 0; i < 36; i++) { const n = 1 + floor(rnd(i, 3) * 2), y = mod(rnd(i) * 310 + u * n * 310, 310) - 8, x = mod(rnd(i, 1) * 500 - u * 500 + 10 * sin(u * TAU * 3 + i), 500) - 10; at(x, y, u * TAU * (2 + i % 3) + i, [1, max(.3, abs(cos(u * TAU * 4 + i)))], () => box(-3.4, -2.2, 6.8, 4.4, ['#ff6b81', '#ffd34d', '#5cc8f0', '#8fd46a', '#b58cf0'][i % 5])); }
}
const PARADE = { bpm: 120, beats: 16, tracks: [
  ['horn', 1, 'C5:.75 C5:.25 E5:.5 G5:.5 E5:.5 C5:.5 G4 F4:.75 A4:.25 C5:.5 F5:.5 E5:1 D5:1 C5:.75 C5:.25 E5:.5 G5:.5 A5:.5 G5:.5 E5 D5:.5 G5:.5 F5:.5 D5:.5 C5:1 -:1'],
  ['flute', .5, 'E6:.5 -:.5 G6:.5 -:.5 E6:.25 F6:.25 G6:.5 E6 F6:.5 -:.5 A6:.5 -:.5 G6:.5 F6:.5 D6 E6:.5 -:.5 G6:.5 -:.5 A6:.25 B6:.25 C7:.5 G6 F6:.5 D6:.5 B5:.5 D6:.5 C6 -'],
  ['bass', 1, 'C3:.5 -:.5 G2:.5 -:.5 C3:.5 -:.5 G2:.5 -:.5 F2:.5 -:.5 C3:.5 -:.5 G2:.5 -:.5 D3:.5 -:.5 C3:.5 -:.5 G2:.5 -:.5 A2:.5 -:.5 E3:.5 -:.5 G2:.5 -:.5 G2:.5 -:.5 C3:.5 G2:.5 C3:.5 -:.5'],
  ['taiko', .4, 't t'], ['snare', .6, '-:.5 s:.5 -:.5 s:.25 s:.25'], ['bell', .25, 'G6:1 -:1']] };

// ---------------------------------------------------------------- ball, star and friends
function shapes(u) {
  c.fillStyle = lin(0, 0, 480, 300, '#fff1cf', '#ffdcd6', '#d5ecff'); c.fillRect(0, 0, 480, 300);
  slide(60, 4, u, (i) => { for (let j = 0; j < 5; j++) el(30, 26 + j * 48 + (mod(i, 2) ? 24 : 0) * 0, 4, 4, 0, 'rgba(255,255,255,.8)'); });
  blob([[-20, 310], [-20, 250], [90, 242], [240, 250], [390, 240], [500, 250], [500, 310]], '#8fd3a8'); blob([[-20, 310], [-20, 268], [120, 262], [300, 270], [500, 260], [500, 310]], '#72c293');
  const face = (y, d, k = 1, wink = 0) => { for (const s of [-1, 1]) { el(s * d, y, 3.6 * k, wink && s > 0 ? .9 : 4.8 * k, 0, '#3a2a3c'); if (!(wink && s > 0)) el(s * d + 1.2 * k, y - 1.6 * k, 1.2 * k, 1.4 * k, 0, '#fff'); el(s * (d + 7 * k), y + 7 * k, 4 * k, 2.4 * k, 0, 'rgba(255,120,130,.6)'); } c.beginPath(); c.arc(0, y + 4 * k, 4.6 * k, .15 * PI, .85 * PI); ink('#3a2a3c', 2.2 * k); };
  // bouncing ball: squashes on the ground, stretches in the air
  { const q = mod(u * 8, 1), h = 4 * q * (1 - q), v = abs(1 - 2 * q), sq = q < .08 || q > .92 ? 1 - .3 * (1 - min(q, 1 - q) / .08) : 1 + .1 * v * h * 2, y = 250 - 32 * sq - 128 * h; el(84, 254, 34 - 14 * h, 5.5 - 2 * h, 0, 'rgba(40,90,70,.3)'); at(84, y, 0, [1 / sq, sq], () => { el(0, 0, 32, 32, 0, '#ff5a72'); c.save(); el(0, 0, 32, 32); c.clip(); at(0, 0, u * TAU, 1, () => { for (let i = 0; i < 3; i++) blob([[0, 0], [40 * cos(i * TAU / 3), 40 * sin(i * TAU / 3)], [40 * cos(i * TAU / 3 + 1), 40 * sin(i * TAU / 3 + 1)]], '#ffb2be'); }); c.restore(); el(-11, -14, 7, 5, -.6, '#fff'); face(0, 9); }); }
  // star: spins in the sky, points breathing
  at(236, 92 + 9 * sin(u * TAU * 2), 0, 1, () => { at(0, 0, u * TAU, 1, () => { const r = 56 + 6 * sin(u * TAU * 4); c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, R = r * (.74 + .24 * cos(5 * a)); c[i ? 'lineTo' : 'moveTo'](R * sin(a), -R * cos(a)); } c.closePath(); fill('#ffc73a'); ink('#f29a1f', 4); }); face(0, 11, 1.1, mod(u * 4, 1) > .9); });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - u * TAU * 2; star(236 + 86 * cos(a), 92 + 50 * sin(a), 7 + 2 * sin(u * TAU * 8 + i), 4, .35); fill(i % 2 ? '#ff8fb4' : '#7ec8ff'); }
  // cube on two legs walks to and fro
  { const x = 240 + 58 * sin(u * TAU), d = cos(u * TAU) > 0 ? 1 : -1, w = u * TAU * 8, b = 4 * abs(sin(w)); el(x, 256, 30, 5, 0, 'rgba(40,90,70,.3)'); for (const s of [-1, 1]) { const f = sin(w + (s > 0 ? PI : 0)); limb([[x + s * 11, 226 - b], [x + s * 11 + 11 * f * d, 246 - 6 * max(0, cos(w + (s > 0 ? PI : 0)))]], 7, '#3f6fd8'); el(x + s * 11 + 11 * f * d + 4 * d, 249 - 6 * max(0, cos(w + (s > 0 ? PI : 0))), 8, 5, 0, '#2c4fa0'); } at(x, 203 - b, .05 * sin(w), [d, 1], () => { box(-27, -26, 54, 52, '#5b8df0', 11); box(-27, 12, 54, 14, '#4a78d8', 7); for (const s of [-1, 1]) limb([[s * 26, 0], [s * 38, 9 * sin(w + s) - 2]], 7, '#3f6fd8'); at(4, -4, 0, 1, () => face(0, 9)); }); }
  // triangle jumps over the ground, turning
  { const q = mod(u * 4, 1), h = 4 * q * (1 - q), x = 396; el(x, 254, 30 - 10 * h, 5, 0, 'rgba(40,90,70,.3)'); at(x, 221 - 104 * h, ease(q) * TAU, 1, () => { c.beginPath(); const P = [[0, -38], [35, 24], [-35, 24]]; for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3], m = [mix(a[0], b[0], .16), mix(a[1], b[1], .16)], n = [mix(a[0], b[0], .84), mix(a[1], b[1], .84)]; c[i ? 'lineTo' : 'moveTo'](...m); c.lineTo(...n); c.quadraticCurveTo(...b, mix(b[0], P[(i + 2) % 3][0], .16), mix(b[1], P[(i + 2) % 3][1], .16)); } c.closePath(); fill('#5cc88f'); ink('#38a06c', 4); face(4, 8); }); }
  for (let i = 0; i < 9; i++) { const x = 20 + i * 56, k = .8 + .3 * rnd(i), s = .1 * sin(u * TAU * 2 + i); at(x, 284, s, k, () => { limb([[0, 14], [0, -8]], 3, '#3f9e63'); for (let j = 0; j < 5; j++) el(7 * cos(j / 5 * TAU), -14 + 7 * sin(j / 5 * TAU), 5, 5, 0, ['#fff', '#ffb2c8', '#ffe27a'][i % 3]); el(0, -14, 4, 4, 0, '#ff9d3c'); }); }
}
const SHAPES = { bpm: 120, beats: 16, tracks: [
  ['pluck', 1, 'C5:.5 E5:.5 G5:.5 E5:.5 A5:.5 G5:.5 E5 F5:.5 A5:.5 C6:.5 A5:.5 G5:1 -:1 C5:.5 E5:.5 G5:.5 E5:.5 A5:.5 B5:.5 C6 D5:.5 F5:.5 B4:.5 D5:.5 C5:1 -:1'],
  ['bass', .8, 'C3 G2 A2 E3 F2 C3 G2 D3 C3 G2 A2 E3 G2 G2 C3 C3'], ['wood', .8, '-:.5 w:.5 -:.5 w:.25 w:.25'], ['hat', .8, 'h:.5']] };

// ---------------------------------------------------------------- the list
const scene = (dur, paint, song, fx = [], extra = {}) => ({ dur, w: 480, h: 300, sample: true, song, fx, paint, ...extra });
const LIST = {
  run: () => scene(8, run, RUN, Array.from({ length: 13 }, (_, i) => [[i * 8 / 13, 'step', .6], [mod(i * 8 / 13 + .13, 8), 'step', .5]]).flat()),
  aqua: () => scene(8, aqua, AQUA),
  hanabi: () => scene(8, hanabi, HANABI, HANABI_FX),
  stage: () => scene(9.6, stage, STAGE, [], { load: loadStar }),
  parade: () => scene(8, parade, PARADE),
  clock: () => scene(8, clock, CLOCK, CLOCK_FX),
  wave: () => scene(8, wave, WAVE),
  shapes: () => scene(8, shapes, SHAPES, [...Array.from({ length: 8 }, (_, i) => [i, 'boing', 1]), ...Array.from({ length: 16 }, (_, i) => [i / 2 + .25, 'step', .5])]),
};
export const SCENES = Object.keys(LIST);
/** A sample as a video source: draw(time, ctx, w, h) paints one frame, notes is everything to be heard in one loop. */
export function sceneSource(name) {
  const s = LIST[LIST[name] ? name : SCENES[0]](), notes = compile(s.song).concat(s.fx.map(([t, inst, v = 1, f = 0, d = .3]) => ({ t, inst, v, d, f }))).sort((a, b) => a.t - b.t);
  return { w: s.w, h: s.h, dur: s.dur, sample: true, name, notes, load: s.load,
    paint(time, ctx, w, h) { const t = mod(time, s.dur); c = ctx; c.save(); c.scale(w / s.w, h / s.h); c.lineCap = c.lineJoin = 'round'; s.paint(t / s.dur, t); c.restore(); } };
}
