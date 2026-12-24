#!/usr/bin/env python3
"""Fonts served by the site itself, so that opening a page asks no other server for them.

  python3 tools/build_fonts.py SRC      (needs: pip install fonttools brotli)

SRC holds the originals from https://github.com/google/fonts (both under the SIL Open Font License 1.1):
  ofl/zenmarugothic/ZenMaruGothic-Medium.ttf, ofl/zenmarugothic/ZenMaruGothic-Bold.ttf, ofl/notoemoji/NotoEmoji[wght].ttf
Writes assets/fonts/, css/fonts.css and the list in js/emoji.js: the interface font cut down to the characters
the pages use, and the emoji for the text mode.
Run it again when new words bring new characters.
"""
import glob, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
from fontTools.varLib import instancer

src = sys.argv[1].rstrip('/') + '/'
LATIN = set(map(chr, [*range(0x20, 0x7f), *range(0xa0, 0x180), *range(0x2010, 0x2023), 0x2026, 0x20ac, 0x2122]))
text = set(map(chr, [*range(0x3000, 0x3100), *range(0xff01, 0xff5f)]))
for f in ['index.html', *glob.glob('js/*.js'), *glob.glob('guide/**/index.html', recursive=True)]:
    if '/zh/' not in f:  # Chinese pages use the fonts of the system
        text |= set(open(f, encoding='utf-8').read())


def save(font, out, codes):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'mark', 'mkmk', 'liga', 'ccmp', 'locl', 'palt']; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    s = subset.Subsetter(o); s.populate(unicodes=codes); s.subset(font)
    subset.save_font(font, 'assets/fonts/' + out + '.woff2', o)


def ranges(codes):
    out = []
    for c in sorted(codes):
        if out and out[-1][1] == c - 1: out[-1][1] = c
        else: out.append([c, c])
    return [f'{a:x}-{b:x}' if b > a else f'{a:x}' for a, b in out]


css = ['/* Made by tools/build_fonts.py. Zen Maru Gothic and Noto Emoji: SIL Open Font License 1.1, see /licenses.txt */']
for w, n in ((500, 'Medium'), (700, 'Bold')):
    for part, chars in (('latin', LATIN), ('ja', text - LATIN)):
        font = TTFont(src + f'ZenMaruGothic-{n}.ttf'); codes = [c for c in map(ord, chars) if c in font.getBestCmap()]
        save(font, f'zen-maru-{w}-{part}', codes)
        css.append(f"@font-face {{ font-family: 'Zen Maru Gothic'; font-weight: {w}; font-display: swap; src: url(/assets/fonts/zen-maru-{w}-{part}.woff2) format('woff2'); unicode-range: {', '.join('U+' + r for r in ranges(codes))}; }}")

# The emoji sit on private code points (js/emoji.js does the same sum), so that no device puts its own,
# not freely licensed, pictures in their place.
font = instancer.instantiateVariableFont(TTFont(src + 'NotoEmoji[wght].ttf'), {'wght': 400})
known = [c for c in sorted(font.getBestCmap()) if 0x20 < c < 0xfe00 or 0x1f000 <= c < 0x20000]
o = subset.Options(); o.layout_features = ['*']; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
s = subset.Subsetter(o); s.populate(unicodes=[0x20, *known]); s.subset(font)
best = font.getBestCmap(); moved = {0x20: best[0x20], **{0xF0000 | c & 0xFFFF: best[c] for c in known}}
assert len(moved) == len(known) + 1
tables = []
for fmt, enc, m in ((4, 1, {0x20: best[0x20]}), (12, 10, moved)):
    t = CmapSubtable.newSubtable(fmt); t.platformID, t.platEncID, t.language, t.cmap = 3, enc, 0, m; tables.append(t)
font['cmap'].tables = tables
font.flavor = 'woff2'; font.save('assets/fonts/noto-emoji.woff2')
css.append("@font-face { font-family: 'Noto Emoji Moved'; font-display: block; src: url(/assets/fonts/noto-emoji.woff2) format('woff2'); }")
open('css/fonts.css', 'w').write('\n'.join(css) + '\n')

js = open('js/emoji.js', encoding='utf-8').read()
new = "const KNOWN = '" + ' '.join(ranges(known)) + "';"
open('js/emoji.js', 'w', encoding='utf-8').write(re.sub(r"const KNOWN = '.*';", new, js))
