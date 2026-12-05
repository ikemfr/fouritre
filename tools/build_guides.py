#!/usr/bin/env python3
"""Generate the usage guides in every language (guide/en, guide/es, guide/pt, guide/zh, guide/ = Japanese).

All languages share the template below so that their structure stays in sync.
The text for each language lives in tools/guide_text.py.
Run:  python3 tools/build_guides.py
"""
import json
import os

from guide_text import T

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://fouritre.vercel.app'
UPDATED = '2026-12-05'

LANGS = [  # code, path, hreflang, label
    ('en', '/guide/en/', 'en', 'English'),
    ('es', '/guide/es/', 'es', 'Español'),
    ('pt', '/guide/pt/', 'pt', 'Português'),
    ('zh', '/guide/zh/', 'zh-Hans', '中文'),
    ('ja', '/guide/', 'ja', '日本語'),
]
OG_LOCALE = {'en': 'en_US', 'es': 'es_ES', 'pt': 'pt_BR', 'zh': 'zh_CN', 'ja': 'ja_JP'}
EXTRA_FONT = {'zh': '&family=Noto+Sans+SC:wght@400;500;700', 'ja': '&family=Noto+Sans+JP:wght@400;500;700'}


def hreflang_links():
    out = [f'<link rel="alternate" hreflang="{h}" href="{SITE}{p}">' for _, p, h, _ in LANGS]
    out.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}/guide/en/">')
    return '\n'.join(out)


def lang_switch(cur, tag='nav'):
    items = []
    for c, p, h, label in LANGS:
        cur_attr = ' aria-current="page"' if c == cur else ''
        items.append(f'<a href="{p}" hreflang="{h}" lang="{h}"{cur_attr}>{label}</a>')
    attr = ' aria-label="Language"' if tag == 'nav' else ''
    return f'<{tag} class="langs"{attr}>' + ''.join(items) + f'</{tag}>'


