"""Stamp a new guide page from amazon-fba-vs-fbm.html (head, nav, footer reused).
Usage: python scripts/make_guide.py scripts/guides/<slug>.json
JSON: slug, title, description, headline, date (YYYY-MM-DD), minutes, link_label, body_html, cta_html
After stamping: rebuild the guides hub (guides.html, linked once from every footer)
and add the page to sitemap.xml and llms.txt (this script does all three).
Rebuild only the hub: python scripts/make_guide.py --hub
Pages with <meta name="hub" content="hide"> (country/language landing pages) are left out of the hub."""
import json, re, sys, glob, os, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(ROOT, p), encoding='utf-8', newline='').read()
def wr(p, s): open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='').write(s)


def build_hub():
    """guides.html lists every guide page (any page whose JSON-LD is an Article),
    newest first, so the footer needs one link instead of one per guide."""
    items = []
    for f in glob.glob(os.path.join(ROOT, '*.html')):
        s = open(f, encoding='utf-8').read()
        if '<meta name="hub" content="hide">' in s: continue  # country/language landing pages: sitemap only
        m = re.search(r'<script type="application/ld\+json">(\{[^<]*"@type": "Article"[^<]*\})</script>', s)
        if not m: continue
        d = json.loads(m.group(1))
        items.append((d.get('datePublished', ''), os.path.basename(f), d['headline'], d.get('description', '')))
    items.sort(reverse=True)
    months = ['January','February','March','April','May','June','July','August','September','October','November','December']
    def pretty(x):
        y, mo, dd = x.split('-'); return '%d %s %s' % (int(dd), months[int(mo) - 1], y)
    cards = '\n'.join('    <a class="guide-card" href="%s"><h2>%s</h2><p>%s</p><span class="meta">%s</span></a>'
                      % (f, html.escape(h), html.escape(desc), pretty(dt)) for dt, f, h, desc in items)
    t = rd('amazon-fba-vs-fbm.html')
    nl = '\r\n' if '\r\n' in t else '\n'
    t = t.replace('\r\n', '\n')
    title = 'Amazon Seller Guides · Ampplify Academy'
    desc = 'Free, plain-language guides for Amazon sellers: FBA and FBM, account setup, listings, PPC, Brand Registry, account health, fees and selling in the UAE, Saudi Arabia and the UK.'
    url = 'https://ampplifyacademy.com/guides.html'
    t = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % desc, t, 1)
    t = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % desc, t, 1)
    t = t.replace('https://ampplifyacademy.com/amazon-fba-vs-fbm.html', url)
    t = re.sub(r'<title>.*?</title>', '<title>%s</title>' % title, t, 1)
    t = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % title, t, 1)
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Amazon Seller Guides", "url": url, "description": desc,
          "mainEntity": {"@type": "ItemList", "itemListElement": [
              {"@type": "ListItem", "position": i + 1, "url": 'https://ampplifyacademy.com/' + f, "name": h}
              for i, (dt, f, h, d) in enumerate(items)]}}
    t = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">%s</script>' % json.dumps(ld), t, 1, flags=re.S)
    css = ('  .guide-list { display: grid; gap: 1rem; margin-top: 1.5rem; }\n'
           '  .guide-card { display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 1.1rem 1.3rem; text-decoration: none; }\n'
           '  .guide-card:hover { border-color: var(--accent); }\n'
           '  .guide-card h2 { font-size: 1.15rem; margin: 0 0 .35rem; color: var(--text); }\n'
           '  .guide-card p { margin: 0 0 .4rem; font-size: .95rem; }\n'
           '  .guide-card .meta { font-size: .82rem; color: var(--text-muted); }\n')
    t = t.replace('</style>\n<article class="guide">', css + '</style>\n<article class="guide">', 1)
    art = ('<article class="guide">\n  <h1>Amazon Seller Guides</h1>\n'
           '  <p>Free, plain-language guides from Ampplify Academy for people selling on Amazon. Each one explains a single topic in simple steps. Amazon\'s rules and fees change, so always check the current pages in Seller Central before you decide.</p>\n'
           '  <div class="guide-list">\n%s\n  </div>\n</article>' % cards)
    t = re.sub(r'<article class="guide">.*?</article>', lambda m: art, t, 1, flags=re.S)
    wr('guides.html', t.replace('\n', nl))
    sm = rd('sitemap.xml')
    if url not in sm:
        wr('sitemap.xml', sm.replace('</urlset>', '<url><loc>%s</loc></url>\n</urlset>' % url))
    print('hub', len(items), 'guides')

if sys.argv[1] == '--hub':
    build_hub(); sys.exit()

g = json.load(open(sys.argv[1], encoding='utf-8'))
slug, url = g['slug'], 'https://ampplifyacademy.com/%s.html' % g['slug']
t = rd('amazon-fba-vs-fbm.html')
nl = '\r\n' if '\r\n' in t else '\n'
t = t.replace('\r\n', '\n')
esc = lambda s: html.escape(s, quote=True)
full_title = g['title'] + ' · Ampplify Academy'

# head
t = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % esc(g['description']), t, 1)
t = t.replace('https://ampplifyacademy.com/amazon-fba-vs-fbm.html', url)
t = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % esc(g['description']), t, 1)
t = re.sub(r'<title>.*?</title>', '<title>%s</title>' % esc(full_title), t, 1)
t = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % esc(full_title), t, 1)
ld = {"@context": "https://schema.org", "@type": "Article", "headline": g['headline'], "description": g['description'],
      "inLanguage": "en", "datePublished": g['date'], "dateModified": g['date'], "mainEntityOfPage": url,
      "author": {"@type": "Organization", "name": "Ampplify Academy"},
      "publisher": {"@type": "Organization", "name": "Ampplify Academy",
                    "logo": {"@type": "ImageObject", "url": "https://ampplifyacademy.com/assets/icon-512.png"}}}
t = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">%s</script>' % json.dumps(ld), t, 1, flags=re.S)

# article
months = ['January','February','March','April','May','June','July','August','September','October','November','December']
y, mo, d = g['date'].split('-')
pretty = '%d %s %s' % (int(d), months[int(mo) - 1], y)
art = ('<article class="guide">\n  <h1>%s</h1>\n  <p class="meta">By Ampplify Academy &middot; Updated %s &middot; %s min read</p>\n%s\n\n'
       '  <div class="cta">\n    <p>%s</p>\n  </div>\n'
       '  <p style="font-size:.88rem;color:var(--text-muted);">This guide is general information, not financial or legal advice. Amazon\'s fees and rules change, so always check the current pages in Seller Central before you decide.</p>\n  <p><a href="guides.html">&larr; All Amazon seller guides</a></p>\n</article>'
       % (esc(g['headline']).replace('&#x27;', "'"), pretty, g['minutes'], g['body_html'], g['cta_html']))
t = re.sub(r'<article class="guide">.*?</article>', lambda m: art, t, 1, flags=re.S)
wr(slug + '.html', t.replace('\n', nl))

# sitemap, llms.txt, hub
sm = rd('sitemap.xml')
if url not in sm:
    wr('sitemap.xml', sm.replace('</urlset>', '<url><loc>%s</loc></url>\n</urlset>' % url))
ll = rd('llms.txt')
if url not in ll:
    wr('llms.txt', ll.replace('- [Guide: Amazon FBA vs FBM](https://ampplifyacademy.com/amazon-fba-vs-fbm.html)',
        '- [Guide: Amazon FBA vs FBM](https://ampplifyacademy.com/amazon-fba-vs-fbm.html)\n- [Guide: %s](%s)' % (g['link_label'], url)))
build_hub()
print('ok', slug)
