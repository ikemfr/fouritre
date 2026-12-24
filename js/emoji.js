// Emoji for the text mode, always drawn with Noto Emoji (SIL Open Font License) from assets/fonts:
// what the board traces can be saved and published, and the emoji pictures of phones and computers are not free for that.
// The font keeps its emoji on private code points, so the device never swaps in its own. Made by tools/build_fonts.py.
const KNOWN = '23 2a 30-39 a9 ae 200d 203c 2049 20e3 2122 2139 2194-2199 21a9-21aa 231a-231b 2328 23cf 23e9-23f3 23f8-23fa 24c2 25aa-25ab 25b6 25c0 25fb-25fe 2600-2604 260e 2611 2614-2615 2618 261d 2620 2622-2623 2626 262a 262e-262f 2638-263a 2640 2642 2648-2653 265f-2660 2663 2665-2666 2668 267b 267e-267f 2692-2697 2699 269b-269c 26a0-26a1 26a7 26aa-26ab 26b0-26b1 26bd-26be 26c4-26c5 26c8 26ce-26cf 26d1 26d3-26d4 26e9-26ea 26f0-26f5 26f7-26fa 26fd 2702 2705 2708-270d 270f 2712 2714 2716 271d 2721 2728 2733-2734 2744 2747 274c 274e 2753-2755 2757 2763-2764 2795-2797 27a1 27b0 27bf 2934-2935 2b05-2b07 2b1b-2b1c 2b50 2b55 3030 303d 3297 3299 1f004 1f0cf 1f170-1f171 1f17e-1f17f 1f18e 1f191-1f19a 1f1e6-1f1ff 1f201-1f202 1f21a 1f22f 1f232-1f23a 1f250-1f251 1f300-1f321 1f324-1f393 1f396-1f397 1f399-1f39b 1f39e-1f3f0 1f3f3-1f3f5 1f3f7-1f4fd 1f4ff-1f53d 1f549-1f54e 1f550-1f567 1f56f-1f570 1f573-1f57a 1f587 1f58a-1f58d 1f590 1f595-1f596 1f5a4-1f5a5 1f5a8 1f5b1-1f5b2 1f5bc 1f5c2-1f5c4 1f5d1-1f5d3 1f5dc-1f5de 1f5e1 1f5e3 1f5e8 1f5ef 1f5f3 1f5fa-1f64f 1f680-1f6c5 1f6cb-1f6d2 1f6d5-1f6d7 1f6dc-1f6e5 1f6e9 1f6eb-1f6ec 1f6f0 1f6f3-1f6fc 1f7e0-1f7eb 1f7f0 1f90c-1f93a 1f93c-1f945 1f947-1f9ff 1fa70-1fa7c 1fa80-1fa88 1fa90-1fabd 1fabf-1fac5 1face-1fadb 1fae0-1fae8 1faf0-1faf8';
const has = KNOWN.split(' ').map(r => r.split('-').map(h => parseInt(h, 16))), known = (c) => has.some(([a, b = a]) => c >= a && c <= b);
const FAMILY = "'Noto Emoji Moved'", ANY = /(?![©®™])\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;

export const isEmoji = (s) => ANY.test(s);
/** The emoji `s` on the code points of the font ('' if the font does not have it). */
const moved = (s) => [...s].map(q => q.codePointAt(0)).filter(known).map(c => String.fromCodePoint(0xF0000 | c & 0xFFFF)).join('');
export const loadEmoji = () => document.fonts.load(`80px ${FAMILY}`, moved('\u{1F600}'));

const graphemes = (l) => (window.Intl && Intl.Segmenter) ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(l)].map(x => x.segment) : [...l];
/** Cuts a line into characters { ch, emoji, x, w } for the font `font` ("80px serif") and gives its width. */
export function layout(ctx, line, size, font) {
  const out = []; let x = 0;
  for (const ch of graphemes(line)) {
    const emoji = isEmoji(ch), q = { ch: emoji ? moved(ch) : ch, emoji, x, font: `${size}px ${emoji ? FAMILY : font}` };
    ctx.font = q.font; q.w = ctx.measureText(q.ch).width; x += q.w; out.push(q);
  }
  return { chars: out, w: x };
}
/** Draws one character of a line that starts at x, y (vertically centred). */
export function put(ctx, q, x, y) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = q.font; ctx.fillText(q.ch, x + q.x, y); }