TEMPLATE = '''<!DOCTYPE html>
<html lang="{htmllang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
{hreflang}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#070a12">
<meta property="og:type" content="article">
<meta property="og:site_name" content="FouriTre">
<meta property="og:locale" content="{oglocale}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{ogdesc}">
<meta property="og:image" content="{site}/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{ogtitle}">
<meta name="twitter:description" content="{ogdesc}">
<meta name="twitter:image" content="{site}/assets/og.jpg">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%23070a12'/><circle cx='50' cy='50' r='35' fill='none' stroke='%236d8cff' stroke-width='3'/><circle cx='50' cy='15' r='5' fill='%23f5c451'/></svg>">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;500{extrafont}&display=swap">
<script type="application/ld+json">
{jsonld}
</script>
<link rel="stylesheet" href="/guide/guide.css">
</head>
<body>
<a class="skip" href="#main">{skip}</a>
<header class="nav"><div class="in">
  <a class="brand" href="{app}"><span class="logo" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="#3b4a7a" stroke-width="1.4"/><line x1="12" y1="12" x2="17.5" y2="6.5" stroke="#6d8cff" stroke-width="1.6" stroke-linecap="round"/><circle cx="17.5" cy="6.5" r="2.2" fill="#f5c451"/></svg></span>FouriTre</a>
  <a class="lk" href="#quickstart">{nav_start}</a>
  <a class="lk" href="#labs">{nav_labs}</a>
  <a class="lk" href="#math">{nav_math}</a>
  <a class="lk" href="#faq">FAQ</a>
  <a class="cta" href="{app}">{nav_open}</a>
</div></header>

<section class="hero" aria-labelledby="top-h">
  <div>
    <p class="eyebrow">{eyebrow}</p>
    <h1 id="top-h"><span>{h1}</span></h1>
    <p class="lead">{lead}</p>
    <a class="cta lg" href="{app}">{cta}</a>
    <div class="badges">{badges}</div>
    {langs}
  </div>
  <img src="/assets/screenshot-app-{code}.jpg" width="1400" height="860" alt="{hero_alt}" fetchpriority="high">
</section>

<div class="wrap">
  <nav class="toc" aria-label="{toc_title}">
    <p>{toc_title}</p>
{toc}
  </nav>
  <main id="main">
    <section id="what">
      <h2><small>About</small>{what_h}</h2>
{what}
    </section>

    <section id="quickstart">
      <h2><small>Quick start</small>{qs_h}</h2>
      <ol class="steps">
{qs_steps}
      </ol>
      {demo_qs}
      <div class="note">{qs_note}</div>
    </section>

    <section id="ui">
      <h2><small>Simple / Detailed</small>{ui_h}</h2>
{ui}
    </section>

    <section id="modes">
      <h2><small>Input modes</small>{modes_h}</h2>
      <p>{modes_intro}</p>
      <div class="cards">
{modes_cards}
      </div>
      <div class="demo2">{demo_img}{demo_text}</div>
      <h3>{img_tips_h}</h3>
      <ul>
{img_tips}
      </ul>
      <h3>{open_h}</h3>
      <p>{open_p}</p>
    </section>

    <section id="video">
      <h2><small>Video</small><span class="new">NEW</span>{video_h}</h2>
{video}
      {demo_video}
      <ul>
{video_tips}
      </ul>
    </section>

    <section id="model3d">
      <h2><small>3D</small><span class="new">NEW</span>{m3d_h}</h2>
{m3d}
      {demo_3d}
      <ul>
{m3d_tips}
      </ul>
    </section>

    <section id="settings">
      <h2><small>Settings</small>{settings_h}</h2>
      <table>
{settings}
      </table>
    </section>

    <section id="effects">
      <h2><small>Effects</small>{effects_h}</h2>
      {demo_fx}
      <table>
{effects}
      </table>
    </section>

    <section id="edit">
      <h2><small>Editing</small>{edit_h}</h2>
      <ul>
{edit}
      </ul>
      <h3>{keys_h}</h3>
      <table>
{keys}
      </table>
      <p>{keys_note}</p>
    </section>

    <section id="export">
      <h2><small>Export</small>{export_h}</h2>
      <p>{export_intro}</p>
      <ul>
{export}
      </ul>
    </section>

    <section id="labs">
      <h2><small>Labs</small><span class="new">NEW</span>{labs_h}</h2>
      <p>{labs_intro}</p>
      {demo_lab}
      <div class="cards">
{labs_cards}
      </div>
      <div class="note">{labs_note}</div>
    </section>

    <section id="mobile">
      <h2><small>Mobile</small>{mobile_h}</h2>
      <div class="mob">
        <div>
{mobile}
        </div>
        <img src="/assets/screenshot-mobile-{code}.jpg" width="780" height="1600" alt="{mobile_alt}" loading="lazy">
      </div>
    </section>

    <section id="math">
      <h2><small>Math</small>{math_h}</h2>
      <h3>{m1_h}</h3>
      <p>{m1}</p>
      <h3>{m2_h}</h3>
      <div class="fm">X[k] = (1/N) · Σ<sub>n=0..N−1</sub> z[n] · e<sup>−i2πkn/N</sup></div>
      <p>{m2}</p>
      <table>
{m2_table}
      </table>
      <h3>{m3_h}</h3>
      <div class="fm">z(t) = Σ<sub>k</sub> X[k] · e<sup>ikt</sup>　(0 ≤ t &lt; 2π)</div>
      <p>{m3}</p>
      {demo_conv}
      <div class="note">{m3_note}</div>
    </section>

    <section id="faq">
      <h2><small>FAQ</small>{faq_h}</h2>
{faq_html}
    </section>

    <div class="end">
      <h2>{end_h}</h2>
      <p>{end_p}</p>
      <a class="cta lg" href="{app}">{end_cta}</a>
    </div>
  </main>
</div>

<footer>
  {langs_foot}
  <p><a href="{app}">FouriTre</a> ・ <a href="https://buymeacoffee.com/ike_mfr">Buy Me a Coffee</a></p>
</footer>
{demo_js}
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
'''

DEMO_SIZE = {'quickstart': (960, 560), 'lab': (960, 560)}


def demo(name, caption, src=None):
    w, h = DEMO_SIZE.get(name, (720, 528))
    src = src or name
    return (f'<figure class="demo"><video poster="/assets/demo/{src}.jpg" '
            f'width="{w}" height="{h}" muted loop playsinline preload="none" aria-label="{caption}">'
            f'<source src="/assets/demo/{src}.webm" type="video/webm"><source src="/assets/demo/{src}.mp4" type="video/mp4">'
            f'</video><figcaption>{caption}</figcaption></figure>')


