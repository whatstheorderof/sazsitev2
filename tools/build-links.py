"""Build links.html (the link-in-bio page) and add a Links tab to every page.

Run again whenever you like: it rebuilds the page from the site's own menu and
release pages, so new releases show up. The page also refreshes its release list
by itself in the browser, from the Discography menu, so a release added to the
menu appears even before this is run again.
"""
import glob, json, os, re, sys
from html import escape, unescape
os.chdir(sys.argv[1])
ICONS = json.load(open(sys.argv[2]))
HIDDEN = {'press.html', 'airborn-gav.html', 'agency.html'}

def svg(name, label=None):
    a = f' role="img" aria-label="{escape(label)}"' if label else ' aria-hidden="true"'
    return f'<svg class="lk-ico" viewBox="0 0 24 24"{a}><path d="{ICONS[name]}"/></svg>'

# ---- 1. a Links tab in the main navigation and in the menu, on every page
pages = [p for p in glob.glob('*.html') if p not in HIDDEN]
for p in pages:
    h = open(p, encoding='utf-8').read(); o = h
    if 'href="links.html">Links</a></nav>' not in h:
        h = h.replace('<a href="contact.html">Contact</a></nav>', '<a href="contact.html">Contact</a><a href="links.html">Links</a></nav>', 1)
    if '<li><a href="links.html">Links</a></li>' not in h:
        h = re.sub(r'(<h2>SAZ</h2><ul>.*?<li><a href="contact.html"[^>]*>Contact</a></li>)', r'\1<li><a href="links.html">Links</a></li>', h, count=1, flags=re.S)
    if h != o: open(p, 'w', encoding='utf-8').write(h)

# ---- 2. the releases, newest first, from the Discography menu and each release page
src = open('index.html', encoding='utf-8').read()
disc = re.search(r'<h2>Discography</h2><ul>(.*?)</ul>', src, re.S).group(1)
releases = []
for href, title in re.findall(r'<a href="([^"]+)">([^<]+)</a>', disc):
    if not os.path.exists(href): continue
    page = open(href, encoding='utf-8').read()
    img = re.search(r'property="og:image" content="([^"]+)"', page)
    img = re.sub(r'^https?://[^/]+/', '', img.group(1)) if img else ''   # tools/seo.py makes it a full address; the page uses the local file
    th = img.replace('assets/img/', 'assets/img/thumbs/', 1)
    year = re.search(r'<p class="album-year">([^<]+)</p>', page)
    sp = re.search(r'href="(https://open\.spotify\.com/album/[^"]+)"', page)
    releases.append({'title': unescape(title), 'href': href, 'img': th if os.path.exists(th) else img, 'year': unescape(year.group(1)) if year else '', 'spotify': sp.group(1) if sp else ''})

def card(r, i):
    if i == 0:
        acts = f'<a class="btn" href="{r["href"]}">Listen now</a>' + (f'<a class="btn btn-ghost" href="{r["spotify"]}" target="_blank" rel="noopener">{svg("spotify")} Spotify</a>' if r['spotify'] else '')
        return (f'<article class="lk-latest"><a class="lk-latest-art" href="{r["href"]}"><img src="{escape(r["img"])}" alt="{escape(r["title"])} cover" width="640" height="640" decoding="async"></a>'
                f'<div><p class="lk-kicker">Latest release</p><h2 class="h-l">{escape(r["title"])}</h2><p class="lk-meta">{escape(r["year"])}</p><p class="lk-acts">{acts}</p></div></article>')
    return (f'<li><a class="lk-rel" href="{r["href"]}"><img src="{escape(r["img"])}" alt="" width="64" height="64" loading="lazy" decoding="async">'
            f'<span><strong>{escape(r["title"])}</strong><small>{escape(r["year"])}</small></span><i aria-hidden="true">→</i></a></li>')
rel_html = card(releases[0], 0) + '<ul class="lk-list lk-releases">' + ''.join(card(r, i) for i, r in enumerate(releases[1:7], 1)) + '</ul>'

def link(href, label, sub='', icon=None, ext=True):
    t = ' target="_blank" rel="noopener"' if ext else ''
    ic = svg(icon) if icon else '<span class="lk-dot" aria-hidden="true"></span>'
    return f'<li><a class="lk-btn" href="{href}"{t}>{ic}<span><strong>{label}</strong>{f"<small>{sub}</small>" if sub else ""}</span></a></li>'

SOCIAL = [('https://instagram.com/zane.saz', 'instagram', 'Instagram'), ('https://tiktok.com/@zanesaz', 'tiktok', 'TikTok'),
          ('https://www.youtube.com/@deathbyleisure', 'youtube', 'YouTube'), ('https://x.com/deathbyleisure', 'x', 'X'),
          ('https://soundcloud.com/sazmusic', 'soundcloud', 'SoundCloud'), ('https://www.twitch.tv/deathbyleisure', 'twitch', 'Twitch'),
          ('https://facebook.com/sazproject', 'facebook', 'Facebook'), ('mailto:deathbyleisure@gmail.com', 'email', 'Email')]
EXT = ' target="_blank" rel="noopener"'
social = ''.join('<li><a href="' + u + '"' + ('' if u.startswith('mailto') else EXT) + ' aria-label="' + n + '" title="' + n + '">' + svg(i) + '</a></li>' for u, i, n in SOCIAL)
LOGO = re.search(r'(<svg class="logo logo-mark".*?</svg>)', src, re.S).group(1)
SHARE = svg('share')

