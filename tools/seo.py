#!/usr/bin/env python3
"""Sharing previews and search details for every page. Safe to run again, and worth running
after adding a page or a release (python3 tools/seo.py from the site folder).

  * canonical address, og:url, og:type, og:site_name and a Twitter/X card on every page
  * og:image as a full address (WhatsApp, iMessage, X and others ignore relative ones);
    pages without one get the release cover, or the museum preview
  * structured data for search engines: SAZ as a music group on the homepage, and each
    album page as a music album
  * sitemap.xml and robots.txt
If the site moves to its own domain, change BASE below and run this again.
"""
import glob, json, os, re
from datetime import date
from html import escape, unescape

BASE = 'https://sazv2.vercel.app'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
HIDDEN = {'press.html', 'airborn-gav.html', 'agency.html'}
DEFAULT_IMG = 'assets/img/museum/og-museum.jpg'
PAGE_IMG = {'about.html': 'assets/img/band-portrait.jpg', 'index.html': DEFAULT_IMG, 'museum.html': DEFAULT_IMG}
DESC = {
    'albums.html': 'Every SAZ record, from the Take Time EP in 2012 to the Wasted Potential EP in 2026, plus the singles. Listen to all of them here.',
    'releases.html': 'Every SAZ release in one place: music videos and the cover art for each single, EP and album.',
    'watch.html': 'SAZ music videos, live sessions and short films, all in one place.',
    'contact.html': 'Get in touch with SAZ for bookings, collaborations, press and production.',
    '404.html': 'This page could not be found. Head back to the SAZ homepage.',
}
SAME_AS = ['https://open.spotify.com/artist/1miLoQHAfdKHOppL0wvqCv', 'https://open.spotify.com/artist/5Ygsd7VARMovUQsKY1inMb',
           'https://music.apple.com/gb/artist/saz/326768158', 'https://music.apple.com/gb/artist/saz/1848980470',
           'https://soundcloud.com/sazmusic', 'https://www.youtube.com/@deathbyleisure', 'https://instagram.com/zane.saz',
           'https://tiktok.com/@zanesaz', 'https://x.com/deathbyleisure', 'https://www.beatstars.com/sazmusic']
MARK_A, MARK_B = '<!-- seo -->', '<!-- /seo -->'


def url_of(page):
    return BASE + '/' if page == 'index.html' else f'{BASE}/{page[:-5]}'


def full(src):
    return src if src.startswith('http') else f'{BASE}/{src.lstrip("/")}'


pages = sorted(p for p in glob.glob('*.html') if p not in HIDDEN)
for p in pages:
    h = open(p, encoding='utf-8').read()
    h = re.sub(re.escape(MARK_A) + '.*?' + re.escape(MARK_B) + r'\n?', '', h, flags=re.S)
    title = unescape(re.search(r'<title>(.*?)</title>', h, re.S).group(1).strip())
    if p in DESC:
        h = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + escape(DESC[p]), h, count=1)
        h = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + escape(DESC[p]), h, count=1)
    d = re.search(r'<meta name="description" content="([^"]*)"', h)
    desc = unescape(d.group(1)) if d else ''
    if 'property="og:description"' not in h and desc:
        h = h.replace('</title>', f'</title>\n<meta property="og:description" content="{escape(desc)}">', 1)
    if 'property="og:title"' not in h:
        h = h.replace('</title>', f'</title>\n<meta property="og:title" content="{escape(title)}">', 1)
    hero = re.search(r'class="album-hero-art[^"]*"><img src="([^"]+)"', h)
    og = re.search(r'<meta property="og:image" content="([^"]*)"', h)
    img = (og.group(1) if og and og.group(1) else None) or PAGE_IMG.get(p) or (hero.group(1) if hero else DEFAULT_IMG)
    h = re.sub(r'<meta property="og:image" content="[^"]*">\n?', '', h)
    album = bool(hero)
    tags = [f'<link rel="canonical" href="{url_of(p)}">', f'<meta property="og:url" content="{url_of(p)}">',
            f'<meta property="og:type" content="{"music.album" if album else "website"}">', '<meta property="og:site_name" content="SAZ">',
            f'<meta property="og:image" content="{escape(full(img))}">', '<meta name="twitter:card" content="summary_large_image">',
            '<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">', '<link rel="icon" href="assets/favicon-32.png" type="image/png" sizes="32x32">']
    if p == '404.html':
        tags = ['<meta name="robots" content="noindex">'] + tags[3:]
    ld = None
    if p == 'index.html':
        ld = {'@context': 'https://schema.org', '@type': 'MusicGroup', 'name': 'SAZ', 'alternateName': 'Zane SAZ', 'url': BASE + '/',
              'image': full(PAGE_IMG['about.html']), 'genre': ['Alternative', 'Indie', 'Soul', 'Hip-hop'],
              'foundingLocation': {'@type': 'Place', 'name': 'London'}, 'email': 'deathbyleisure@gmail.com', 'sameAs': SAME_AS}
    elif album:
        name = re.sub(r'<[^>]+>', ' ', re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S).group(1))
        name = re.sub(r'\s+(EP|ep)\s*$', '', ' '.join(unescape(name).split()))
        yr = re.search(r'<p class="album-year">\s*(\d{4})', h)
        ld = {'@context': 'https://schema.org', '@type': 'MusicAlbum', 'name': name, 'url': url_of(p), 'image': full(img),
              'byArtist': {'@type': 'MusicGroup', 'name': 'SAZ', 'url': BASE + '/'}}
        if yr: ld['datePublished'] = yr.group(1)
        tracks = re.findall(r'<li>(.*?)</li>', (re.search(r'<ol class="tracklist">(.*?)</ol>', h, re.S) or [None, ''])[1])
        if tracks:
            ld['numTracks'] = len(tracks)
            ld['track'] = [{'@type': 'MusicRecording', 'name': unescape(re.sub(r'<[^>]+>', '', t)), 'position': i + 1} for i, t in enumerate(tracks)]
    if ld:
        tags.append('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>')
    h = h.replace('</head>', MARK_A + '\n' + '\n'.join(tags) + '\n' + MARK_B + '\n</head>', 1)
    open(p, 'w', encoding='utf-8').write(h)

today = date.today().isoformat()
urls = ''.join(f'  <url><loc>{url_of(p)}</loc><lastmod>{today}</lastmod></url>\n' for p in pages if p != '404.html')
open('sitemap.xml', 'w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')
open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n')
print(f'seo: {len(pages)} pages, sitemap.xml and robots.txt written for {BASE}')