# Play demo videos only while visible; respect reduced motion.
DEMO_JS = """<script>
(function () {
  var vids = document.querySelectorAll('.demo video');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    vids.forEach(function (v) { v.controls = true; v.preload = 'metadata'; });
    return;
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.play().catch(function () {}); } else { e.target.pause(); } });
  }, { threshold: 0.35 });
  vids.forEach(function (v) { io.observe(v); });
})();
</script>"""


TOC_IDS = ['what', 'quickstart', 'ui', 'modes', 'video', 'model3d', 'settings', 'effects', 'edit', 'export', 'labs', 'mobile', 'math', 'faq']


def rows(pairs):
    return '\n'.join(f'        <tr><th scope="row">{a}</th><td>{b}</td></tr>' for a, b in pairs)


def lis(items, indent=8):
    return '\n'.join(' ' * indent + f'<li>{x}</li>' for x in items)


def paras(items, indent=6):
    return '\n'.join(' ' * indent + f'<p>{x}</p>' for x in items)


def cards(items):
    return '\n'.join(f'        <div class="card"><h3>{a}</h3><p>{b}</p></div>' for a, b in items)


def build(code, t):
    path = dict((c, p) for c, p, _, _ in LANGS)[code]
    htmllang = dict((c, h) for c, _, h, _ in LANGS)[code]
    url = SITE + path
    app = f'/?lang={code}'
    assert len(t['toc']) == len(TOC_IDS), code
    faq_html = '\n'.join(
        f'      <details{" open" if i == 0 else ""}><summary>{q}</summary><p>{a}</p></details>'
        for i, (q, a) in enumerate(t['faq']))
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'TechArticle', '@id': url + '#article', 'headline': t['ld_headline'],
                'description': t['description'], 'inLanguage': htmllang, 'image': SITE + '/assets/og.jpg',
                'dateModified': UPDATED, 'mainEntityOfPage': url,
                'about': [{'@type': 'Thing', 'name': n} for n in t['ld_about']],
            },
            {
                '@type': 'BreadcrumbList', 'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'FouriTre', 'item': SITE + '/'},
                    {'@type': 'ListItem', 'position': 2, 'name': t['ld_crumb'], 'item': url},
                ]
            },
            {
                '@type': 'FAQPage', 'mainEntity': [
                    {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}}
                    for q, a in t['faq']
                ]
            },
        ],
    }
    v = dict(t)
    v.update(
        htmllang=htmllang, url=url, app=app, site=SITE, code=code, oglocale=OG_LOCALE[code],
        hreflang=hreflang_links(), langs=lang_switch(code), langs_foot=lang_switch(code, 'div'),
        extrafont=EXTRA_FONT.get(code, ''),
        jsonld=json.dumps(jsonld, ensure_ascii=False, indent=2),
        badges=''.join(f'<span>{b}</span>' for b in t['badges']),
        toc='\n'.join(f'    <a href="#{i}">{n}</a>' for i, n in zip(TOC_IDS, t['toc'])),
        what=paras(t['what']), ui=paras(t['ui']), video=paras(t['video']), m3d=paras(t['m3d']),
        qs_steps='\n'.join(f'        <li><b>{a}</b><br>{b}</li>' for a, b in t['qs_steps']),
        modes_cards=cards(t['modes_cards']), labs_cards=cards(t['labs_cards']),
        img_tips=lis(t['img_tips']), video_tips=lis(t['video_tips']), m3d_tips=lis(t['m3d_tips']),
        settings=rows(t['settings']), effects=rows(t['effects']),
        edit=lis(t['edit']), keys=rows(t['keys']), export=lis(t['export']),
        mobile=paras(t['mobile'], 10), m2_table=rows(t['m2_table']), faq_html=faq_html,
        demo_qs=demo('quickstart', t['cap_qs'], 'quickstart-' + code), demo_img=demo('image', t['cap_img']),
        demo_text=demo('text', t['cap_text']), demo_fx=demo('effects', t['cap_fx']), demo_conv=demo('converge', t['cap_conv']),
        demo_video=demo('video', t['cap_video']), demo_3d=demo('model3d', t['cap_3d']), demo_lab=demo('lab', t['cap_lab']),
        demo_js=DEMO_JS,
    )
    html = TEMPLATE.format(**v)
    out = os.path.join(ROOT, path.strip('/'), 'index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('wrote', os.path.relpath(out, ROOT))


if __name__ == '__main__':
    for code, *_ in LANGS:
        build(code, T[code])