main = f'''<main id="main" class="lk">
  <section class="lk-head">
    <a class="lk-logo" href="index.html" aria-label="SAZ home">{LOGO}</a>
    <h1 class="lk-name">Zane SAZ</h1>
    <p class="lk-bio">Creating one day at a time. Alternative music from London.</p>
    <ul class="lk-social">{social}</ul>
    <button class="lk-share" type="button">{SHARE} <span>Share this page</span></button>
  </section>

  <section class="lk-sec" aria-label="The SAZ Museum">
    <a class="lk-feature" href="museum.html"><img src="assets/img/museum/preview-day-sm.jpg" alt="Inside The SAZ Museum" loading="lazy" decoding="async" width="800" height="501"><span><em class="lk-feature-tag">New · 3D</em><strong>Walk through The SAZ Museum</strong><small>Every era of SAZ in one place: covers on the walls, listening booths, a singles room and a cinema. Works on your phone.</small></span></a>
  </section>

  <section class="lk-sec" aria-labelledby="lk-music">
    <h2 class="lk-h" id="lk-music">New music</h2>
    <div id="lk-releases">{rel_html}</div>
    <p class="lk-more"><a href="releases.html">Every release, video and cover</a></p>
  </section>

  <section class="lk-sec" aria-labelledby="lk-listen">
    <h2 class="lk-h" id="lk-listen">Listen everywhere</h2>
    <ul class="lk-list">
      {link("https://open.spotify.com/artist/1miLoQHAfdKHOppL0wvqCv", "Spotify", "Follow SAZ", "spotify")}
      {link("https://open.spotify.com/artist/5Ygsd7VARMovUQsKY1inMb", "Spotify, SAZ (UK)", "Chances, Journey, Dive and the 2015 singles", "spotify")}
      {link("https://music.apple.com/gb/artist/saz/326768158", "Apple Music", "The catalogue, 2012 to 2022", "applemusic")}
      {link("https://music.apple.com/tz/artist/saz/1848980470", "Apple Music", "New releases from 2025", "applemusic")}
      {link("https://soundcloud.com/sazmusic", "SoundCloud", "The early albums and rarities", "soundcloud")}
      {link("http://sazmusic.bandcamp.com", "Bandcamp", "Buy the music", "bandcamp")}
      {link("https://www.youtube.com/@deathbyleisure?sub_confirmation=1", "YouTube", "Videos, sessions and live sets", "youtube")}
    </ul>
  </section>

  <section class="lk-sec" aria-labelledby="lk-site">
    <h2 class="lk-h" id="lk-site">On the site</h2>
    <ul class="lk-list">
      {link("albums.html#singles", "All the singles", "Every single and feature, from both Spotify profiles, in one place", ext=False)}
      {link("store.html", "Buy instrumentals", "Beats and instrumentals, ready to license", ext=False)}
      {link("watch.html", "Watch", "Every music video and live session", ext=False)}
      {link("gallery.html", "Gallery", "Photos from the band years", ext=False)}
      {link("about.html", "The story", "How SAZ started, and where it is now", ext=False)}
    </ul>
  </section>

  <section class="lk-sec" aria-labelledby="lk-more">
    <h2 class="lk-h" id="lk-more">More</h2>
    <ul class="lk-list">
      {link("https://www.twitch.tv/deathbyleisure", "Twitch", "Live streams", "twitch")}
      {link("contact.html", "Get in touch", "Bookings, features and collaborations", "email", ext=False)}
    </ul>
  </section>

  <p class="lk-foot"><a href="index.html">saz full site</a> · © SAZ 2012–2026</p>
</main>'''

head, rest = src.split('<main id="main">', 1)
head = head.replace('<body class="home">', '<body class="links-page">')
head = re.sub(r'<title>[^<]*</title>', '<title>Links · SAZ</title>', head, count=1)
desc = 'Zane SAZ: new music, streaming links, videos and socials in one place.'
head = re.sub(r'(<meta name="description" content=")[^"]*', r'\g<1>' + desc, head, count=1)
head = re.sub(r'(<meta property="og:description" content=")[^"]*', r'\g<1>' + desc, head, count=1)
head = re.sub(r'(<meta property="og:title" content=")[^"]*', r'\g<1>Zane SAZ · Links', head, count=1)
if releases and releases[0]['img']:
    head = re.sub(r'(<meta property="og:image" content=")[^"]*', r'\g<1>' + releases[0]['img'].replace('/thumbs/', '/', 1), head, count=1)
head = head.replace('<li><a href="index.html" aria-current=page>Home</a></li>', '<li><a href="index.html">Home</a></li>')
head = head.replace('<li><a href="links.html">Links</a></li>', '<li><a href="links.html" aria-current=page>Links</a></li>')
head = head.replace('<a href="links.html">Links</a></nav>', '<a href="links.html" aria-current=page>Links</a></nav>')
tail = rest.split('</main>', 1)[1]
open('links.html', 'w', encoding='utf-8').write(head + main + tail)
print('links.html built with', len(releases), 'releases; latest:', releases[0]['title'])

# ---- 3. short addresses for a bio: /bio, /linktree and /link all go to /links
v = json.load(open('vercel.json'))
have = {r['source'] for r in v.get('redirects', [])}
for s in ('/bio', '/linktree', '/link'):
    if s not in have: v['redirects'].append({'source': s, 'destination': '/links', 'permanent': False})
json.dump(v, open('vercel.json', 'w'), indent=2)
print('nav tab added on', len(pages), 'pages; redirects /bio /linktree /link')
